"""Admin reads (Phase 9, first slice).

Read-only on purpose. Admin writes are the riskiest surface in this app, so the
reads they depend on land first: dashboard metrics, the account/member
directory, one account in detail, and the pending-approval queue.

Every route is guarded by ``api_role_required('admin')`` — the role is read from
the session user, never from the request — and every number is counted from the
database. Nothing here estimates, samples or fills a gap with a plausible value;
a metric the schema cannot answer is returned as ``null``.
"""

from flask import request
from flask_login import current_user
from sqlalchemy import func, or_

from app import db
from app.api import api_bp
from app.api.auth import api_role_required
from app.api.errors import ApiError, json_endpoint
from app.api.ratelimit import rate_limit
from app.api.responses import no_store, success
from app.api.serializers import iso, media_url, pagination_meta
from app.api.validation import ValidationError, get_optional_json, get_pagination
from app.models import (
    DailyActiveUser,
    Event,
    FinancialPeriod,
    Member,
    Newsletter,
    News,
    Project,
    User,
)
from app.services.members import member_points_and_rank, membership_summary
from app.time_utils import app_now_naive

ADMIN_ONLY = api_role_required('admin')
# Roles an administrator can assign from the member directory. Administrator
# promotion and demotion stay on the dedicated Jinja routes.
MEMBER_ROLES = ('student', 'quizmaster')


def _not_found(what):
    raise ApiError(f'The requested {what} does not exist.', status=404, code='NOT_FOUND')


def _choice(name, allowed):
    """Read an optional enum query parameter, rejecting anything else."""
    value = (request.args.get(name) or 'any').strip().lower()
    if value not in allowed:
        raise ValidationError({name: f"Choose one of: {', '.join(allowed)}."})
    return None if value == 'any' else value


def _account_payload(user):
    """One account row: identity, role and approval state."""
    member = user.member
    return {
        'user_id': user.id,
        'member_id': member.id if member else None,
        'email': user.email,
        'display_name': member.full_name if member else None,
        'course': member.course if member else None,
        'year': member.year if member else None,
        'student_status': member.status if member else None,
        'role': user.role,
        'is_approved': bool(user.is_approved),
        'is_active': bool(user.is_active_account),
        'is_super_admin': bool(user.is_super_admin),
        'member_number': member.member_id_number if member else None,
        'avatar_url': media_url(member.profile_image) if member else None,
        'registered_at': iso(user.created_at),
    }


def _account_query():
    return User.query.outerjoin(Member, Member.user_id == User.id)


# ---------------------------------------------------------------------------
# Dashboard
# ---------------------------------------------------------------------------

@api_bp.route('/admin/dashboard', methods=['GET'])
@json_endpoint
@rate_limit('admin_read')
@ADMIN_ONLY
def admin_dashboard():
    now = app_now_naive()

    total_members = (
        Member.query.join(User).filter(User.is_active_account.is_(True)).count()
    )
    approved_members = (
        Member.query.join(User)
        .filter(User.is_approved.is_(True), User.is_active_account.is_(True))
        .count()
    )
    pending_accounts = User.query.filter(
        User.is_approved.is_(False), User.is_active_account.is_(True)
    ).count()
    deactivated_accounts = User.query.filter_by(
        role='student', is_active_account=False
    ).count()
    upcoming_events = Event.query.filter(Event.event_date >= now).count()
    newsletter_subscribers = Newsletter.query.filter_by(is_active=True).count()

    try:
        daily_active = DailyActiveUser.query.filter_by(
            activity_date=now.date()
        ).count()
    except Exception:  # pragma: no cover - table absent on an old deployment
        daily_active = None

    period = FinancialPeriod.query.filter_by(status='open').first()
    finance = None
    if period is not None:
        revenue = float(period.get_total_revenue() or 0)
        expenses = float(period.get_total_expenses() or 0)
        finance = {
            'period_id': period.id,
            'period_name': period.name,
            'started_on': iso(period.start_date),
            'revenue': revenue,
            'expenses': expenses,
            'balance': round(revenue - expenses, 2),
        }

    recent_news = (
        News.query.order_by(News.published_date.desc(), News.id.desc()).limit(5).all()
    )
    recent_signups = (
        User.query.filter_by(role='student')
        .order_by(User.created_at.desc(), User.id.desc())
        .limit(5)
        .all()
    )

    return no_store(
        success(
            {
                'members': {
                    'total': total_members,
                    'approved': approved_members,
                    'pending_approval': pending_accounts,
                    'deactivated': deactivated_accounts,
                },
                'events': {'upcoming': upcoming_events},
                'newsletter': {'active_subscribers': newsletter_subscribers},
                'activity': {'daily_active_users': daily_active},
                'finance': finance,
                'recent': {
                    'news': [
                        {
                            'id': item.id,
                            'title': item.title,
                            'published_at': iso(item.published_date),
                        }
                        for item in recent_news
                    ],
                    'signups': [
                        {
                            'user_id': user.id,
                            'email': user.email,
                            'display_name': user.member.full_name if user.member else None,
                            'registered_at': iso(user.created_at),
                        }
                        for user in recent_signups
                    ],
                },
            }
        )
    )


# ---------------------------------------------------------------------------
# Accounts and members
# ---------------------------------------------------------------------------

@api_bp.route('/admin/members', methods=['GET'])
@json_endpoint
@rate_limit('admin_read')
@ADMIN_ONLY
def admin_members():
    paging = get_pagination(max_per_page=100)
    approval = _choice('approval', ('any', 'approved', 'pending'))
    role = _choice('role', ('any', 'student', 'quizmaster', 'admin'))
    account_state = _choice('account', ('any', 'active', 'deactivated'))
    student_status = _choice('status', ('any', 'student', 'alumni'))

    query = _account_query()
    term = (request.args.get('q') or '').strip()
    if term:
        query = query.filter(
            or_(
                User.email.ilike(f'%{term}%'),
                Member.full_name.ilike(f'%{term}%'),
                Member.member_id_number.ilike(f'%{term}%'),
            )
        )
    if approval is not None:
        query = query.filter(User.is_approved.is_(approval == 'approved'))
    if role is not None:
        query = query.filter(User.role == role)
    if account_state is not None:
        query = query.filter(User.is_active_account.is_(account_state == 'active'))
    if student_status is not None:
        query = query.filter(Member.status == student_status)

    course = (request.args.get('course') or '').strip()
    if course:
        query = query.filter(Member.course.ilike(f'%{course}%'))
    year = (request.args.get('year') or '').strip()
    if year:
        query = query.filter(Member.year.ilike(f'%{year}%'))

    total = query.count()
    users = (
        query.order_by(User.created_at.desc(), User.id.desc())
        .offset(paging['offset'])
        .limit(paging['per_page'])
        .all()
    )
    return no_store(
        success(
            [_account_payload(user) for user in users],
            meta={'pagination': pagination_meta(paging, total)},
        )
    )


@api_bp.route('/admin/members/<int:user_id>', methods=['GET'])
@json_endpoint
@rate_limit('admin_read')
@ADMIN_ONLY
def admin_member_detail(user_id):
    user = User.query.get(user_id)
    if user is None:
        _not_found('account')

    payload = _account_payload(user)
    member = user.member
    if member is None:
        payload['membership'] = None
        payload['points'] = None
        payload['privacy'] = None
        payload['counts'] = None
        return no_store(success(payload))

    points, rank = member_points_and_rank(member)
    payload['membership'] = membership_summary(member)
    payload['points'] = {'total': points, 'rank': rank}
    payload['privacy'] = member.get_privacy()
    payload['counts'] = {
        'projects': Project.query.filter_by(member_id=member.id).count(),
        'reward_transactions': member.reward_transactions.count(),
    }
    return no_store(success(payload))


@api_bp.route('/admin/members/<int:user_id>', methods=['PATCH'])
@json_endpoint
@rate_limit('admin_write')
@ADMIN_ONLY
def admin_member_update(user_id):
    """Change a member's role or access, mirroring the Jinja admin rules.

    Access changes require the acting administrator's own password, exactly as
    ``/admin/members/<id>/toggle-active`` does. Super administrators and the
    acting account itself are protected, and an admin role cannot be changed
    from here.
    """
    user = User.query.get(user_id)
    if user is None:
        _not_found('account')

    payload = get_optional_json()
    if not payload:
        raise ValidationError({'body': 'Provide a role or an access change.'})
    if user.id == current_user.id:
        raise ApiError(
            'You cannot change your own role or access.',
            status=409,
            code='CANNOT_MODIFY_SELF',
        )
    if user.is_super_admin:
        raise ApiError(
            'A super administrator account is protected.',
            status=409,
            code='SUPER_ADMIN_PROTECTED',
        )

    changed = False
    if 'role' in payload:
        role = payload['role']
        if role not in MEMBER_ROLES:
            raise ValidationError({'role': 'Choose student or quizmaster.'})
        if user.role == 'admin':
            raise ApiError(
                'An administrator role cannot be changed here.',
                status=409,
                code='ADMIN_ROLE_IMMUTABLE',
            )
        if user.role != role:
            user.role = role
            changed = True

    if 'is_active' in payload:
        active = payload['is_active']
        if not isinstance(active, bool):
            raise ValidationError({'is_active': 'Expected true or false.'})
        password = payload.get('password')
        if not isinstance(password, str) or not password:
            raise ValidationError(
                {'password': 'Your password is required to change access.'}
            )
        if not current_user.check_password(password):
            raise ApiError(
                'Your password is incorrect.', status=403, code='PASSWORD_INVALID'
            )
        if bool(user.is_active_account) != active:
            user.is_active_account = active
            changed = True

    if changed:
        db.session.commit()
    return no_store(success(_account_payload(user)))


@api_bp.route('/admin/approvals', methods=['GET'])
@json_endpoint
@rate_limit('admin_read')
@ADMIN_ONLY
def admin_approvals():
    """Accounts waiting for an administrator, oldest first."""
    paging = get_pagination(max_per_page=100)
    query = _account_query().filter(
        User.is_approved.is_(False), User.is_active_account.is_(True)
    )
    total = query.count()
    users = (
        query.order_by(User.created_at.asc(), User.id.asc())
        .offset(paging['offset'])
        .limit(paging['per_page'])
        .all()
    )
    return no_store(
        success(
            [_account_payload(user) for user in users],
            meta={'pagination': pagination_meta(paging, total)},
        )
    )
