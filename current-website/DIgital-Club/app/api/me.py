"""Current-user context for the SPA (contract §12.9.2).

``GET /me`` is the single replacement for the demo session that used to live in
``localStorage``. It returns only the signed-in user's own identity plus the
capabilities the React shell needs to hide actions it cannot perform; the server
still enforces every one of them.

Contact details, payment records and administrative attributes stay out. Profile
completion is reported rather than enforced, so reads are not redirected the way
``member_bp.before_request`` does for HTML pages.
"""

from flask import current_app
from flask_login import current_user

from app.api import api_bp
from app.api.auth import api_login_required, api_role_required
from app.api.errors import json_endpoint
from app.api.ratelimit import rate_limit
from app.api.responses import no_store, success
from app.api.serializers import member_avatar
from app.member_requirements import is_allowed_course
from app.services.accounts import account_status, ensure_member_profile, username_for_user
from app.services.members import member_points_and_rank, membership_summary, tier_state

PROFILE_FIELDS = ('phone', 'course', 'year')


def _profile_completion(member):
    """Report the profile fields the member experience needs but is missing."""
    if member is None:
        return {
            'required': True,
            'missing_fields': ['member_profile'],
            'percent': 0,
        }
    missing = []
    if not (getattr(member, 'phone', '') or '').strip():
        missing.append('phone')
    if not is_allowed_course(getattr(member, 'course', None)):
        missing.append('course')
    if not (getattr(member, 'year', '') or '').strip():
        missing.append('year')
    percent = round((len(PROFILE_FIELDS) - len(missing)) / len(PROFILE_FIELDS) * 100)
    return {'required': bool(missing), 'missing_fields': missing, 'percent': percent}


def capabilities_for(user):
    """Derived permission strings the client uses for presentation only.

    Anything added here must already be enforced by a server-side decorator;
    this list never grants access, it only lets the shell avoid showing actions
    that would fail.
    """
    capabilities = []
    if getattr(user, 'member', None) is not None:
        capabilities.extend(
            [
                'member.panel',
                'member.profile.write',
                'member.projects.write',
                'member.events.rsvp',
                'member.notifications.write',
                'member.sessions.report',
                'member.quizzes.attempt',
                'member.competitions.write',
                'member.elections.write',
                'member.teams.write',
            ]
        )
    if user.role == 'quizmaster':
        capabilities.append('quizmaster.author')
    if user.role == 'admin':
        capabilities.append('admin.panel')
    return capabilities


def _member_aggregates(member):
    """Points, rank, tier and membership for the signed-in member.

    These are the values the member panel previously took from demo data. They
    are computed here so ``/me`` answers the shell's identity question in one
    request instead of ten.
    """
    points, rank = member_points_and_rank(member)
    tier, next_tier = tier_state(points)
    return {
        'points': points,
        'rank': rank,
        'tier': tier,
        'next_tier': next_tier,
        'membership': membership_summary(member),
        'digital_id': {'status': 'active' if member.digital_id_path else 'pending'},
    }


def build_me_payload(user):
    """The shared identity projection used by ``/me`` and ``/auth/login``."""
    member = getattr(user, 'member', None)
    return {
        'user': {
            'id': user.id,
            'full_name': (member.full_name if member else '') or user.email.split('@')[0],
            'email': user.email,
            'username': username_for_user(user),
            'role': user.role,
            'status': account_status(user),
            'is_super_admin': bool(getattr(user, 'is_super_admin', False)),
            'avatar': member_avatar(member) if member else None,
        },
        'member': None
        if member is None
        else {
            'id': member.id,
            'member_number': member.member_id_number,
            'course': member.course,
            'year': member.year,
            'status': member.status,
            **_member_aggregates(member),
        },
        'profile_completion': _profile_completion(member),
        'capabilities': capabilities_for(user),
    }


def _unread_notifications(member):
    """Unread member notifications, or 0 when the member has none / it fails."""
    if member is None:
        return 0
    try:
        from app.models import MemberNotification

        return MemberNotification.query.filter_by(
            member_id=member.id, is_read=False
        ).count()
    except Exception:  # pragma: no cover - schema differences on old databases
        current_app.logger.debug('unread notification count unavailable', exc_info=True)
        return 0


@api_bp.route('/me', methods=['GET'])
@json_endpoint
@rate_limit('me')
@api_login_required
def me():
    member = getattr(current_user, 'member', None)
    return no_store(
        success(build_me_payload(current_user), meta={'unread_notifications': _unread_notifications(member)})
    )


@api_bp.route('/me/member-view', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_role_required('admin')
def prepare_member_view():
    """Make sure an administrator has the member profile the member view needs.

    This is a dashboard-view preparation, not a role switch: the account remains
    an administrator and every admin endpoint still enforces that role. Existing
    member profiles are returned unchanged. Regular members cannot call it.
    """
    member = ensure_member_profile(current_user)
    return no_store(
        success(build_me_payload(current_user), meta={'unread_notifications': _unread_notifications(member)})
    )


@api_bp.route('/me/password', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def change_password():
    """Change the signed-in user's password (contract AU8).

    The current password is required, the same minimum length as the HTML form
    is enforced, and the password is re-hashed by the model. Sessions that are
    already open stay open: invalidating them needs a session-epoch column the
    schema does not have (audit R16), so that part of AU8 is not claimed.
    """
    from app.api.validation import ValidationError, get_string, require_json

    payload = require_json()
    current_password = get_string(payload, 'current_password', max_length=200)
    new_password = get_string(payload, 'new_password', max_length=200)
    if not current_user.check_password(current_password):
        from app.api.responses import error

        return error(
            'CURRENT_PASSWORD_INVALID',
            'The current password is incorrect.',
            400,
        )
    if len(new_password) < 6:
        raise ValidationError({'new_password': 'Use at least 6 characters.'})
    if new_password == current_password:
        raise ValidationError({'new_password': 'Choose a different password.'})
    current_user.set_password(new_password)
    from app import db

    db.session.commit()
    return '', 204
