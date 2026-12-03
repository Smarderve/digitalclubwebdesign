"""Session authentication and account lifecycle endpoints (contract §12.9.1).

The SPA signs in with the same Flask-Login cookie session the Jinja pages use:
there is no second identity store, no token kept in browser storage and no CORS
layer. Every rule about who may sign in comes from :mod:`app.services.accounts`,
so the HTML pages and this blueprint cannot disagree about account state.
Registration now activates the account immediately (no approval gate).

Endpoints: AU2 login, AU3 logout, AU4 register, AU5 approval status,
AU6 password reset request and AU7 password reset.
"""

from datetime import timedelta
from urllib.parse import quote

from flask import current_app, make_response, render_template, request, session
from flask_login import current_user, login_user, logout_user
from flask_wtf.csrf import generate_csrf
from itsdangerous import BadSignature, SignatureExpired

from app import db
from app.api import api_bp
from app.api.auth import api_login_required
from app.api.errors import json_endpoint
from app.api.me import build_me_payload
from app.api.ratelimit import rate_limit
from app.api.responses import error, no_store, success
from app.api.validation import ValidationError, get_bool, get_string, require_json
from app.models import User
from app.routes import auth as auth_routes
from app.services.accounts import (
    AccountError,
    account_status,
    create_student_account,
    find_user_by_email,
    find_user_by_identifier,
    login_block,
)


def _require_turnstile(payload):
    """Apply the same human-verification rule the HTML forms apply.

    When the keys are unset the action is refused rather than allowed, which is
    the existing behaviour on every HTML form. The check itself is delegated to
    ``app.routes.auth._verify_turnstile`` so there is one implementation.
    """
    if not current_app.config.get('TURNSTILE_SITE_KEY') or not current_app.config.get(
        'TURNSTILE_SECRET_KEY'
    ):
        return error(
            'TURNSTILE_FAILED',
            'Human verification is not configured. Please contact an administrator.',
            400,
        )
    token = get_string(payload, 'turnstile_token', required=False, max_length=4096) or ''
    if not auth_routes._verify_turnstile(token, request.remote_addr):
        return error(
            'TURNSTILE_FAILED',
            'Please complete the human verification and try again.',
            400,
        )
    return None


def _send_welcome_notifications(user):
    """Send the account-ready messages the HTML registration flow sends."""
    try:
        from app.utils import get_notification_service

        service = get_notification_service()
        service.send_user_approval_email(user)
        service.send_user_approval_sms(user)
    except Exception:  # pragma: no cover - messaging is best-effort
        current_app.logger.exception('Failed to send account-ready notifications')


def _ensure_member_digital_id(user):
    """Generate a missing digital ID after sign-in, as the HTML login does."""
    member = getattr(user, 'member', None)
    if not member or not member.needs_id_regeneration():
        return
    try:
        from app.id_generator import generate_digital_id

        generate_digital_id(member)
        db.session.commit()
    except Exception:  # pragma: no cover - ID rendering needs Pillow and fonts
        db.session.rollback()
        current_app.logger.warning('Digital ID generation failed on login', exc_info=True)


@api_bp.route('/auth/login', methods=['POST'])
@json_endpoint
@rate_limit('auth_login')
def login():
    payload = require_json()
    # ``email`` remains accepted for clients built against the earlier contract.
    identifier = get_string(payload, 'identifier', required=False, max_length=255)
    if not identifier:
        identifier = get_string(payload, 'email', required=False, max_length=255)
    if not identifier:
        raise ValidationError({'identifier': 'Enter your email or username.'})
    password = get_string(payload, 'password', max_length=1024, strip=False)
    remember = get_bool(payload, 'remember', default=False) or False

    blocked = _require_turnstile(payload)
    if blocked is not None:
        return blocked

    user = find_user_by_identifier(identifier)
    if not user or not user.check_password(password):
        return error(
            'INVALID_CREDENTIALS',
            "We couldn't sign you in. Check your email/username and password, then try again.",
            401,
        )

    if login_block(user) == 'ACCOUNT_INACTIVE':
        return error(
            'ACCOUNT_INACTIVE',
            'Your account has been deactivated. Please contact an administrator.',
            403,
        )

    # A fresh session on every sign-in: nothing from the anonymous session
    # (including its CSRF token) may survive into the authenticated one.
    session.clear()
    lifetime = current_app.config.get('REMEMBER_COOKIE_DURATION', timedelta(days=30))
    login_user(user, remember=bool(remember), duration=lifetime)
    session.permanent = True

    _ensure_member_digital_id(user)

    body = {
        'user': build_me_payload(user)['user'],
        'csrf_token': generate_csrf(),
    }
    return no_store(success(body))


@api_bp.route('/auth/logout', methods=['POST'])
@json_endpoint
@rate_limit('auth_logout')
@api_login_required
def logout():
    logout_user()
    # Drop everything else in the session, but keep the 'clear' mark Flask-Login
    # just set: without it the remember-me cookie would survive the sign-out.
    remember_mark = session.get('_remember')
    session.clear()
    if remember_mark:
        session['_remember'] = remember_mark
    response = make_response('', 204)
    response.headers['Cache-Control'] = 'no-store'
    return response


@api_bp.route('/auth/register', methods=['POST'])
@json_endpoint
@rate_limit('auth_register')
def register():
    payload = require_json()
    full_name = get_string(payload, 'full_name', max_length=100)
    email = get_string(payload, 'email', max_length=120)
    password = get_string(payload, 'password', max_length=1024, strip=False)
    course = get_string(payload, 'course', max_length=100)
    year = get_string(payload, 'year', max_length=20)
    phone = get_string(payload, 'phone', max_length=20)
    gender = payload.get('gender')
    if gender is not None:
        gender = get_string(payload, 'gender', max_length=20)

    blocked = _require_turnstile(payload)
    if blocked is not None:
        return blocked

    try:
        user = create_student_account(
            email=email,
            password=password,
            full_name=full_name,
            phone=phone,
            course=course,
            year=year,
            gender=gender,
        )
    except AccountError as exc:
        if exc.code == 'EMAIL_IN_USE':
            return error('EMAIL_IN_USE', exc.message, 409, {'email': exc.message})
        raise ValidationError({exc.field or 'form': exc.message})

    _send_welcome_notifications(user)

    return success(
        {
            'user': {
                'id': user.id,
                'email': user.email,
                'status': 'approved',
                'can_sign_in': True,
            }
        },
        status=201,
    )


@api_bp.route('/auth/approval-status', methods=['GET'])
@json_endpoint
@rate_limit('auth_approval')
def approval_status():
    """Report whether an account exists and is active.

    Kept for compatibility with clients built against the earlier contract.
    Registration no longer creates a pending state, so an active account is
    always reported as ``approved`` and only a deactivated one as ``rejected``.
    For a signed-in user this is their own status. For an anonymous caller the
    e-mail must be supplied; the response carries a status only, never a name,
    phone number or member number.
    """
    if current_user.is_authenticated:
        user = current_user
    else:
        email = (request.args.get('email') or '').strip()
        if not email:
            raise ValidationError({'email': 'An email address is required.'})
        if len(email) > 255:
            raise ValidationError({'email': 'Must be at most 255 characters.'})
        user = find_user_by_email(email)
        if not user:
            return error('NOT_FOUND', 'No account matches that email address.', 404)

    status = account_status(user)
    return no_store(success({'status': 'rejected' if status == 'inactive' else 'approved'}))


@api_bp.route('/auth/password/forgot', methods=['POST'])
@json_endpoint
@rate_limit('auth_forgot')
def forgot_password():
    payload = require_json()
    email = get_string(payload, 'email', max_length=255)

    blocked = _require_turnstile(payload)
    if blocked is not None:
        return blocked

    user = find_user_by_email(email)
    if user:
        _send_reset_link(user)

    # Identical body whether or not the account exists.
    return success({'accepted': True}, status=202)


def _reset_link(token):
    """Build the SPA reset URL from the request origin.

    In local development the browser talks to Vite and the request reaches Flask
    through the proxy, so ``host_url`` is the SPA origin. In production Flask and
    the SPA share one origin (integration architecture §12.3).
    """
    base = (request.host_url or '').rstrip('/')
    return f'{base}/auth/reset-password/{quote(token, safe="")}'


def _send_reset_link(user):
    member = getattr(user, 'member', None)
    try:
        from app.utils import get_notification_service

        token = auth_routes.generate_password_reset_token(user)
        reset_url = _reset_link(token)
        service = get_notification_service()
        service.send_email(
            to_email=user.email,
            subject='Reset your Digital Club password',
            message=render_template(
                'auth/email_reset_password.html', reset_url=reset_url, user=user
            ),
            is_html=True,
        )
        if member and (member.phone or '').strip():
            service.send_sms(
                member.phone,
                'We received a request to reset your Digital Club password. '
                f'Use this link: {reset_url} . If you did not request this, ignore this message.',
            )
    except Exception:  # pragma: no cover - messaging is best-effort
        current_app.logger.exception('Error sending password reset message')


@api_bp.route('/auth/password/reset', methods=['POST'])
@json_endpoint
@rate_limit('auth_reset')
def reset_password():
    payload = require_json()
    token = get_string(payload, 'token', max_length=4096)
    password = get_string(payload, 'password', max_length=1024, strip=False)

    if len(password) < 8:
        raise ValidationError({'password': 'Use at least 8 characters.'})

    serializer = auth_routes._get_serializer()
    try:
        data = serializer.loads(token, max_age=3600 * 24)
    except SignatureExpired:
        return error(
            'TOKEN_EXPIRED', 'This reset link has expired. Request a new one.', 400
        )
    except BadSignature:
        return error('TOKEN_INVALID', 'This reset link is not valid.', 400)

    user_id = data.get('user_id')
    email = data.get('email')
    user = db.session.get(User, user_id) if user_id else None
    if not user or user.email != email:
        return error('TOKEN_INVALID', 'This reset link is not valid.', 400)

    user.set_password(password)
    db.session.commit()

    response = make_response('', 204)
    response.headers['Cache-Control'] = 'no-store'
    return response

