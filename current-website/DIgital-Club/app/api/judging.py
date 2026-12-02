"""Scoped competition judging: invitations, acceptance and the judge's list.

Accepting an invitation activates the existing ``CompetitionJudge`` row. The
judge gains no competition-administration permission and every judging route
checks that the assignment belongs to the requested competition.
"""

from flask import request
from flask_login import current_user

from app import db
from app.api import api_bp
from app.api.errors import ApiError, json_endpoint
from app.api.responses import no_store, success
from app.api.validation import get_int, get_optional_json, get_pagination, get_string, require_json
from app.leadership import active_appointment, api_permission_required, has_permission, record_audit
from app.models import Competition, CompetitionJudge, JudgeInvitation, Member, User
from app.api.serializers import iso


def _invitation_payload(invitation):
    member = Member.query.filter_by(user_id=invitation.user_id).first()
    return {
        'id': invitation.id,
        'competition': {
            'id': invitation.competition.id,
            'title': invitation.competition.title,
            'status': invitation.competition.status,
        },
        'judge': {
            'user_id': invitation.user_id,
            'name': member.full_name if member else None,
            'email': invitation.user.email if invitation.user else None,
        },
        'invited_by': invitation.inviter.email if invitation.inviter else None,
        'status': invitation.status,
        'message': invitation.message,
        'created_at': iso(invitation.created_at),
        'responded_at': iso(invitation.responded_at),
    }


@api_bp.route('/admin/competitions/<int:competition_id>/judge-invitations', methods=['GET'])
@json_endpoint
@api_permission_required('competitions.assign_judges')
def competition_judge_invitations(competition_id):
    competition = Competition.query.get(competition_id)
    if competition is None:
        raise ApiError('That competition does not exist.', status=404, code='NOT_FOUND')
    invitations = (
        JudgeInvitation.query.filter_by(competition_id=competition_id)
        .order_by(JudgeInvitation.created_at.desc()).all()
    )
    return no_store(success([_invitation_payload(row) for row in invitations]))


@api_bp.route('/admin/competitions/<int:competition_id>/judge-invitations', methods=['POST'])
@json_endpoint
@api_permission_required('competitions.assign_judges')
def competition_invite_judge(competition_id):
    competition = Competition.query.get(competition_id)
    if competition is None:
        raise ApiError('That competition does not exist.', status=404, code='NOT_FOUND')
    payload = require_json()
    user = None
    if payload.get('user_id') not in (None, ''):
        user = User.query.get(get_int(payload, 'user_id', minimum=1))
    elif payload.get('email'):
        user = User.query.filter_by(email=get_string(payload, 'email', max_length=120).lower()).first()
    if user is None:
        raise ApiError('That account does not exist.', status=404, code='NOT_FOUND')
    if user.id == current_user.id:
        raise ApiError(
            'Invite another leader; you cannot invite yourself to judge.',
            status=409,
            code='SELF_INVITE',
        )

    existing = JudgeInvitation.query.filter_by(
        competition_id=competition_id, user_id=user.id
    ).first()
    if existing is not None:
        if existing.status in ('invited', 'accepted'):
            return no_store(success(_invitation_payload(existing)))
        existing.status = 'invited'
        existing.invited_by = current_user.id
        existing.responded_at = None
        existing.revoked_at = None
        existing.message = get_string(payload, 'message', required=False, max_length=500)
        invitation = existing
    else:
        invitation = JudgeInvitation(
            competition_id=competition_id,
            user_id=user.id,
            invited_by=current_user.id,
            status='invited',
            message=get_string(payload, 'message', required=False, max_length=500),
        )
        db.session.add(invitation)
    db.session.flush()
    record_audit(
        'judging.invite', 'judge_invitation', invitation.id,
        actor=current_user, after=f'competition {competition_id} user {user.id}',
    )
    db.session.commit()
    return no_store(success(_invitation_payload(invitation), status=201))


@api_bp.route('/admin/judge-invitations/<int:invitation_id>/revoke', methods=['POST'])
@json_endpoint
@api_permission_required('competitions.assign_judges')
def revoke_judge_invitation(invitation_id):
    invitation = JudgeInvitation.query.get(invitation_id)
    if invitation is None:
        raise ApiError('That invitation does not exist.', status=404, code='NOT_FOUND')
    invitation.status = 'revoked'
    invitation.revoked_at = db.func.now()
    CompetitionJudge.query.filter_by(
        competition_id=invitation.competition_id, user_id=invitation.user_id
    ).update({'is_active': False}, synchronize_session=False)
    record_audit(
        'judging.revoke', 'judge_invitation', invitation.id,
        actor=current_user, after='revoked',
    )
    db.session.commit()
    return no_store(success(_invitation_payload(invitation)))


@api_bp.route('/member/judging', methods=['GET'])
@json_endpoint
def member_judging():
    if not current_user.is_authenticated:
        raise ApiError('Authentication is required.', status=401, code='AUTH_REQUIRED')
    invitations = (
        JudgeInvitation.query.filter_by(user_id=current_user.id)
        .order_by(JudgeInvitation.created_at.desc()).all()
    )
    assignments = (
        CompetitionJudge.query.filter_by(user_id=current_user.id, is_active=True)
        .all()
    )
    return no_store(success({
        'invitations': [_invitation_payload(row) for row in invitations],
        'assignments': [
            {
                'competition': {'id': row.competition.id, 'title': row.competition.title},
                'is_chair': row.is_chair,
                'assigned_at': iso(row.assigned_at),
            }
            for row in assignments
        ],
        'position': active_appointment(current_user).position if active_appointment(current_user) else None,
    }))


@api_bp.route('/member/judging/invitations/<int:invitation_id>/<action>', methods=['POST'])
@json_endpoint
def respond_to_judge_invitation(invitation_id, action):
    if not current_user.is_authenticated:
        raise ApiError('Authentication is required.', status=401, code='AUTH_REQUIRED')
    if action not in ('accept', 'decline'):
        raise ApiError('Unknown action.', status=404, code='NOT_FOUND')
    invitation = JudgeInvitation.query.filter_by(
        id=invitation_id, user_id=current_user.id
    ).first()
    if invitation is None:
        raise ApiError('That invitation does not exist.', status=404, code='NOT_FOUND')
    if invitation.status != 'invited':
        raise ApiError('This invitation has already been answered.', status=409, code='ALREADY_ANSWERED')

    invitation.status = 'accepted' if action == 'accept' else 'declined'
    invitation.responded_at = db.func.now()
    if action == 'accept':
        judge = CompetitionJudge.query.filter_by(
            competition_id=invitation.competition_id, user_id=current_user.id
        ).first()
        if judge is None:
            db.session.add(CompetitionJudge(
                competition_id=invitation.competition_id,
                user_id=current_user.id,
                is_active=True,
            ))
        else:
            judge.is_active = True
    record_audit(
        'judging.accept' if action == 'accept' else 'judging.decline',
        'judge_invitation', invitation.id, actor=current_user,
    )
    db.session.commit()
    return no_store(success(_invitation_payload(invitation)))
