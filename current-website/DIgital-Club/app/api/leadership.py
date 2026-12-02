"""Leadership appointments and the effective permission map."""

from app import db
from app.api import api_bp
from app.api.errors import ApiError, json_endpoint
from app.api.responses import no_store, success
from app.api.validation import get_int, get_optional_json, get_string, require_json
from app.leadership import (
    POSITIONS,
    active_appointment,
    api_permission_required,
    permissions_for,
    position_label,
    record_audit,
)
from app.models import LeadershipAppointment, Member, User
from app.api.serializers import iso


def _appointment_payload(appointment):
    member = Member.query.filter_by(user_id=appointment.user_id).first()
    return {
        'id': appointment.id,
        'user_id': appointment.user_id,
        'name': member.full_name if member else appointment.user.email,
        'email': appointment.user.email if appointment.user else None,
        'member_number': member.member_id_number if member else None,
        'position': appointment.position,
        'position_label': position_label(appointment.position),
        'status': appointment.status,
        'appointed_at': iso(appointment.appointed_at),
        'ended_at': iso(appointment.ended_at),
        'note': appointment.note,
    }


@api_bp.route('/admin/leadership', methods=['GET'])
@json_endpoint
@api_permission_required('admin.accounts.view')
def leadership_list():
    appointments = (
        LeadershipAppointment.query
        .order_by(LeadershipAppointment.status.desc(), LeadershipAppointment.id.desc())
        .limit(200).all()
    )
    roles = [
        {
            'id': position,
            'label': entry['label'],
            'permissions': sorted(entry['permissions']),
        }
        for position, entry in POSITIONS.items()
    ]
    return no_store(success({
        'appointments': [_appointment_payload(row) for row in appointments],
        'roles': roles,
    }))


@api_bp.route('/admin/leadership', methods=['POST'])
@json_endpoint
@api_permission_required('admin.roles.manage')
def leadership_appoint():
    from flask_login import current_user

    payload = require_json()
    position = get_string(payload, 'position', max_length=40)
    if position not in POSITIONS:
        raise ApiError('Choose a club leadership position.', status=422, code='VALIDATION_ERROR')

    user = None
    if payload.get('user_id') not in (None, ''):
        user = User.query.get(get_int(payload, 'user_id', minimum=1))
    elif payload.get('email'):
        user = User.query.filter_by(email=get_string(payload, 'email', max_length=120).lower()).first()
    if user is None:
        raise ApiError('That account does not exist. Invite the member first.', status=404, code='NOT_FOUND')
    if user.is_super_admin and position != 'chairperson':
        raise ApiError(
            'The platform owner account keeps its bootstrap access.',
            status=409,
            code='PROTECTED_ACCOUNT',
        )

    existing = active_appointment(user)
    if existing is not None and existing.position == position:
        return no_store(success(_appointment_payload(existing)))

    previous = None
    if existing is not None:
        existing.status = 'ended'
        existing.ended_at = db.func.now()
        existing.ended_by = current_user.id
        previous = existing.position

    appointment = LeadershipAppointment(
        user_id=user.id,
        position=position,
        status='active',
        appointed_by=current_user.id,
        note=get_string(payload, 'note', required=False, max_length=500),
    )
    db.session.add(appointment)
    db.session.flush()
    record_audit(
        'leadership.appoint', 'leadership_appointment', appointment.id,
        actor=current_user, before=previous, after=position,
    )
    db.session.commit()
    return no_store(success(_appointment_payload(appointment), status=201))


@api_bp.route('/admin/leadership/<int:appointment_id>/end', methods=['POST'])
@json_endpoint
@api_permission_required('admin.roles.manage')
def leadership_end(appointment_id):
    from flask_login import current_user

    payload = get_optional_json()
    appointment = LeadershipAppointment.query.get(appointment_id)
    if appointment is None:
        raise ApiError('That appointment does not exist.', status=404, code='NOT_FOUND')
    if appointment.status != 'active':
        return no_store(success(_appointment_payload(appointment)))
    if appointment.user_id == current_user.id:
        raise ApiError(
            'You cannot end your own appointment. Ask the Chairperson or Vice Chairperson.',
            status=409,
            code='SELF_ACTION',
        )
    appointment.status = 'ended'
    appointment.ended_at = db.func.now()
    appointment.ended_by = current_user.id
    record_audit(
        'leadership.end', 'leadership_appointment', appointment.id,
        actor=current_user,
        before=appointment.position,
        reason=get_string(payload, 'reason', required=False, max_length=500),
    )
    db.session.commit()
    return no_store(success(_appointment_payload(appointment)))


@api_bp.route('/me/permissions', methods=['GET'])
@json_endpoint
def my_permissions():
    from flask_login import current_user

    if not current_user.is_authenticated:
        raise ApiError('Authentication is required.', status=401, code='AUTH_REQUIRED')
    appointment = active_appointment(current_user)
    return no_store(success({
        'role': current_user.role,
        'position': appointment.position if appointment else None,
        'position_label': position_label(appointment.position) if appointment else None,
        'permissions': sorted(permissions_for(current_user)),
    }))
