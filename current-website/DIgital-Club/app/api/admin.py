"""Admin reads (Phase 9, first slice).

Read-only on purpose. Admin writes are the riskiest surface in this app, so the
reads they depend on land first: dashboard metrics, the account/member
directory, one account in detail, and the pending-approval queue.

Every route is guarded by ``api_role_required('admin')`` — the role is read from
the session user, never from the request — and every number is counted from the
database. Nothing here estimates, samples or fills a gap with a plausible value;
a metric the schema cannot answer is returned as ``null``.
"""

import os

from flask import current_app, request, send_file
from flask_login import current_user
from sqlalchemy import func, or_

from app import db
from app.api import api_bp
from app.api.auth import api_role_required
from app.api.errors import ApiError, json_endpoint
from app.api.ratelimit import rate_limit
from app.api.responses import no_store, success
from app.api.serializers import iso, media_url, pagination_meta
from app.api.validation import ValidationError, get_optional_json, get_pagination, get_string
from app.models import (
    DailyActiveUser,
    Event,
    FinancialPeriod,
    LeadershipAppointment,
    Member,
    MembershipPayment,
    Newsletter,
    News,
    Project,
    User,
)
from app.api.serializers import member_avatar, profile_avatar_url
from app.services.members import member_points_and_rank, membership_summary
from app.services.reconciliation import PaymentError, approve_claim, reject_claim
from app.time_utils import app_now_naive, utc_now

ADMIN_ONLY = api_role_required('admin')

# Valid administrative positions offered for appointment. These mirror the
# club's LeadershipAppointment position vocabulary in app.leadership.POSITIONS.
ADMIN_POSITIONS = (
    'chairperson',
    'vice_chairperson',
    'secretary',
    'treasurer',
    'project_manager',
    'communication_branding',
    'coordination_officer',
    'event_planner',
)


def _admin_payload(user):
    """An administrator record for the Admins section.

    Includes the active LeadershipAppointment (if any), the effective
    permission set, and the member's identity and access status.
    """
    from app.leadership import active_appointment, permissions_for, position_label

    member = user.member
    appointment = active_appointment(user)
    payload = {
        'user_id': user.id,
        'email': user.email,
        'display_name': member.full_name if member else None,
        'course': member.course if member else None,
        'year': member.year if member else None,
        'student_status': member.status if member else None,
        'is_approved': bool(user.is_approved),
        'is_active': bool(user.is_active_account),
        'is_super_admin': bool(user.is_super_admin),
        'member_number': member.member_id_number if member else None,
        'avatar_url': profile_avatar_url(member.profile_image) if member else None,
        'avatar': member_avatar(member) if member else None,
        'registered_at': iso(user.created_at),
    }
    if appointment is not None:
        payload['position'] = appointment.position
        payload['position_label'] = position_label(appointment.position)
        payload['permissions'] = sorted(permissions_for(user))
        payload['appointed_at'] = iso(appointment.appointed_at)
        payload['appointed_by'] = appointment.appointed_by
        payload['note'] = appointment.note
    else:
        payload['position'] = None
        payload['position_label'] = None
        payload['permissions'] = sorted(permissions_for(user))
        payload['appointed_at'] = None
        payload['appointed_by'] = None
        payload['note'] = None
    return payload


def _not_found(what):
    raise ApiError(f'The requested {what} does not exist.', status=404, code='NOT_FOUND')


def _choice(name, allowed):
    """Read an optional enum query parameter, rejecting anything else."""
    value = (request.args.get(name) or 'any').strip().lower()
    if value not in allowed:
        raise ValidationError({name: f"Choose one of: {', '.join(allowed)}."})
    return None if value == 'any' else value


def _account_payload(user):
    """One account row: identity, role and approval state.

    The ``role`` field reflects the account's administrative level: ``admin``
    for appointed or bootstrap administrators, ``student`` for ordinary
    members. The member's administrative role lives on their
    ``LeadershipAppointment``, never on this column.
    """
    member = user.member
    role = user.role
    return {
        'user_id': user.id,
        'member_id': member.id if member else None,
        'email': user.email,
        'display_name': member.full_name if member else None,
        'course': member.course if member else None,
        'year': member.year if member else None,
        'student_status': member.status if member else None,
        'role': role,
        'is_approved': bool(user.is_approved),
        'is_active': bool(user.is_active_account),
        'is_super_admin': bool(user.is_super_admin),
        'member_number': member.member_id_number if member else None,
        'avatar_url': profile_avatar_url(member.profile_image) if member else None,
        'avatar': member_avatar(member) if member else None,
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
    role = _choice('role', ('any', 'student', 'admin'))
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
    """Change a member's access (suspend or restore sign-in).

    Role and administrative access changes are handled by the Admins area
    (``/admin/admins``), which uses LeadershipAppointment to record the
    person's administrative role instead of a second account type.

    Access changes require the acting administrator's own password, exactly as
    ``/admin/members/<id>/toggle-active`` does. Super administrators and the
    acting account itself are protected.
    """
    user = User.query.get(user_id)
    if user is None:
        _not_found('account')

    payload = get_optional_json()
    if not payload:
        raise ValidationError({'body': 'Provide an access change.'})
    if user.id == current_user.id:
        raise ApiError(
            'You cannot change your own access.',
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


# ---------------------------------------------------------------------------
# Administrative users (Admins section)
# ---------------------------------------------------------------------------

@api_bp.route('/admin/admins', methods=['GET'])
@json_endpoint
@rate_limit('admin_read')
@ADMIN_ONLY
def admin_admins():
    """List existing administrators with their leadership appointment and
    effective permission set.

    Every listed account has ``role == 'admin'``. Appointed administrators
    also carry an active ``LeadershipAppointment`` that gives their specific
    role and permissions; bootstrap administrators (no appointment yet)
    retain the legacy full-access fallback.
    """
    from app.leadership import permissions_for

    paging = get_pagination(max_per_page=100)
    query = _account_query().filter(User.role == 'admin')
    total = query.count()
    users = (
        query.order_by(User.created_at.desc(), User.id.desc())
        .offset(paging['offset'])
        .limit(paging['per_page'])
        .all()
    )
    return no_store(
        success(
            [_admin_payload(user) for user in users],
            meta={'pagination': pagination_meta(paging, total)},
        )
    )


@api_bp.route('/admin/admins/<int:user_id>', methods=['GET'])
@json_endpoint
@rate_limit('admin_read')
@ADMIN_ONLY
def admin_admin_detail(user_id):
    """One administrator's record, including their appointment and permissions."""
    user = User.query.get(user_id)
    if user is None or user.role != 'admin':
        _not_found('administrator')
    return no_store(success(_admin_payload(user)))


@api_bp.route('/admin/admins/<int:user_id>/appoint', methods=['POST'])
@json_endpoint
@rate_limit('admin_write')
@ADMIN_ONLY
def admin_appoint(user_id):
    """Promote an existing member to an administrator with a chosen role.

    The member account is reused: no new identity, no new registration, no
    duplicate profile. Only an administrator who is already authorised to
    manage leadership may appoint, and a member who is already an
    administrator cannot be appointed again.
    """
    from app.leadership import (
        active_appointment,
        can_manage_leadership,
        is_bootstrap_admin,
        permissions_for,
        position_label,
        record_audit,
    )

    user = User.query.get(user_id)
    if user is None:
        _not_found('account')
    if user.role == 'admin':
        raise ApiError(
            'That member is already an administrator.',
            status=409,
            code='ALREADY_ADMIN',
        )
    if user.is_super_admin:
        raise ApiError(
            'The platform owner account is not appointed through this interface.',
            status=409,
            code='PROTECTED_ACCOUNT',
        )
    if not can_manage_leadership(current_user) and not is_bootstrap_admin(current_user):
        raise ApiError(
            'You are not authorised to appoint administrators.',
            status=403,
            code='FORBIDDEN',
        )
    if user.id == current_user.id:
        raise ApiError(
            'You cannot appoint yourself.',
            status=409,
            code='CANNOT_APPOINT_SELF',
        )

    payload = get_optional_json()
    if not payload:
        raise ValidationError({'body': 'Choose a role for this appointment.'})
    position = get_string(payload, 'position', max_length=40)
    if position not in ADMIN_POSITIONS:
        raise ValidationError(
            {'position': f"Choose one of: {', '.join(ADMIN_POSITIONS)}."}
        )

    existing = active_appointment(user)
    if existing is not None:
        existing.status = 'ended'
        existing.ended_at = db.func.now()
        existing.ended_by = current_user.id

    appointment = LeadershipAppointment(
        user_id=user.id,
        position=position,
        status='active',
        appointed_by=current_user.id,
        note=get_string(payload, 'note', required=False, max_length=500),
    )
    db.session.add(appointment)
    db.session.flush()

    user.role = 'admin'
    db.session.flush()

    record_audit(
        'admin.appoint',
        'user',
        user.id,
        actor=current_user,
        before={'role': 'student', 'position': existing.position if existing else None},
        after={'role': 'admin', 'position': position},
    )
    db.session.commit()
    return no_store(
        success(
            {
                **_admin_payload(user),
                'appointment_id': appointment.id,
                'appointed_by': current_user.id,
                'appointed_at': iso(appointment.appointed_at),
                'note': appointment.note,
            }
        )
    )


@api_bp.route('/admin/admins/<int:user_id>/role', methods=['PATCH'])
@json_endpoint
@rate_limit('admin_write')
@ADMIN_ONLY
def admin_change_role(user_id):
    """Change an appointed administrator's role.

    The member account, identity, credentials and history are untouched; only
    the active LeadershipAppointment position changes and the permission set
    is recomputed from it.
    """
    from app.leadership import (
        active_appointment,
        can_manage_leadership,
        is_bootstrap_admin,
        permissions_for,
        position_label,
        record_audit,
    )

    user = User.query.get(user_id)
    if user is None or user.role != 'admin':
        _not_found('administrator')
    if user.is_super_admin:
        raise ApiError(
            'The platform owner account is not edited through this interface.',
            status=409,
            code='PROTECTED_ACCOUNT',
        )
    if not can_manage_leadership(current_user) and not is_bootstrap_admin(current_user):
        raise ApiError(
            'You are not authorised to change administrative roles.',
            status=403,
            code='FORBIDDEN',
        )
    if user.id == current_user.id:
        raise ApiError(
            'You cannot change your own role.',
            status=409,
            code='CANNOT_MODIFY_SELF',
        )

    appointment = active_appointment(user)
    if appointment is None:
        raise ApiError(
            'This administrator has no specific role assignment yet (legacy full access). '
            'Revoke and re-appoint with a role, or appoint a position for this account.',
            status=409,
            code='NO_ROLE_ASSIGNMENT',
        )

    payload = get_optional_json()
    if not payload:
        raise ValidationError({'body': 'Choose a new role for this administrator.'})
    position = get_string(payload, 'position', max_length=40)
    if position not in ADMIN_POSITIONS:
        raise ValidationError(
            {'position': f"Choose one of: {', '.join(ADMIN_POSITIONS)}."}
        )
    if position == appointment.position:
        return no_store(success(_admin_payload(user)))

    previous = appointment.position
    appointment.position = position
    record_audit(
        'admin.change_role',
        'user',
        user.id,
        actor=current_user,
        before={'role': 'admin', 'position': previous},
        after={'role': 'admin', 'position': position},
    )
    db.session.commit()
    return no_store(success(_admin_payload(user)))


@api_bp.route('/admin/admins/<int:user_id>/revoke', methods=['POST'])
@json_endpoint
@rate_limit('admin_write')
@ADMIN_ONLY
def admin_revoke(user_id):
    """Revoke an administrator's access.

    The member remains a registered member with their credentials, profile and
    history intact. Only their active LeadershipAppointment is ended (if any)
    and their account role is returned to ``student``.
    """
    from app.leadership import (
        active_appointment,
        can_manage_leadership,
        is_bootstrap_admin,
        permissions_for,
        record_audit,
    )

    user = User.query.get(user_id)
    if user is None or user.role != 'admin':
        _not_found('administrator')
    if user.is_super_admin:
        raise ApiError(
            'The platform owner account cannot be revoked through this interface.',
            status=409,
            code='PROTECTED_ACCOUNT',
        )
    if not can_manage_leadership(current_user) and not is_bootstrap_admin(current_user):
        raise ApiError(
            'You are not authorised to revoke administrative access.',
            status=403,
            code='FORBIDDEN',
        )
    if user.id == current_user.id:
        raise ApiError(
            'You cannot revoke your own administrative access.',
            status=409,
            code='CANNOT_REVOKE_SELF',
        )

    # Safeguard: never leave the platform with no administrator.
    remaining = (
        User.query
        .filter(User.role == 'admin')
        .filter(User.id != user.id)
        .count()
    )
    if remaining == 0:
        raise ApiError(
            'This is the last administrator. Revoking this account would leave the '
            'platform with no administrator. Keep at least one administrator and try again.',
            status=409,
            code='LAST_ADMINISTRATION',
        )

    appointment = active_appointment(user)
    previous_role = 'admin'
    previous_position = appointment.position if appointment is not None else None
    if appointment is not None:
        appointment.status = 'ended'
        appointment.ended_at = db.func.now()
        appointment.ended_by = current_user.id
    user.role = 'student'

    record_audit(
        'admin.revoke',
        'user',
        user.id,
        actor=current_user,
        before={'role': 'admin', 'position': previous_position},
        after={'role': 'student', 'position': None},
    )
    db.session.commit()
    return no_store(success(_account_payload(user)))


# ---------------------------------------------------------------------------
# Membership payment verification
# ---------------------------------------------------------------------------

def _membership_payment_admin_payload(payment):
    member = payment.member
    return {
        'id': payment.id,
        'member': {
            'id': member.id if member else None,
            'display_name': member.full_name if member else None,
            'email': member.user.email if member and member.user else None,
        },
        'amount': payment.amount,
        'method': payment.payment_method,
        'plan': payment.plan,
        'semester': payment.semester,
        'reference': payment.reference,
        'status': payment.status,
        'source': payment.source,
        'proof_available': bool(payment.proof_path),
        'period': {
            'start': iso(payment.start_date),
            'end': iso(payment.end_date),
        },
        'submitted_at': iso(payment.created_at),
        'verified_at': iso(payment.verified_at),
        'rejection_reason': payment.rejection_reason,
    }


@api_bp.route('/admin/membership/payments', methods=['GET'])
@json_endpoint
@rate_limit('admin_read')
@ADMIN_ONLY
def admin_membership_payments():
    """Member-submitted membership payments, newest first."""
    wanted = (request.args.get('status') or 'pending').strip().lower()
    if wanted not in ('pending', 'verified', 'rejected', 'all'):
        raise ValidationError({'status': 'Choose pending, verified, rejected or all.'})
    query = MembershipPayment.query.filter(MembershipPayment.source == 'member')
    if wanted != 'all':
        query = query.filter(MembershipPayment.status == wanted)
    payments = query.order_by(MembershipPayment.created_at.desc()).limit(200).all()
    return no_store(
        success([_membership_payment_admin_payload(payment) for payment in payments])
    )


@api_bp.route('/admin/membership/payments/<int:payment_id>/verify', methods=['POST'])
@json_endpoint
@rate_limit('admin_write')
@ADMIN_ONLY
def admin_verify_membership_payment(payment_id):
    """Approve or reject one pending payment. Entitlement is never client-driven."""
    payment = MembershipPayment.query.get(payment_id)
    if payment is None:
        raise ApiError('That payment does not exist.', status=404, code='NOT_FOUND')
    if payment.status != 'pending':
        raise ApiError(
            'This payment has already been reviewed.',
            status=409,
            code='PAYMENT_ALREADY_REVIEWED',
        )
    payload = get_optional_json()
    action = get_string(payload, 'action', max_length=20)
    if action not in ('approve', 'reject'):
        raise ValidationError({'action': 'Choose approve or reject.'})

    if action == 'approve':
        # Mobile-money claims are only approved against an independently
        # recorded transaction; the service rechecks amount, provider and the
        # single-use rule before anything is activated.
        if payment.provider:
            try:
                payment, _ = approve_claim(current_user, payment)
            except PaymentError as error:
                raise ApiError(error.message, status=error.status, code=error.code)
        else:
            payment.status = 'verified'
            payment.verified_by = current_user.id
            payment.verified_at = utc_now()
            payment.rejection_reason = None
            db.session.commit()
    else:
        reason = get_string(payload, 'reason', max_length=500)
        if payment.provider:
            try:
                reject_claim(current_user, payment, reason)
            except PaymentError as error:
                raise ApiError(error.message, status=error.status, code=error.code)
        else:
            payment.status = 'rejected'
            payment.verified_by = current_user.id
            payment.verified_at = utc_now()
            payment.rejection_reason = reason
            db.session.commit()
    return no_store(success(_membership_payment_admin_payload(payment)))


@api_bp.route('/admin/membership/payments/<int:payment_id>/proof', methods=['GET'])
@json_endpoint
@rate_limit('admin_read')
@ADMIN_ONLY
def admin_membership_payment_proof(payment_id):
    """Serve a submitted proof file to an administrator only."""
    payment = MembershipPayment.query.get(payment_id)
    if payment is None or not payment.proof_path:
        raise ApiError('That proof is not available.', status=404, code='NOT_FOUND')
    directory = os.path.join(current_app.config['UPLOAD_FOLDER'], 'membership_proofs')
    path = os.path.join(directory, os.path.basename(payment.proof_path))
    if not os.path.exists(path):
        raise ApiError('That proof is not available.', status=404, code='NOT_FOUND')
    response = send_file(path, as_attachment=False)
    return no_store(response)
