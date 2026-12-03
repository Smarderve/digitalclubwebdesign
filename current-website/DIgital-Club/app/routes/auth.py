from flask import render_template, request, flash, redirect, url_for, current_app, session
from flask_login import login_user, logout_user, login_required, current_user
from werkzeug.security import generate_password_hash
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired
from urllib.parse import urlparse
from app.routes import auth_bp
from app.models import User, Member, SystemSettings
from app import db
from app.id_generator import generate_digital_id
from app.utils import get_notification_service
from app.member_requirements import ALLOWED_COURSES, ALLOWED_YEARS, is_allowed_course, is_allowed_year
from app.services.accounts import (
    AccountError,
    create_student_account,
    find_user_by_email,
    find_user_by_identifier,
    login_block,
)
from datetime import datetime, timedelta
import urllib.parse
import urllib.request
import json


def _get_serializer():
    """Create a serializer for generating secure tokens."""
    secret_key = current_app.config.get('SECRET_KEY')
    if not secret_key:
        raise RuntimeError("SECRET_KEY is not configured")
    return URLSafeTimedSerializer(secret_key, salt='password-reset-salt')


def generate_password_reset_token(user):
    """Generate a time-limited password reset token for a user."""
    s = _get_serializer()
    return s.dumps({'user_id': user.id, 'email': user.email})


def verify_password_reset_token(token, max_age=3600 * 24):
    """Verify a password reset token and return the user if valid."""
    s = _get_serializer()
    try:
        data = s.loads(token, max_age=max_age)
    except SignatureExpired:
        return None  # Token valid but expired
    except BadSignature:
        return None  # Invalid token

    user_id = data.get('user_id')
    email = data.get('email')
    if not user_id or not email:
        return None

    user = User.query.get(user_id)
    if not user or user.email != email:
        return None

    return user


def _is_safe_next_url(target):
    """Allow only local redirects for `next`."""
    if not target:
        return False
    parsed = urlparse(target)
    return parsed.scheme == '' and parsed.netloc == '' and target.startswith('/')


def _verify_turnstile(response_token, remote_ip=None):
    secret = current_app.config.get('TURNSTILE_SECRET_KEY', '')
    if not secret or not response_token:
        return False
    try:
        payload = {
            'secret': secret,
            'response': response_token,
        }
        if remote_ip:
            payload['remoteip'] = remote_ip
        data = urllib.parse.urlencode(payload).encode('utf-8')
        req = urllib.request.Request(
            'https://challenges.cloudflare.com/turnstile/v0/siteverify',
            data=data,
            method='POST'
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            result = json.loads(resp.read().decode('utf-8'))
            return bool(result.get('success'))
    except Exception:
        return False

def _render_register(*, allowed_courses, allowed_years, turnstile_site_key, preserve_fields=False, **fields):
    """Render the compact registration form, optionally preserving entered values.

    ``preserve_fields`` keeps the user's input on validation failures so they only
    re-enter what failed. Password and confirm password are preserved for
    convenience, but never exposed in URLs (they travel only through the hash
    fragment the template reads).
    """
    if preserve_fields:
        safe = {
            'email': fields.get('email', ''),
            'full_name': fields.get('full_name', ''),
            'phone': fields.get('phone', ''),
            'course': fields.get('course', ''),
            'year': fields.get('year', ''),
            'gender': fields.get('gender', ''),
            'password': fields.get('password', ''),
            'confirm_password': fields.get('confirm_password', ''),
        }
        encoded = encode_fields_hash(safe)
        return render_template(
            'auth/register.html',
            allowed_courses=allowed_courses,
            allowed_years=allowed_years,
            turnstile_site_key=turnstile_site_key,
            preserve_fields_hash=encoded,
        )
    return render_template(
        'auth/register.html',
        allowed_courses=allowed_courses,
        allowed_years=allowed_years,
        turnstile_site_key=turnstile_site_key,
    )


def encode_fields_hash(fields):
    """Encode preserved form fields into a URL-safe hash fragment the template can read.

    This keeps entered values on the current page without ever putting them in the
    query string or server logs. Values are JSON-encoded, then base64url-encoded.
    """
    import base64
    import json

    payload = json.dumps(fields, separators=(',', ':'))
    encoded = base64.urlsafe_b64encode(payload.encode('utf-8')).decode('ascii').rstrip('=')
    return encoded


@auth_bp.route('/register', methods=['GET', 'POST'])
def register():
    if current_user.is_authenticated:
        return redirect(url_for('main.index'))

    if request.method == 'POST':
        email = (request.form.get('email') or '').strip().lower()
        password = request.form.get('password')
        confirm_password = request.form.get('confirm_password')
        full_name = (request.form.get('full_name') or '').strip()
        phone = (request.form.get('phone') or '').strip()
        course = (request.form.get('course') or '').strip()
        year = (request.form.get('year') or '').strip()
        gender = (request.form.get('gender') or '').strip()

        # Validation. The only things required to create the account are the
        # backend-required fields; gender is optional and only affects the default
        # avatar until the member chooses otherwise.
        if not all([email, password, confirm_password, full_name, phone, course, year]):
            flash('Please fill in all required fields.', 'error')
            return _render_register(allowed_courses=ALLOWED_COURSES, allowed_years=ALLOWED_YEARS, turnstile_site_key=current_app.config.get('TURNSTILE_SITE_KEY', ''), preserve_fields=True, email=email, full_name=full_name, phone=phone, course=course, year=year, gender=gender, password=password, confirm_password=confirm_password)

        if password != confirm_password:
            flash('Passwords do not match.', 'error')
            return _render_register(allowed_courses=ALLOWED_COURSES, allowed_years=ALLOWED_YEARS, turnstile_site_key=current_app.config.get('TURNSTILE_SITE_KEY', ''), preserve_fields=True, email=email, full_name=full_name, phone=phone, course=course, year=year, gender=gender, password=password, confirm_password=confirm_password)

        if not is_allowed_course(course):
            flash('Please select a valid course from the list.', 'error')
            return _render_register(allowed_courses=ALLOWED_COURSES, allowed_years=ALLOWED_YEARS, turnstile_site_key=current_app.config.get('TURNSTILE_SITE_KEY', ''), preserve_fields=True, email=email, full_name=full_name, phone=phone, course=course, year=year, gender=gender, password=password, confirm_password=confirm_password)

        if not is_allowed_year(year):
            flash('Please select a valid year from the list.', 'error')
            return _render_register(allowed_courses=ALLOWED_COURSES, allowed_years=ALLOWED_YEARS, turnstile_site_key=current_app.config.get('TURNSTILE_SITE_KEY', ''), preserve_fields=True, email=email, full_name=full_name, phone=phone, course=course, year=year, gender=gender, password=password, confirm_password=confirm_password)

        if gender and gender not in ('male', 'female', 'rather_not_say'):
            flash('Please choose Male, Female or Rather not say.', 'error')
            return _render_register(allowed_courses=ALLOWED_COURSES, allowed_years=ALLOWED_YEARS, turnstile_site_key=current_app.config.get('TURNSTILE_SITE_KEY', ''), preserve_fields=True, email=email, full_name=full_name, phone=phone, course=course, year=year, gender=gender, password=password, confirm_password=confirm_password)

        if User.query.filter_by(email=email).first():
            flash('Email already registered.', 'error')
            return _render_register(allowed_courses=ALLOWED_COURSES, allowed_years=ALLOWED_YEARS, turnstile_site_key=current_app.config.get('TURNSTILE_SITE_KEY', ''), preserve_fields=True, email=email, full_name=full_name, phone=phone, course=course, year=year, gender=gender, password=password, confirm_password=confirm_password)

        turnstile_site_key = current_app.config.get('TURNSTILE_SITE_KEY', '')
        turnstile_secret_key = current_app.config.get('TURNSTILE_SECRET_KEY', '')

        if not turnstile_site_key or not turnstile_secret_key:
            flash('Cloudflare Turnstile is not configured yet. Please contact admin.', 'error')
            return _render_register(allowed_courses=ALLOWED_COURSES, allowed_years=ALLOWED_YEARS, turnstile_site_key='', preserve_fields=True, email=email, full_name=full_name, phone=phone, course=course, year=year, gender=gender, password=password, confirm_password=confirm_password)

        if not _verify_turnstile((request.form.get('cf-turnstile-response') or '').strip(), request.remote_addr):
            flash('Please complete the human verification and try again.', 'error')
            return _render_register(allowed_courses=ALLOWED_COURSES, allowed_years=ALLOWED_YEARS, turnstile_site_key=turnstile_site_key, preserve_fields=True, email=email, full_name=full_name, phone=phone, course=course, year=year, gender=gender, password=password, confirm_password=confirm_password)

        try:
            user = create_student_account(
                email=email,
                password=password,
                full_name=full_name,
                phone=phone,
                course=course,
                year=year,
                gender=gender or None,
            )
        except AccountError as exc:
            flash(exc.message, 'error')
            return _render_register(allowed_courses=ALLOWED_COURSES, allowed_years=ALLOWED_YEARS, turnstile_site_key=turnstile_site_key, preserve_fields=True, email=email, full_name=full_name, phone=phone, course=course, year=year, gender=gender, password=password, confirm_password=confirm_password)

        try:
            notification_service = get_notification_service()
            notification_service.send_user_approval_email(user)
            notification_service.send_user_approval_sms(user)
        except Exception:
            current_app.logger.exception('Failed to send account-ready notifications')
        flash('Registration successful! Your account is ready. Please log in.', 'success')
        return redirect(url_for('auth.login'))

    return _render_register(allowed_courses=ALLOWED_COURSES, allowed_years=ALLOWED_YEARS, turnstile_site_key=current_app.config.get('TURNSTILE_SITE_KEY', ''))

@auth_bp.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('main.index'))
    
    if request.method == 'POST':
        identifier = (request.form.get('identifier') or request.form.get('email') or '').strip()
        password = request.form.get('password')
        turnstile_token = (request.form.get('cf-turnstile-response') or '').strip()

        if not current_app.config.get('TURNSTILE_SITE_KEY') or not current_app.config.get('TURNSTILE_SECRET_KEY'):
            flash('Cloudflare Turnstile is not configured yet. Please contact admin.', 'error')
            return render_template('auth/login.html', turnstile_site_key='')

        if not _verify_turnstile(turnstile_token, request.remote_addr):
            flash('Please complete the human verification and try again.', 'error')
            return render_template('auth/login.html', turnstile_site_key=current_app.config.get('TURNSTILE_SITE_KEY', ''))
        
        user = find_user_by_identifier(identifier)
        
        if user and user.check_password(password):
            if login_block(user) == 'ACCOUNT_INACTIVE':
                flash('Your account has been deactivated. Please contact an administrator.', 'error')
                return render_template('auth/login.html')
            
            # Keep users signed in across browser restarts for up to 30 days.
            # Start from a clean session so nothing from the anonymous visit
            # (including its CSRF token) is carried into the authenticated one.
            session.clear()
            session_lifetime = current_app.config.get('REMEMBER_COOKIE_DURATION', timedelta(days=30))
            login_user(user, remember=True, duration=session_lifetime)
            # Make the session itself long-lived as well.
            session.permanent = True
            
            # Auto-generate digital ID if member doesn't have one
            if user.member and user.member.needs_id_regeneration():
                try:
                    generate_digital_id(user.member)
                    db.session.commit()
                except Exception as e:
                    # Don't fail login if ID generation fails
                    print(f"Error generating digital ID on login: {e}")
            
            next_page = request.args.get('next')
            if _is_safe_next_url(next_page):
                return redirect(next_page)
            if user.role == 'admin':
                return redirect(url_for('admin.dashboard'))
            if user.role == 'quizmaster':
                return redirect(url_for('quizmaster.dashboard'))
            member = user.member
            if not member or not (member.phone or '').strip() or not is_allowed_course(member.course):
                flash('Please complete your profile details (valid course and phone number) to continue.', 'warning')
                return redirect(url_for('member.profile'))
            return redirect(url_for('member.dashboard'))
        else:
            flash("We couldn't sign you in. Check your email/username and password, then try again.", 'error')
    
    return render_template('auth/login.html', turnstile_site_key=current_app.config.get('TURNSTILE_SITE_KEY', ''))

@auth_bp.route('/logout', methods=['POST'])
@login_required
def logout():
    """Sign out. POST-only and CSRF-protected so a link or image cannot do it."""
    logout_user()
    flash('You have been logged out.', 'info')
    return redirect(url_for('main.index'))

@auth_bp.route('/forgot-password', methods=['GET', 'POST'])
def forgot_password():
    """Request a password reset link via email."""
    if current_user.is_authenticated:
        return redirect(url_for('main.index'))

    if request.method == 'POST':
        print("this part was excuted 456")
        email = request.form.get('email')
        if not email:
            flash('Please enter your email address.', 'error')
            return render_template('auth/forgot_password.html')

        user = find_user_by_email(email)
        member = Member.query.filter_by(user_id=user.id).first() if user else None

        # For security, always show the same message even if the email is not registered
        if user:
            try:
                token = generate_password_reset_token(user)
                reset_url = url_for('auth.reset_password', token=token, _external=True)

                subject = "Reset your Digital Club password"
                html_body = render_template('auth/email_reset_password.html', reset_url=reset_url, user=user)
                print("this part was excuted 123")
                notification_service = get_notification_service()
                notification_service.send_email(
                    to_email=user.email,
                    subject=subject,
                    message=html_body,
                    is_html=True
                )
                if member and (member.phone or '').strip():
                    notification_service.send_sms(member.phone, "We received a request to reset your password. Use the link below to set a new one: \n"  + reset_url + " \n \n If you did not request this, please ignore this message")
            except Exception as e:
                current_app.logger.error(f"Error sending password reset email: {e}")
                # Still show generic message below

        flash('If an account with that email exists, a password reset link has been sent.', 'info')
        return redirect(url_for('auth.login'))

    return render_template('auth/forgot_password.html')


@auth_bp.route('/reset-password/<token>', methods=['GET', 'POST'])
def reset_password(token):
    """Reset password using a token sent via email."""
    if current_user.is_authenticated:
        return redirect(url_for('main.index'))

    user = verify_password_reset_token(token)
    if not user:
        flash('The password reset link is invalid or has expired.', 'error')
        return redirect(url_for('auth.forgot_password'))

    if request.method == 'POST':
        password = request.form.get('password')
        confirm_password = request.form.get('confirm_password')

        if not password or not confirm_password:
            flash('Please fill in all fields.', 'error')
            return render_template('auth/reset_password.html', token=token)

        if password != confirm_password:
            flash('Passwords do not match.', 'error')
            return render_template('auth/reset_password.html', token=token)

        # Update password
        user.set_password(password)
        db.session.commit()

        flash('Your password has been reset. You can now log in.', 'success')
        return redirect(url_for('auth.login'))

    return render_template('auth/reset_password.html', token=token)
