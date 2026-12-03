"""Member panel endpoints (contract §12.9.4, MD1–MD51).

Identity always resolves from ``current_user.member``; no endpoint accepts a
member id for "self", so one member can never read another member's profile,
payments, notifications or submissions.

Clock rule: window/schedule columns (quiz schedule, competition open/close,
``Event.event_date``, election windows) are naive application-local and are
compared with ``app_now_naive()``; audit columns (``created_at``, ``read_at``,
``cast_at``, record stamps) are naive UTC and are written with ``utc_now()``.
See ``app.time_utils``. No handler here calls ``datetime.now()`` or a bare
``datetime.utcnow()``.

Every handler reuses the queries and rules of the matching HTML view in
``app/routes/member.py`` instead of re-implementing them. Member-only fields
(e-mail, phone, member number, payments, points) never appear on a public
endpoint, and public fields never leak into another member's payload.

This module implements the full Phase 8 surface: the reads (MD1–MD3, MD6–MD12,
MD16–MD20, MD22–MD28, MD35–MD36, MD39–MD41, MD45–MD46, MD50) and the writes
(MD4, MD13–MD15, MD21, MD29–MD34, MD37–MD38, MD42–MD44, MD47–MD49), plus MD5
profile privacy (`PUT /member/profile/privacy`, migration `d20261127120000`).

Every write enforces ownership on the server, validates input, reuses the
business rules of the matching HTML view in ``app/routes/member.py`` and returns
a specific 409 code when a window has closed. Quiz scoring, election tallying,
points accrual and eligibility are computed here, never accepted from the body.
"""

import io
import json
import os
import re
import secrets
import time
from datetime import datetime, timedelta

from flask import current_app, request, send_file
from flask_login import current_user
from sqlalchemy import func
from werkzeug.utils import secure_filename
from PIL import Image, ImageOps, UnidentifiedImageError

from app import db
from app.api import api_bp
from app.api.auth import api_login_required
from app.api.errors import ApiError, json_endpoint
from app.api.me import _profile_completion
from app.api.ratelimit import rate_limit
from app.api.responses import no_store, success
from app.api.serializers import member_avatar, profile_avatar_url
from app.services.avatars import normalize_avatar_icon, normalize_avatar_theme, normalize_gender
from app.api.validation import (
    ValidationError,
    get_bool,
    get_optional_json,
    get_pagination,
    get_string,
    require_json,
)
from app.election_utils import (
    delete_election_passport,
    election_phase,
    member_meets_election_eligibility,
    passport_static_url,
    save_election_passport,
    tally_election_results,
)
from app.id_generator import delete_digital_id, generate_digital_id
from app.member_requirements import ALLOWED_COURSES, ALLOWED_YEARS, is_allowed_course, is_allowed_year
from app.models import (
    Competition,
    CompetitionCriteria,
    CompetitionEnrollment,
    CompetitionReward,
    CompetitionSponsorLink,
    CompetitionSubmission,
    CompetitionTeamEnrollment,
    CompetitionTeamEnrollmentMember,
    CompetitionTeamSubmission,
    Election,
    ElectionCandidate,
    ElectionPosition,
    ElectionVote,
    Event,
    Member,
    MemberNotification,
    MembershipPayment,
    Project,
    Quiz,
    QuizAttempt,
    QuizAttemptAnswer,
    QuizLeaderboard,
    QuizOption,
    QuizQuestion,
    QuizViolation,
    RSVP,
    RewardTransaction,
    SessionReport,
    SessionSchedule,
    SessionWeek,
    Team,
    TeamMember,
    Trophy,
    User,
)
from app.models import MEMBER_PRIVACY_SECTIONS
from app.quiz_constants import QUIZ_MAX_VIOLATIONS
from app.services import competitions as competition_rules
from app.services import quizzes as quiz_rules
from app.utils import get_notification_service
from app.services.members import (
    member_points_and_rank as _member_points_and_rank,
    membership_summary as _membership_payload,
    points_totals_subquery as _points_totals_subquery,
    tier_state as _tier_for,
)
from app.services.reconciliation import (
    PaymentError,
    claim_status,
    submit_claim,
)
from app.services.subscriptions import (
    PAYMENT_METHOD_IDS,
    current_semester,
    payment_config,
    premium_price,
)
from app.time_utils import app_now_naive, utc_now, utc_to_app_naive


# ---------------------------------------------------------------------------
# Shared helpers
# ---------------------------------------------------------------------------

def _iso(value):
    if value is None:
        return None
    if hasattr(value, 'isoformat'):
        return value.isoformat()
    return str(value)


def _media_url(value):
    if not value:
        return None
    value = str(value).strip()
    if not value:
        return None
    if value.startswith(('http://', 'https://', '/static/', '/')):
        return value
    return '/static/uploads/' + value.lstrip('/')


def _avatar_url(member):
    return profile_avatar_url(member.profile_image) if member and member.profile_image else None


def _public_slug(member):
    """Canonical public profile slug, or None when the member keeps it private."""
    if member is None or not member.is_profile_public():
        return None
    base = re.sub(r'[^a-z0-9]+', '-', (member.full_name or '').lower()).strip('-') or 'member'
    return f'{base}-{member.id}'


def _require_member():
    member = getattr(current_user, 'member', None)
    if member is None:
        raise ApiError(
            'A member profile is required for this resource.',
            status=404,
            code='PROFILE_REQUIRED',
        )
    return member


def _pagination_meta(paging, total):
    pages = (total + paging['per_page'] - 1) // paging['per_page'] if total else 0
    return {
        'page': paging['page'],
        'per_page': paging['per_page'],
        'total': total,
        'pages': pages,
    }


def _paginate_list(items, paging):
    start = paging['offset']
    return items[start:start + paging['per_page']]


def _not_found(what='resource'):
    raise ApiError(f'The requested {what} does not exist.', status=404, code='NOT_FOUND')


def _digital_id_payload(member):
    latest = member.get_latest_payment()
    issued_at = None
    if member.digital_id_path:
        path = os.path.join(current_app.config['UPLOAD_FOLDER'], 'digital_ids', member.digital_id_path)
        if os.path.exists(path):
            issued_at = datetime.utcfromtimestamp(os.path.getmtime(path))
    number = member.member_id_number
    return {
        'member_number': number,
        'display_name': member.full_name,
        'avatar': member_avatar(member),
        'course': member.course,
        'year': member.year,
        'status': 'active' if member.digital_id_path else 'pending',
        'issued_at': _iso(issued_at),
        'valid_until': _iso(latest.end_date) if latest else None,
        'verify_url': f'/verify-id/{number}' if number else None,
        'qr_payload': number,
        'image_urls': {
            'front': '/api/v1/member/digital-id/image?side=front' if member.digital_id_path else None,
            'back': '/api/v1/member/digital-id/image?side=back' if member.digital_id_path else None,
        },
    }


def _member_summary(member):
    """The only member fields another member may see (MD50 and rankings)."""
    return {
        'member_id': member.id,
        'display_name': member.full_name,
        'course': member.course,
        'year': member.year,
        'avatar_url': _avatar_url(member),
        'avatar': member_avatar(member),
    }


def _latest_published_week():
    return (
        SessionWeek.query.filter_by(status='published')
        .order_by(SessionWeek.week_start.desc())
        .first()
    )


def _event_visible_to(member, event):
    if event.target_audience == 'everyone':
        return True
    if event.target_audience == 'members':
        return True
    if event.target_audience == 'paid_members':
        return bool(member and member.has_valid_membership())
    return False


def _member_event_payload(event, rsvp):
    return {
        'id': event.id,
        'title': event.title,
        'description': event.description,
        'starts_at': _iso(event.event_date),
        'ends_at': _iso(event.effective_end()),
        'status': event.lifecycle_status(),
        'cancelled_reason': event.cancelled_reason if event.lifecycle_status() == 'cancelled' else None,
        'venue': event.location,
        'category': event.category,
        'cover_url': _media_url(event.image),
        'capacity': event.max_attendees,
        'registered_count': RSVP.query.filter_by(event_id=event.id, status='approved').count(),
        'check_in_points': event.check_in_points or 0,
        'rsvp': None
        if rsvp is None
        else {
            'status': rsvp.status,
            'submitted_at': _iso(rsvp.submitted_at),
            'checked_in': bool(rsvp.checked_in),
        },
    }


def _competition_eligibility(member, competition, user_id):
    """The shared rule set's messages: what stops this member from submitting."""
    return [
        message
        for _code, message in competition_rules.submit_blockers(
            competition, member, user_id
        )
    ]


def _submission_payload(submission):
    if submission is None:
        return None
    return {
        'id': submission.id,
        'type': submission.submission_type,
        'value': submission.submission_value,
        'status': submission.status,
        'submitted_at': _iso(submission.submitted_at),
        'final_score': submission.final_score,
        'rank': submission.rank,
        'points_awarded': submission.points_awarded or 0,
    }


# ---------------------------------------------------------------------------
# MD1 dashboard
# ---------------------------------------------------------------------------

@api_bp.route('/member/dashboard', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_dashboard():
    member = _require_member()
    points, rank = _member_points_and_rank(member)
    tier, next_tier = _tier_for(points)

    now = app_now_naive()
    active_quiz = None
    for quiz in Quiz.query.filter_by(status='published').order_by(Quiz.scheduled_start_at.asc()).all():
        starts = quiz.scheduled_start_at
        if starts and now < starts:
            continue
        if quiz.attempts.filter_by(member_id=member.id).first():
            continue
        active_quiz = {
            'id': quiz.id,
            'title': quiz.title,
            'topic': quiz.topic,
            'scheduled_start_at': _iso(quiz.scheduled_start_at),
            'duration_minutes': quiz.duration_minutes,
        }
        break

    upcoming = (
        Event.query.filter(
            Event.event_date >= app_now_naive(),
            Event.target_audience.in_(['members', 'paid_members']),
        )
        .order_by(Event.event_date.asc())
        .all()
    )
    next_event = next((e for e in upcoming if _event_visible_to(member, e)), None)

    week = _latest_published_week()

    rewards = (
        member.reward_transactions.order_by(RewardTransaction.created_at.desc()).limit(5).all()
    )

    membership = _member_primary_team(member.id)
    team = None
    if membership is not None and membership.team is not None:
        team = {
            'id': membership.team.id,
            'name': membership.team.name,
            'is_leader': bool(membership.is_leader),
            'members_count': membership.team.approved_members().count(),
        }

    data = {
        'greeting_name': (member.full_name or '').split(' ')[0] or 'there',
        'membership': _membership_payload(member),
        'points': points,
        'rank': rank,
        'tier': tier,
        'next_tier': next_tier,
        'profile_completion': _profile_completion(member),
        'active_quiz': active_quiz,
        'next_event': None
        if next_event is None
        else {
            'id': next_event.id,
            'title': next_event.title,
            'starts_at': _iso(next_event.event_date),
            'venue': next_event.location,
        },
        'current_week': None
        if week is None
        else {
            'id': week.id,
            'title': week.title,
            'week_start': _iso(week.week_start),
            'week_end': _iso(week.week_end),
        },
        'recent_rewards': [
            {
                'id': tx.id,
                'points': tx.points,
                'reason': tx.reason,
                'type': tx.transaction_type,
                'awarded_at': _iso(tx.created_at),
            }
            for tx in rewards
        ],
        'team': team,
        'unread': MemberNotification.query.filter_by(
            member_id=member.id, is_read=False
        ).count(),
    }
    return no_store(success(data))


def _member_primary_team(member_id):
    return TeamMember.query.filter_by(member_id=member_id, status='approved').first()


# ---------------------------------------------------------------------------
# MD2 / MD3 profile
# ---------------------------------------------------------------------------

def _self_profile(member):
    return {
        'id': member.id,
        'full_name': member.full_name,
        'title': member.title,
        'bio': member.bio,
        'email': current_user.email,
        'phone': member.phone,
        'course': member.course,
        'year': member.year,
        'status': member.status,
        'avatar_url': _avatar_url(member),
        'avatar': member_avatar(member),
        'gender': member.gender,
        'avatar_icon': member.avatar_icon,
        'avatar_theme': member.avatar_theme,
        'github': member.github,
        'linkedin': member.linkedin,
        'areas_of_interest': member.get_areas_list(),
        'projects': member.get_projects(),
        'member_number': member.member_id_number,
        'joined_at': _iso(member.created_at),
        'updated_at': _iso(member.updated_at),
        'membership': _membership_payload(member),
        'privacy': member.get_privacy(),
    }


@api_bp.route('/member/profile', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_profile():
    member = _require_member()
    return no_store(success(_self_profile(member)))


@api_bp.route('/member/profile', methods=['PATCH'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_profile_update():
    member = _require_member()
    payload = require_json()

    def _set(field, model_field, max_length=255, required=False):
        value = get_string(payload, field, required=required, max_length=max_length)
        if value is not None:
            setattr(member, model_field, value)

    _set('full_name', 'full_name', 100, required=True)
    _set('title', 'title', 100)
    _set('bio', 'bio', 2000)
    _set('phone', 'phone', 20, required=True)
    _set('github', 'github', 200)
    _set('linkedin', 'linkedin', 200)

    course = get_string(payload, 'course', required=True, max_length=100)
    if not is_allowed_course(course):
        raise ValidationError({'course': 'Choose a course from the available list.'})
    member.course = course

    year = get_string(payload, 'year', required=True, max_length=20)
    if not is_allowed_year(year):
        raise ValidationError({'year': 'Choose a year from the available list.'})
    member.year = year

    if 'status' in payload:
        status = get_string(payload, 'status', max_length=20)
        if status not in ('student', 'alumni'):
            raise ValidationError({'status': 'Choose student or alumni.'})
        member.status = status

    if 'areas_of_interest' in payload:
        areas = payload.get('areas_of_interest')
        if isinstance(areas, str):
            areas = [a.strip() for a in areas.split(',') if a.strip()]
        if not isinstance(areas, list) or not all(isinstance(a, str) for a in areas):
            raise ValidationError({'areas_of_interest': 'Expected a list of strings.'})
        member.areas_of_interest = ', '.join(areas)

    if 'projects' in payload:
        projects = payload.get('projects')
        if not isinstance(projects, list):
            raise ValidationError({'projects': 'Expected a list of projects.'})
        member.set_projects(projects)

    # Avatar identity. Each field is changed only when the request names it, so
    # editing unrelated profile details can never reset an icon or theme.
    if 'gender' in payload:
        try:
            member.gender = normalize_gender(payload.get('gender'))
        except ValueError as exc:
            raise ValidationError({'gender': str(exc)})
    if 'avatar_icon' in payload:
        try:
            member.avatar_icon = normalize_avatar_icon(payload.get('avatar_icon'))
        except ValueError as exc:
            raise ValidationError({'avatar_icon': str(exc)})
    if 'avatar_theme' in payload:
        try:
            member.avatar_theme = normalize_avatar_theme(payload.get('avatar_theme'))
        except ValueError as exc:
            raise ValidationError({'avatar_theme': str(exc)})

    db.session.commit()
    return no_store(success(_self_profile(member)))


@api_bp.route('/member/profile/privacy', methods=['PUT'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_profile_privacy():
    """Replace the profile visibility settings (MD5).

    Scope is the profile surface only: the public member endpoints, the member
    directory (MD50) and the member's own profile payload. Rankings and digital
    ID verification are deliberately unaffected.
    """
    member = _require_member()
    payload = require_json()
    state = member.get_privacy()

    if 'profile_visibility' in payload:
        visibility = payload.get('profile_visibility')
        if visibility not in ('public', 'private'):
            raise ValidationError(
                {'profile_visibility': "Expected 'public' or 'private'."}
            )
        state['profile_visibility'] = visibility

    if 'discoverable' in payload:
        state['discoverable'] = bool(get_bool(payload, 'discoverable', False))

    if 'sections' in payload:
        sections = payload.get('sections')
        if not isinstance(sections, dict):
            raise ValidationError(
                {'sections': 'Expected an object of section flags.'}
            )
        unknown = sorted(set(sections) - set(MEMBER_PRIVACY_SECTIONS))
        if unknown:
            raise ValidationError({'sections': f'Unknown section: {unknown[0]}.'})
        for name, value in sections.items():
            state['sections'][name] = bool(get_bool(sections, name, state['sections'][name]))

    member.profile_visibility = state['profile_visibility']
    member.discoverable = state['discoverable']
    member.privacy_sections = json.dumps(state['sections'])
    db.session.commit()
    return no_store(success(member.get_privacy()))


# ---------------------------------------------------------------------------
# MD6 / MD7 / MD8 digital ID
# ---------------------------------------------------------------------------

@api_bp.route('/member/digital-id', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_digital_id():
    member = _require_member()
    return no_store(success(_digital_id_payload(member)))


@api_bp.route('/member/digital-id/regenerate', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_digital_id_regenerate():
    member = _require_member()
    try:
        if member.digital_id_path:
            delete_digital_id(member)
        generate_digital_id(member)
        db.session.commit()
    except Exception:
        db.session.rollback()
        current_app.logger.exception('Digital ID regeneration failed')
        raise ApiError(
            'The digital ID could not be regenerated. Please try again later.',
            status=503,
            code='ID_GENERATION_FAILED',
        )
    return no_store(success(_digital_id_payload(member)))


@api_bp.route('/member/digital-id/image', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_digital_id_image():
    member = _require_member()
    side = (request.args.get('side') or 'front').lower()
    if side not in ('front', 'back'):
        raise ValidationError({'side': 'Choose front or back.'})
    if not member.digital_id_path:
        raise ApiError('No digital ID has been generated yet.', status=404, code='NOT_FOUND')
    filename = member.digital_id_path
    if side == 'back':
        filename = filename.replace('_front.png', '_back.png')
        if not filename.endswith('_back.png'):
            filename = filename.replace('.png', '_back.png')
    path = os.path.join(current_app.config['UPLOAD_FOLDER'], 'digital_ids', filename)
    if not os.path.exists(path):
        raise ApiError('That image is not available.', status=404, code='NOT_FOUND')
    response = send_file(path, mimetype='image/png', as_attachment=False)
    response.headers['Cache-Control'] = 'no-store'
    return response


# ---------------------------------------------------------------------------
# MD9 membership
# ---------------------------------------------------------------------------

@api_bp.route('/member/membership', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_membership():
    member = _require_member()
    latest = member.get_latest_payment()
    pending = member.get_pending_payment()
    payments = member.membership_payments.order_by(
        MembershipPayment.created_at.desc(), MembershipPayment.id.desc()
    ).all()
    data = _membership_payload(member)
    data['days_expired'] = member.get_days_since_expiration()
    data['latest_payment'] = None if latest is None else _payment_payload(latest)
    data['pending_payment'] = None if pending is None else _payment_payload(pending)
    data['payments'] = [_payment_payload(p) for p in payments]
    data['config'] = payment_config()
    return no_store(success(data))


def _payment_payload(payment):
    return {
        'id': payment.id,
        'amount': payment.amount,
        'method': payment.payment_method,
        'plan': payment.plan,
        'semester': payment.semester,
        'reference': payment.reference,
        'status': payment.status,
        'source': payment.source,
        'provider': payment.provider,
        'claim_type': payment.claim_type,
        'status_label': claim_status(payment),
        'matched_transaction': payment.received_transaction_id,
        'proof_uploaded': bool(payment.evidence_path or payment.proof_path),
        'period': {'start': _iso(payment.start_date), 'end': _iso(payment.end_date)},
        'recorded_at': _iso(payment.created_at),
        'verified_at': _iso(payment.verified_at),
        'rejection_reason': payment.rejection_reason,
        'active': payment.is_active(),
        'days_remaining': payment.days_remaining(),
    }


PROOF_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp', 'pdf'}
PROOF_MAX_BYTES = 5 * 1024 * 1024


PROOF_MAGIC = (
    (b'\x89PNG\r\n\x1a\n', 'png'),
    (b'\xff\xd8\xff', 'jpg'),
    (b'RIFF', 'webp'),
    (b'%PDF-', 'pdf'),
)


def _save_payment_evidence(member, file):
    """Store payment evidence in a private folder, never under ``static/``.

    The extension is derived from the file content as well as the name, and the
    stored name is generated, so a member cannot choose a path or a public URL.
    """
    filename = secure_filename(file.filename or '')
    extension = filename.rsplit('.', 1)[-1].lower() if '.' in filename else ''
    if extension not in PROOF_EXTENSIONS:
        raise ValidationError({'proof': 'Upload a PNG, JPG, WebP or PDF file.'})
    head = file.stream.read(16)
    file.stream.seek(0)
    if not any(head.startswith(magic) for magic, _ in PROOF_MAGIC):
        raise ValidationError({'proof': 'The file does not look like an image or PDF.'})
    file.stream.seek(0, os.SEEK_END)
    size = file.stream.tell()
    file.stream.seek(0)
    if size <= 0:
        raise ValidationError({'proof': 'The uploaded file is empty.'})
    if size > PROOF_MAX_BYTES:
        raise ValidationError({'proof': 'The file must be 5 MB or smaller.'})
    directory = current_app.config['PAYMENT_EVIDENCE_FOLDER']
    os.makedirs(directory, exist_ok=True)
    stored = f'member-{member.id}-{secrets.token_hex(12)}.{extension}'
    file.save(os.path.join(directory, stored))
    return stored


@api_bp.route('/member/membership/payments', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_submit_membership_payment():
    """Submit a Premium payment claim. It stays pending until an admin verifies it."""
    member = _require_member()
    if member.get_pending_payment() is not None:
        raise ApiError(
            'You already have a payment waiting for verification.',
            status=409,
            code='PAYMENT_PENDING',
        )

    payload = request.form.to_dict() if request.form else get_optional_json()
    method = get_string(payload, 'method', max_length=30)
    if method not in PAYMENT_METHOD_IDS:
        raise ValidationError({'method': 'Choose mobile money or manual payment.'})
    reference = get_string(payload, 'reference', max_length=80)
    if len(reference) < 4:
        raise ValidationError({'reference': 'Enter the transaction reference from your payment.'})
    if get_bool(payload, 'confirmed') is not True:
        raise ValidationError({'confirmed': 'Confirm that you have made the payment.'})

    config = payment_config()
    file = request.files.get('proof')
    if config['proof_required'] and file is None:
        raise ValidationError({'proof': 'Proof of payment is required.'})
    evidence_path = _save_payment_evidence(member, file) if file is not None else None

    provider = get_string(payload, 'provider', required=False, max_length=40)
    if method == 'mobile_money':
        if not provider:
            raise ValidationError({'provider': 'Choose the channel you paid through.'})
        provider = provider.lower()
    claim_type = get_string(payload, 'claim_type', required=False, max_length=20)
    if claim_type is None:
        if file is None:
            claim_type = 'transaction_id'
        else:
            claim_type = get_string(payload, 'evidence_kind', required=False, max_length=20) or 'screenshot'

    try:
        payment, matched = submit_claim(
            member, current_user, provider, reference, claim_type, evidence_path
        )
    except PaymentError as error:
        raise ApiError(error.message, status=error.status, code=error.code)

    data = _membership_payload(member)
    data['days_expired'] = member.get_days_since_expiration()
    data['latest_payment'] = None if member.get_latest_payment() is None else _payment_payload(member.get_latest_payment())
    data['pending_payment'] = None if payment.status == 'verified' else _payment_payload(payment)
    data['payments'] = [
        _payment_payload(row)
        for row in member.membership_payments.order_by(
            MembershipPayment.created_at.desc(), MembershipPayment.id.desc()
        ).all()
    ]
    data['config'] = config
    data['matched'] = matched
    return no_store(success(data, status=201))


# ---------------------------------------------------------------------------
# MD10 / MD11 rewards
# ---------------------------------------------------------------------------

@api_bp.route('/member/rewards', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_rewards():
    member = _require_member()
    points, rank = _member_points_and_rank(member)
    tier, next_tier = _tier_for(points)
    earned = {mt.trophy_id: mt for mt in member.member_trophies.all()}
    trophies = Trophy.query.filter_by(is_active=True).order_by(Trophy.points_required.asc()).all()
    return no_store(
        success(
            {
                'points': points,
                'rank': rank,
                'tier': tier,
                'next_trophy': next_tier,
                'trophies': [
                    {
                        'id': trophy.id,
                        'name': trophy.name,
                        'description': trophy.description,
                        'points_required': trophy.points_required,
                        'earned': trophy.id in earned,
                        'earned_at': _iso(earned[trophy.id].earned_at) if trophy.id in earned else None,
                    }
                    for trophy in trophies
                ],
            }
        )
    )


@api_bp.route('/member/rewards/history', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_rewards_history():
    member = _require_member()
    paging = get_pagination()
    query = member.reward_transactions.order_by(
        RewardTransaction.created_at.desc(), RewardTransaction.id.desc()
    )
    total = query.count()
    rows = query.offset(paging['offset']).limit(paging['per_page']).all()
    return no_store(
        success(
            [
                {
                    'id': tx.id,
                    'points': tx.points,
                    'reason': tx.reason,
                    'type': tx.transaction_type,
                    'awarded_at': _iso(tx.created_at),
                }
                for tx in rows
            ],
            meta=_pagination_meta(paging, total),
        )
    )


# ---------------------------------------------------------------------------
# MD12 projects (own)
# ---------------------------------------------------------------------------

def _project_payload(project):
    return {
        'id': project.id,
        'title': project.title,
        'description': project.description,
        'cover_url': _media_url(project.image),
        'technologies': project.get_technologies_list(),
        'links': {
            'github': project.github_link,
            'demo': project.demo_link,
        },
        'is_public': bool(project.is_public),
        'is_featured': bool(project.is_featured),
        'created_at': _iso(project.created_at),
    }


@api_bp.route('/member/projects', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_projects():
    member = _require_member()
    projects = Project.query.filter_by(member_id=member.id).order_by(Project.created_at.desc()).all()
    return no_store(success([_project_payload(p) for p in projects]))


# ---------------------------------------------------------------------------
# MD16 / MD17 / MD18 events
# ---------------------------------------------------------------------------

@api_bp.route('/member/events', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_events():
    member = _require_member()
    scope = (request.args.get('scope') or 'upcoming').lower()
    if scope not in ('upcoming', 'past', 'all'):
        raise ValidationError({'scope': 'Choose upcoming, past or all.'})
    now = app_now_naive()
    query = Event.query.filter(Event.target_audience.in_(['members', 'paid_members']))
    if not member.has_valid_membership():
        query = query.filter(Event.target_audience == 'members')
    if scope == 'upcoming':
        query = query.filter(Event.event_date >= now).order_by(Event.event_date.asc())
    elif scope == 'past':
        query = query.filter(Event.event_date < now).order_by(Event.event_date.desc())
    else:
        query = query.order_by(Event.event_date.desc())
    events = query.all()
    rsvps = {}
    if events:
        rsvps = {
            r.event_id: r
            for r in RSVP.query.filter(
                RSVP.member_id == member.id,
                RSVP.event_id.in_([e.id for e in events]),
            ).all()
        }
    return no_store(
        success([_member_event_payload(e, rsvps.get(e.id)) for e in events])
    )


@api_bp.route('/member/events/<int:event_id>/rsvp', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_event_rsvp(event_id):
    member = _require_member()
    event = Event.query.get(event_id)
    if event is None:
        _not_found('event')
    if event.target_audience not in ('members', 'paid_members'):
        raise ApiError(
            'This event is booked from the public events page.',
            status=409,
            code='RSVP_CLOSED',
        )
    if event.target_audience == 'paid_members' and not member.has_valid_membership():
        raise ApiError(
            'This event requires an active membership.',
            status=403,
            code='MEMBERSHIP_REQUIRED',
        )
    if event.event_date < app_now_naive():
        raise ApiError('This event has already taken place.', status=409, code='RSVP_CLOSED')
    existing = RSVP.query.filter_by(event_id=event.id, member_id=member.id).first()
    if existing is not None:
        raise ApiError('You already have an RSVP for this event.', status=409, code='ALREADY_REGISTERED')
    if event.max_attendees:
        approved = RSVP.query.filter_by(event_id=event.id, status='approved').count()
        if approved >= event.max_attendees:
            raise ApiError('This event is at capacity.', status=409, code='EVENT_FULL')

    payload = get_optional_json()
    rsvp = RSVP(
        event_id=event.id,
        member_id=member.id,
        full_name=member.full_name or current_user.email,
        email=current_user.email,
        phone=member.phone,
        course=member.course,
        year=member.year,
    )
    for field, max_length in (
        ('dietary_requirements', 500),
        ('emergency_contact', 100),
        ('emergency_phone', 20),
        ('additional_notes', 1000),
    ):
        value = get_string(payload, field, required=False, max_length=max_length)
        if value:
            setattr(rsvp, field, value)
    db.session.add(rsvp)
    db.session.commit()
    return no_store(
        success(
            {'rsvp': {'id': rsvp.id, 'status': rsvp.status, 'submitted_at': _iso(rsvp.submitted_at)}},
            status=201,
        )
    )


@api_bp.route('/member/events/<int:event_id>/rsvp', methods=['DELETE'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_event_rsvp_cancel(event_id):
    member = _require_member()
    rsvp = RSVP.query.filter_by(event_id=event_id, member_id=member.id).first()
    if rsvp is None:
        _not_found('RSVP')
    event = Event.query.get(event_id)
    if event is not None and event.event_date < app_now_naive():
        raise ApiError('This event has already taken place.', status=409, code='RSVP_CLOSED')
    if rsvp.checked_in:
        raise ApiError(
            'Attendance is already recorded for this event.',
            status=409,
            code='RSVP_CLOSED',
        )
    db.session.delete(rsvp)
    db.session.commit()
    return '', 204


# ---------------------------------------------------------------------------
# MD19 / MD20 sessions
# ---------------------------------------------------------------------------

def _session_payload(session):
    return {
        'id': session.id,
        'date': _iso(session.session_date),
        'start_time': _iso(session.start_time),
        'end_time': _iso(session.get_end_datetime().time()),
        'topic': session.topic,
        'category': session.category,
        'mode': session.mode,
        'meeting_link': session.meeting_link,
        'location': session.location,
        'status': session.status,
        'instructor': {
            'id': session.instructor_user_id,
            'display_name': (
                session.instructor.member.full_name
                if session.instructor and getattr(session.instructor, 'member', None)
                else (session.instructor.email.split('@')[0] if session.instructor else '')
            ),
        },
    }


@api_bp.route('/member/sessions/timetable', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_sessions_timetable():
    _require_member()
    week_id = request.args.get('week')
    week = None
    if week_id:
        try:
            week = SessionWeek.query.get(int(week_id))
        except (TypeError, ValueError):
            raise ValidationError({'week': 'Expected a week id.'})
        if week is None or week.status != 'published':
            _not_found('week')
    else:
        week = _latest_published_week()
    if week is None:
        return no_store(success({'week': None, 'days': []}))
    sessions = week.sessions.order_by(
        SessionSchedule.session_date.asc(), SessionSchedule.start_time.asc()
    ).all()
    days = {}
    for session in sessions:
        days.setdefault(session.session_date, []).append(_session_payload(session))
    return no_store(
        success(
            {
                'week': {
                    'id': week.id,
                    'title': week.title,
                    'week_start': _iso(week.week_start),
                    'week_end': _iso(week.week_end),
                },
                'days': [
                    {'date': _iso(day), 'sessions': items}
                    for day, items in sorted(days.items(), key=lambda item: item[0])
                ],
            }
        )
    )


@api_bp.route('/member/sessions/instructors', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_sessions_instructors():
    _require_member()
    week = _latest_published_week()
    if week is None:
        return no_store(success([]))
    instructors = {}
    for session in week.sessions.all():
        entry = instructors.setdefault(
            session.instructor_user_id,
            {
                'id': session.instructor_user_id,
                'display_name': (
                    session.instructor.member.full_name
                    if session.instructor and getattr(session.instructor, 'member', None)
                    else (session.instructor.email.split('@')[0] if session.instructor else '')
                ),
                'avatar_url': (
                    _avatar_url(session.instructor.member)
                    if session.instructor and getattr(session.instructor, 'member', None)
                    else None
                ),
                'avatar': (
                    member_avatar(session.instructor.member)
                    if session.instructor and getattr(session.instructor, 'member', None)
                    else None
                ),
                'sessions': [],
            },
        )
        entry['sessions'].append(
            {
                'id': session.id,
                'date': _iso(session.session_date),
                'start_time': _iso(session.start_time),
                'topic': session.topic,
            }
        )
    return no_store(success(list(instructors.values())))


# ---------------------------------------------------------------------------
# MD22 / MD23 rankings
# ---------------------------------------------------------------------------

@api_bp.route('/member/rankings', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_rankings():
    member = _require_member()
    totals = _points_totals_subquery()
    rows = (
        db.session.query(Member, totals.c.points)
        .join(totals, totals.c.member_id == Member.id)
        .order_by(totals.c.points.desc(), Member.full_name.asc())
        .limit(500)
        .all()
    )
    warmup_counts = dict(
        db.session.query(QuizAttempt.member_id, func.count(QuizAttempt.id))
        .filter(QuizAttempt.status.in_(['submitted', 'timed_out', 'auto_submitted']))
        .group_by(QuizAttempt.member_id)
        .all()
    )
    competition_counts = dict(
        db.session.query(CompetitionSubmission.member_id, func.count(CompetitionSubmission.id))
        .group_by(CompetitionSubmission.member_id)
        .all()
    )
    team_names = {
        tm.member_id: tm.team.name
        for tm in TeamMember.query.filter_by(status='approved').all()
        if tm.team is not None
    }

    leaderboard = []
    my_entry = None
    for index, (row_member, points) in enumerate(rows, start=1):
        entry = {
            'rank': index,
            'member_id': row_member.id,
            'name': row_member.full_name,
            'public_slug': _public_slug(row_member),
            'course': row_member.course,
            'year': row_member.year,
            'points': int(points or 0),
            'warmups': int(warmup_counts.get(row_member.id, 0) or 0),
            'competitions': int(competition_counts.get(row_member.id, 0) or 0),
            'team': team_names.get(row_member.id),
        }
        if row_member.id == member.id:
            my_entry = entry
        leaderboard.append(entry)

    paging = get_pagination(default_per_page=50)
    teams = []
    for index, team in enumerate(
        Team.query.filter(Team.is_suspended.is_(False))
        .order_by(Team.total_points.desc(), Team.rating.desc(), Team.name.asc())
        .all(),
        start=1,
    ):
        teams.append(
            {
                'rank': index,
                'id': team.id,
                'name': team.name,
                'points': int(team.total_points or 0),
                'rating': team.rating,
                'members_count': team.approved_members().count(),
                'participations': CompetitionTeamEnrollment.query.filter_by(team_id=team.id).count(),
            }
        )
    return no_store(
        success(
            {
                'leaderboard': _paginate_list(leaderboard, paging),
                'my_entry': my_entry,
                'teams': teams[:50],
            },
            meta=_pagination_meta(paging, len(leaderboard)),
        )
    )


@api_bp.route('/member/rankings/points-transactions', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_points_transactions():
    member = _require_member()
    paging = get_pagination(default_per_page=25)
    query = RewardTransaction.query.filter(
        RewardTransaction.member_id == member.id
    ).order_by(RewardTransaction.created_at.desc(), RewardTransaction.id.desc())
    total = query.count()
    rows = query.offset(paging['offset']).limit(paging['per_page']).all()
    return no_store(
        success(
            {
                'points': int(member.get_total_points() or 0),
                'transactions': [
                    {
                        'id': tx.id,
                        'points': tx.points,
                        'reason': tx.reason,
                        'type': tx.transaction_type,
                        'awarded_at': _iso(tx.created_at),
                    }
                    for tx in rows
                ],
            },
            meta=_pagination_meta(paging, total),
        )
    )


# ---------------------------------------------------------------------------
# MD24 / MD25 / MD26 notifications
# ---------------------------------------------------------------------------

def _notification_payload(notification, include_message=True):
    payload = {
        'id': notification.id,
        'title': notification.title,
        'is_read': bool(notification.is_read),
        'created_at': _iso(notification.created_at),
        'read_at': _iso(notification.read_at),
    }
    if include_message:
        payload['message'] = notification.message
    return payload


@api_bp.route('/member/notifications', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_notifications():
    member = _require_member()
    paging = get_pagination(default_per_page=12)
    query = MemberNotification.query.filter_by(member_id=member.id)
    if (request.args.get('unread') or '').lower() in ('1', 'true', 'yes'):
        query = query.filter_by(is_read=False)
    query = query.order_by(MemberNotification.created_at.desc(), MemberNotification.id.desc())
    total = query.count()
    rows = query.offset(paging['offset']).limit(paging['per_page']).all()
    unread = MemberNotification.query.filter_by(member_id=member.id, is_read=False).count()
    return no_store(
        success(
            [_notification_payload(n) for n in rows],
            meta={**_pagination_meta(paging, total), 'unread': unread},
        )
    )


def _own_notification(notification_id):
    member = _require_member()
    notification = MemberNotification.query.filter_by(
        id=notification_id, member_id=member.id
    ).first()
    if notification is None:
        _not_found('notification')
    return notification


@api_bp.route('/member/notifications/<int:notification_id>', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_notification_detail(notification_id):
    notification = _own_notification(notification_id)
    return no_store(success(_notification_payload(notification)))


@api_bp.route('/member/notifications/<int:notification_id>/read', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_notification_read(notification_id):
    notification = _own_notification(notification_id)
    if not notification.is_read:
        notification.is_read = True
        notification.read_at = utc_now()
        db.session.commit()
    return '', 204


@api_bp.route('/member/notifications/read-all', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_notifications_read_all():
    member = _require_member()
    now = utc_now()
    MemberNotification.query.filter_by(member_id=member.id, is_read=False).update(
        {'is_read': True, 'read_at': now}, synchronize_session=False
    )
    db.session.commit()
    return '', 204


# ---------------------------------------------------------------------------
# MD27 / MD28 quizzes (read only)
# ---------------------------------------------------------------------------

def _attempt_payload(attempt):
    if attempt is None:
        return None
    return {
        'id': attempt.id,
        'status': attempt.status,
        'score': attempt.score,
        'correct_count': attempt.correct_count,
        'total_count': attempt.total_count,
        'started_at': _iso(attempt.started_at),
        'expires_at': _iso(attempt.expires_at),
        'submitted_at': _iso(attempt.submitted_at),
    }


@api_bp.route('/member/quizzes', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_quizzes():
    member = _require_member()
    quizzes = (
        Quiz.query.filter_by(status='published')
        .order_by(Quiz.scheduled_start_at.asc(), Quiz.created_at.desc())
        .all()
    )
    attempts = {
        a.quiz_id: a
        for a in QuizAttempt.query.filter_by(member_id=member.id).all()
    }
    data = []
    for quiz in quizzes:
        attempt = attempts.get(quiz.id)
        # The same gate member_quiz_start applies: a published quiz is live only
        # between its scheduled start and the end of its duration.
        live = quiz_rules.is_live(quiz) and not quiz_rules.has_ended(quiz)
        data.append(
            {
                'id': quiz.id,
                'title': quiz.title,
                'description': quiz.description,
                'field_of_study': quiz.field_of_study,
                'topic': quiz.topic,
                'duration_minutes': quiz.duration_minutes,
                'total_questions': quiz.total_questions,
                'scheduled_start_at': _iso(quiz.scheduled_start_at),
                'published_at': _iso(quiz.published_at),
                'is_live': live,
                'attempt': _attempt_payload(attempt),
                'can_start': live
                and attempt is None
                and quiz.created_by_user_id != current_user.id,
            }
        )
    return no_store(success(data))


@api_bp.route('/member/quizzes/<int:quiz_id>', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_quiz_detail(quiz_id):
    member = _require_member()
    quiz = Quiz.query.get(quiz_id)
    if quiz is None or quiz.status != 'published':
        _not_found('quiz')
    attempt = QuizAttempt.query.filter_by(quiz_id=quiz.id, member_id=member.id).first()
    live = quiz_rules.is_live(quiz) and not quiz_rules.has_ended(quiz)
    questions = [
        {
            'id': q.id,
            'order': q.order_index,
            'type': q.question_type,
            'scenario': q.scenario,
            'question': q.question_text,
            'difficulty': q.difficulty,
            'options': [
                {'id': option.id, 'key': option.option_key, 'text': option.option_text}
                for option in q.options.order_by(QuizOption.id.asc()).all()
            ],
        }
        for q in quiz.questions.filter_by(is_active=True).order_by(QuizQuestion.order_index.asc()).all()
    ]
    resources = [
        {'id': r.id, 'title': r.title, 'uploaded_at': _iso(r.uploaded_at)}
        for r in quiz.resources.all()
    ]
    return no_store(
        success(
            {
                'id': quiz.id,
                'title': quiz.title,
                'description': quiz.description,
                'topic': quiz.topic,
                'field_of_study': quiz.field_of_study,
                'duration_minutes': quiz.duration_minutes,
                'total_questions': quiz.total_questions,
                'scheduled_start_at': _iso(quiz.scheduled_start_at),
                'published_at': _iso(quiz.published_at),
                'is_live': live,
                'attempt': _attempt_payload(attempt),
                'can_start': live and attempt is None and quiz.created_by_user_id != current_user.id,
                'questions': questions,
                'resources': resources,
            }
        )
    )


# ---------------------------------------------------------------------------
# MD35 / MD36 / MD39 competitions (read only)
# ---------------------------------------------------------------------------

@api_bp.route('/member/competitions', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_competitions():
    member = _require_member()
    frequency = (request.args.get('level') or request.args.get('frequency') or 'weekly').lower()
    if frequency not in ('weekly', 'monthly'):
        raise ValidationError({'level': 'Choose weekly or monthly.'})
    paging = get_pagination(default_per_page=10)
    competitions = (
        Competition.query.filter(~Competition.status.in_(['draft', 'cancelled']))
        .filter(Competition.frequency == frequency)
        .order_by(Competition.starts_at.desc())
        .all()
    )
    active = []
    past = []
    now = app_now_naive()
    for competition in competitions:
        enrollment = CompetitionEnrollment.query.filter_by(
            competition_id=competition.id, member_id=member.id
        ).first()
        submission = CompetitionSubmission.query.filter_by(
            competition_id=competition.id, member_id=member.id
        ).first()
        entry = {
            'id': competition.id,
            'title': competition.title,
            'category': competition.category,
            'frequency': competition.frequency,
            'level': competition.level,
            'status': competition.status,
            'starts_at': _iso(competition.starts_at),
            'ends_at': _iso(competition.ends_at),
            'submission_type': competition.submission_type,
            'requires_paid_membership': bool(competition.requires_paid_membership),
            'allowed_years': competition.get_allowed_years(),
            'enrolled': enrollment is not None and enrollment.status != 'disqualified',
            'submission': _submission_payload(submission),
            'reasons': _competition_eligibility(member, competition, current_user.id),
            'leaderboard_available': competition.status == 'finalized',
        }
        if competition.status == 'finalized' or competition.ends_at < now:
            past.append(entry)
        else:
            active.append(entry)
    past_meta = _pagination_meta(paging, len(past))
    return no_store(
        success(
            {
                'frequency': frequency,
                'active': active,
                'past': _paginate_list(past, paging),
            },
            meta=past_meta,
        )
    )


def _visible_competition_or_404(competition_id):
    competition = Competition.query.get(competition_id)
    if competition is None or competition.status in ('draft', 'cancelled'):
        _not_found('competition')
    return competition


@api_bp.route('/member/competitions/<int:competition_id>', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_competition_detail(competition_id):
    member = _require_member()
    competition = _visible_competition_or_404(competition_id)
    enrollment = CompetitionEnrollment.query.filter_by(
        competition_id=competition.id, member_id=member.id
    ).first()
    submission = CompetitionSubmission.query.filter_by(
        competition_id=competition.id, member_id=member.id
    ).first()
    team_membership = _member_primary_team(member.id)
    team_enrollment = None
    if team_membership is not None:
        team_enrollment = CompetitionTeamEnrollment.query.filter_by(
            competition_id=competition.id, team_id=team_membership.team_id
        ).first()
    eligibility_reasons = _competition_eligibility(member, competition, current_user.id)
    criteria = competition.criteria.filter_by(is_visible_to_members=True).order_by(
        CompetitionCriteria.id.asc()
    ).all()
    rewards = competition.rewards.order_by(CompetitionReward.id.asc()).all()
    sponsors = competition.sponsors.order_by(CompetitionSponsorLink.display_order.asc()).all()
    data = {
        'id': competition.id,
        'title': competition.title,
        'description': competition.description,
        'category': competition.category,
        'frequency': competition.frequency,
        'level': competition.level,
        'status': competition.status,
        'starts_at': _iso(competition.starts_at),
        'ends_at': _iso(competition.ends_at),
        'submission_type': competition.submission_type,
        'submission_max_mb': competition.submission_max_mb,
        'assessment': {
            'mode': competition.assessment_mode,
            'instructions': competition.assessment_instructions,
            'link': competition.assessment_link,
            'location': competition.assessment_location,
            'date': _iso(competition.assessment_date),
        },
        'requires_paid_membership': bool(competition.requires_paid_membership),
        'allowed_years': competition.get_allowed_years(),
        'criteria': [
            {
                'id': c.id,
                'name': c.name,
                'description': c.description,
                'max_points': c.max_points,
                'weight_percent': c.weight_percent,
            }
            for c in criteria
        ],
        'rewards': [
            {
                'id': reward.id,
                'rank_from': reward.rank_from,
                'rank_to': reward.rank_to,
                'percent': reward.percent,
                'points': reward.points,
                'title': reward.prize_title,
                'description': reward.prize_description,
            }
            for reward in rewards
        ],
        'sponsors': [
            {
                'name': link.sponsor.name if link.sponsor else '',
                'is_primary': bool(link.is_primary),
            }
            for link in sponsors
        ],
        'enrollment': None
        if enrollment is None
        else {'status': enrollment.status, 'enrolled_at': _iso(enrollment.enrolled_at)},
        'submission': _submission_payload(submission),
        'team': None
        if team_membership is None
        else {
            'id': team_membership.team_id,
            'name': team_membership.team.name if team_membership.team else '',
            'is_leader': bool(team_membership.is_leader),
            'enrolled': team_enrollment is not None,
        },
        'eligibility': {
            'allowed': not eligibility_reasons,
            'reasons': eligibility_reasons,
        },
        'leaderboard_available': competition.status == 'finalized',
    }
    return no_store(success(data))


@api_bp.route('/member/competitions/<int:competition_id>/leaderboard', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_competition_leaderboard(competition_id):
    _require_member()
    competition = _visible_competition_or_404(competition_id)
    if competition.status != 'finalized':
        raise ApiError(
            'The leaderboard is published after the competition is finalized.',
            status=409,
            code='LEADERBOARD_CLOSED',
        )
    rows = competition.submissions.filter(
        CompetitionSubmission.status != 'disqualified'
    ).order_by(CompetitionSubmission.final_score.desc()).all()
    individual = []
    for index, submission in enumerate(rows, start=1):
        individual.append(
            {
                'rank': index,
                'display_name': submission.member.full_name if submission.member else 'Member',
                'public_slug': _public_slug(submission.member),
                'avatar_url': _avatar_url(submission.member),
                'avatar': member_avatar(submission.member),
                'course': submission.member.course if submission.member else None,
                'year': submission.member.year if submission.member else None,
                'final_score': submission.final_score,
                'is_winner': bool(submission.is_winner),
                'submitted_at': _iso(submission.submitted_at),
            }
        )
    team_rows = []
    for index, submission in enumerate(
        CompetitionTeamSubmission.query.filter_by(competition_id=competition.id)
        .filter(CompetitionTeamSubmission.status != 'disqualified')
        .order_by(CompetitionTeamSubmission.final_score.desc())
        .all(),
        start=1,
    ):
        team_rows.append(
            {
                'rank': index,
                'display_name': submission.team.name if submission.team else 'Team',
                'final_score': submission.final_score,
                'members_count': submission.enrollment.members.count() if submission.enrollment else 0,
            }
        )
    return no_store(success({'individuals': individual, 'teams': team_rows}))


# ---------------------------------------------------------------------------
# MD40 / MD41 / MD45 elections (read only)
# ---------------------------------------------------------------------------

def _election_summary(election, member, my_candidacies, voted_positions):
    phase = election_phase(election)
    eligible, reason = member_meets_election_eligibility(member, election)
    can_apply = election.is_application_open() and eligible
    can_vote = election.is_voting_open() and eligible
    return {
        'id': election.id,
        'title': election.title,
        'term': election.term_label,
        'status': election.status,
        'phase': phase,
        'applications': {
            'open': _iso(election.application_starts_at),
            'close': _iso(election.application_ends_at),
        },
        'voting': {
            'open': _iso(election.voting_starts_at),
            'close': _iso(election.voting_ends_at),
        },
        'positions_count': election.positions.count(),
        'can_apply': can_apply,
        'can_vote': can_vote,
        'has_voted': bool(voted_positions),
        'eligibility_reason': None if eligible else reason,
        'my_candidacies': [
            {
                'id': candidate.id,
                'position_id': candidate.election_position_id,
                'status': candidate.status,
            }
            for candidate in my_candidacies
        ],
    }


@api_bp.route('/member/elections', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_elections():
    member = _require_member()
    elections = (
        Election.query.filter(~Election.status.in_(['draft', 'cancelled']))
        .order_by(Election.created_at.desc())
        .all()
    )
    candidacies = {}
    for candidate in ElectionCandidate.query.filter_by(member_id=member.id).all():
        candidacies.setdefault(candidate.election_id, []).append(candidate)
    votes = ElectionVote.query.filter_by(voter_member_id=member.id).all()
    voted_by_election = {}
    for vote in votes:
        voted_by_election.setdefault(vote.election_id, set()).add(vote.election_position_id)
    active, upcoming, past = [], [], []
    for election in elections:
        item = _election_summary(
            election,
            member,
            candidacies.get(election.id, []),
            voted_by_election.get(election.id, set()),
        )
        if election.status == 'finalized' or item['phase'] == 'finalized':
            past.append(item)
        elif item['phase'] == 'upcoming':
            upcoming.append(item)
        else:
            active.append(item)
    return no_store(success({'active': active, 'upcoming': upcoming, 'past': past}))


def _election_or_404(election_id):
    election = Election.query.get(election_id)
    if election is None or election.status in ('draft', 'cancelled'):
        _not_found('election')
    return election


def _election_for_action(election_id):
    """An election that may still accept applications or votes."""
    election = _election_or_404(election_id)
    if election.status in ('draft', 'cancelled', 'finalized'):
        _not_found('election')
    return election


def _candidate_payload(candidate):
    return {
        'id': candidate.id,
        'display_name': candidate.member.full_name if candidate.member else '',
        'course': candidate.member.course if candidate.member else None,
        'year': candidate.member.year if candidate.member else None,
        'manifesto': candidate.manifesto,
        'photo_url': passport_static_url(candidate.passport_image),
        'vote_count': candidate.vote_count,
        'status': candidate.status,
    }


@api_bp.route('/member/elections/<int:election_id>', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_election_detail(election_id):
    member = _require_member()
    election = _election_or_404(election_id)
    eligible, reason = member_meets_election_eligibility(member, election)
    positions = election.positions.order_by(ElectionPosition.display_order.asc()).all()
    my_candidates = {
        c.election_position_id: c
        for c in ElectionCandidate.query.filter_by(
            election_id=election.id, member_id=member.id
        ).all()
    }
    voted = {
        v.election_position_id
        for v in ElectionVote.query.filter_by(
            election_id=election.id, voter_member_id=member.id
        ).all()
    }
    phase = election_phase(election)
    ballot_open = election.is_voting_open() and eligible
    data = _election_summary(
        election, member, list(my_candidates.values()), voted
    )
    data.update(
        {
            'description': election.description,
            'requires_paid_membership': bool(election.requires_paid_membership),
            'positions': [
                {
                    'id': position.id,
                    'title': position.title,
                    'subtitle': position.subtitle,
                    'seats': position.seats_available,
                    'description': position.description,
                    'responsibilities': position.role_list(),
                    'my_candidacy': None
                    if position.id not in my_candidates
                    else {
                        'id': my_candidates[position.id].id,
                        'status': my_candidates[position.id].status,
                        'manifesto': my_candidates[position.id].manifesto,
                    },
                    'voted': position.id in voted,
                    'candidates': [
                        _candidate_payload(candidate)
                        for candidate in position.candidates.filter_by(status='approved')
                        .order_by(ElectionCandidate.submitted_at.asc())
                        .all()
                    ]
                    if ballot_open or election.candidates_visible()
                    else [],
                }
                for position in positions
            ],
            'phase': phase,
        }
    )
    return no_store(success(data))


@api_bp.route('/member/elections/<int:election_id>/results', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_election_results(election_id):
    _require_member()
    election = _election_or_404(election_id)
    if election.status != 'finalized' and not election.show_live_results:
        raise ApiError(
            'Results are not published for this election.',
            status=409,
            code='RESULTS_NOT_PUBLISHED',
        )
    positions = election.positions.order_by(ElectionPosition.display_order.asc()).all()
    return no_store(
        success(
            {
                'election': {'id': election.id, 'title': election.title, 'status': election.status},
                'positions': [
                    {
                        'id': position.id,
                        'title': position.title,
                        'candidates': [
                            {
                                'id': candidate.id,
                                'display_name': candidate.member.full_name if candidate.member else '',
                                'vote_count': candidate.vote_count,
                                'status': candidate.status,
                                'is_winner': bool(getattr(candidate, 'is_winner', False)),
                            }
                            for candidate in position.candidates.filter(
                                ElectionCandidate.status.in_(['approved', 'disqualified'])
                            )
                            .order_by(ElectionCandidate.vote_count.desc())
                            .all()
                        ],
                    }
                    for position in positions
                ],
            }
        )
    )


# ---------------------------------------------------------------------------
# MD46 teams (read only)
# ---------------------------------------------------------------------------

def _team_summary(team):
    leader_membership = team.leader_membership()
    return {
        'id': team.id,
        'name': team.name,
        'description': team.description,
        'rating': team.rating,
        'points': int(team.total_points or 0),
        'is_open': bool(team.is_open),
        'is_suspended': bool(team.is_suspended),
        'members_count': team.approved_members().count(),
        'leader': leader_membership.member.full_name if leader_membership and leader_membership.member else None,
        'created_at': _iso(team.created_at),
    }


@api_bp.route('/member/teams', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_teams():
    member = _require_member()
    membership = _member_primary_team(member.id)
    pending = TeamMember.query.filter_by(member_id=member.id, status='pending').all()
    led_team_ids = [
        tm.team_id
        for tm in TeamMember.query.filter_by(
            member_id=member.id, status='approved', is_leader=True
        ).all()
    ]
    leader_requests = (
        TeamMember.query.filter(
            TeamMember.team_id.in_(led_team_ids), TeamMember.status == 'pending'
        ).order_by(TeamMember.requested_at.asc()).all()
        if led_team_ids
        else []
    )
    open_teams = (
        Team.query.filter(Team.is_open.is_(True), Team.is_suspended.is_(False))
        .order_by(Team.rating.desc(), Team.name.asc())
        .all()
    )
    return no_store(
        success(
            {
                'my_team': _team_summary(membership.team)
                if membership is not None and membership.team is not None
                else None,
                'my_membership': None
                if membership is None
                else {'is_leader': bool(membership.is_leader), 'joined_at': _iso(membership.joined_at)},
                'my_requests': [
                    {
                        'id': request_row.id,
                        'team': _team_summary(request_row.team),
                        'requested_at': _iso(request_row.requested_at),
                    }
                    for request_row in pending
                    if request_row.team is not None
                ],
                'leader_requests': [
                    {
                        'id': request_row.id,
                        'team_id': request_row.team_id,
                        'member_id': request_row.member_id,
                        'display_name': request_row.member.full_name if request_row.member else '',
                        'avatar': member_avatar(request_row.member),
                        'course': request_row.member.course if request_row.member else None,
                        'year': request_row.member.year if request_row.member else None,
                        'requested_at': _iso(request_row.requested_at),
                    }
                    for request_row in leader_requests
                ],
                'open_teams': [_team_summary(team) for team in open_teams[:50]],
            }
        )
    )


@api_bp.route('/member/teams/<int:team_id>', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_team_detail(team_id):
    member = _require_member()
    team = Team.query.get(team_id)
    if team is None:
        _not_found('team')
    memberships = team.members.filter_by(status='approved').join(
        Member, TeamMember.member_id == Member.id
    ).order_by(TeamMember.is_leader.desc(), Member.full_name.asc()).all()
    my_membership = TeamMember.query.filter_by(
        team_id=team.id, member_id=member.id, status='approved'
    ).first()
    return no_store(
        success(
            {
                **_team_summary(team),
                'is_member': my_membership is not None,
                'is_leader': bool(my_membership and my_membership.is_leader),
                'members': [
                    {
                        'member_id': membership.member_id,
                        'display_name': membership.member.full_name if membership.member else '',
                        'public_slug': _public_slug(membership.member),
                        'course': membership.member.course if membership.member else None,
                        'year': membership.member.year if membership.member else None,
                        'avatar_url': _avatar_url(membership.member),
                        'avatar': member_avatar(membership.member),
                        'is_leader': bool(membership.is_leader),
                    }
                    for membership in memberships
                ],
                'competitions': [
                    {'competition_id': enrollment.competition_id, 'status': enrollment.status}
                    for enrollment in CompetitionTeamEnrollment.query.filter_by(team_id=team.id).all()
                ],
            }
        )
    )


# ---------------------------------------------------------------------------
# MD50 search
# ---------------------------------------------------------------------------

@api_bp.route('/member/search', methods=['GET'])
@json_endpoint
@rate_limit('member_search')
@api_login_required
def member_search():
    _require_member()
    term = (request.args.get('q') or '').strip()
    if len(term) < 2:
        raise ValidationError({'q': 'Enter at least 2 characters.'})
    limit = request.args.get('limit', '10')
    try:
        limit_value = max(1, min(int(limit), 25))
    except (TypeError, ValueError):
        raise ValidationError({'limit': 'Expected an integer.'})
    rows = (
        Member.query.join(User, User.id == Member.user_id)
        .filter(User.is_approved.is_(True))
        # MD50 shows only members who chose to be discoverable; private
        # profiles are reachable through nothing.
        .filter(
            Member.profile_visibility == 'public',
            Member.discoverable.is_(True),
        )
        .filter(
            db.or_(
                Member.full_name.ilike(f'%{term}%'),
                Member.course.ilike(f'%{term}%'),
            )
        )
        .order_by(Member.full_name.asc())
        .limit(limit_value)
        .all()
    )
    return no_store(success([_member_summary(row) for row in rows]))


# ---------------------------------------------------------------------------
# MD4 avatar
# ---------------------------------------------------------------------------

AVATAR_FORMATS = {
    'JPEG': ('.jpg', 'JPEG'),
    'PNG': ('.png', 'PNG'),
    'WEBP': ('.webp', 'WEBP'),
}
AVATAR_MAX_BYTES = 2 * 1024 * 1024
AVATAR_MIN_DIMENSION = 64
AVATAR_MAX_DIMENSION = 6000


def _avatar_directory():
    return os.path.join(current_app.config['UPLOAD_FOLDER'], 'profiles')


def _stored_avatar_path(filename):
    """Resolve a stored avatar to a path inside the profiles directory only."""
    if not filename:
        return None
    name = os.path.basename(str(filename).replace(chr(92), '/'))
    if name != str(filename) or name in ('.', '..'):
        # Legacy rows may hold a URL or a nested path; never follow those.
        return None
    return os.path.join(_avatar_directory(), name)


def _remove_avatar_file(filename):
    path = _stored_avatar_path(filename)
    if path and os.path.isfile(path):
        try:
            os.remove(path)
        except OSError:
            current_app.logger.warning('Could not remove a profile photo', exc_info=True)


def _store_avatar(member, file):
    """Validate the uploaded bytes and write one normalised image.

    The declared filename and extension are never trusted: Pillow decodes the
    file, confirms the real format, enforces dimensions and re-encodes it, which
    also drops EXIF metadata and embedded payloads.
    """
    filename = secure_filename(file.filename or '')
    extension = os.path.splitext(filename)[1].lower()
    if extension not in ('.png', '.jpg', '.jpeg', '.webp'):
        raise ValidationError({'avatar': 'Upload a PNG, JPG or WebP image.'})

    blob = file.read(AVATAR_MAX_BYTES + 1)
    if not blob:
        raise ValidationError({'avatar': 'The uploaded file is empty.'})
    if len(blob) > AVATAR_MAX_BYTES:
        raise ApiError(
            'The image is larger than the 2 MB limit.',
            status=413,
            code='PAYLOAD_TOO_LARGE',
        )

    try:
        with Image.open(io.BytesIO(blob)) as probe:
            probe.verify()
        with Image.open(io.BytesIO(blob)) as image:
            image.load()
            actual = (image.format or '').upper()
            if actual not in AVATAR_FORMATS:
                raise ValidationError({'avatar': 'Upload a PNG, JPG or WebP image.'})
            width, height = image.size
            if width < AVATAR_MIN_DIMENSION or height < AVATAR_MIN_DIMENSION:
                raise ValidationError(
                    {'avatar': f'Use an image at least {AVATAR_MIN_DIMENSION} by {AVATAR_MIN_DIMENSION} pixels.'}
                )
            if width > AVATAR_MAX_DIMENSION or height > AVATAR_MAX_DIMENSION:
                raise ValidationError(
                    {'avatar': f'Use an image no larger than {AVATAR_MAX_DIMENSION} pixels on either side.'}
                )
            image = ImageOps.exif_transpose(image)
            target_extension, save_format = AVATAR_FORMATS[actual]
            if save_format == 'JPEG':
                if image.mode not in ('RGB', 'L'):
                    image = image.convert('RGB')
            elif image.mode not in ('RGB', 'RGBA', 'L'):
                image = image.convert('RGBA')

            os.makedirs(_avatar_directory(), exist_ok=True)
            stored = f'{member.user_id}_{secrets.token_hex(8)}{target_extension}'
            destination = os.path.join(_avatar_directory(), stored)
            options = {'quality': 88, 'optimize': True} if save_format in ('JPEG', 'WEBP') else {'optimize': True}
            image.save(destination, format=save_format, **options)
            return stored
    except ValidationError:
        raise
    except (UnidentifiedImageError, SyntaxError, ValueError):
        raise ValidationError({'avatar': 'That file is not a readable image.'})
    except Image.DecompressionBombError:
        raise ValidationError({'avatar': 'That image is too large to process.'})
    except OSError:
        raise ValidationError({'avatar': 'That image could not be read. Try another file.'})


@api_bp.route('/member/profile/avatar', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_avatar_upload():
    member = _require_member()
    file = request.files.get('avatar') or request.files.get('profile_image')
    if file is None or not (file.filename or '').strip():
        raise ValidationError({'avatar': 'An image file is required.'})

    stored = _store_avatar(member, file)
    previous = member.profile_image
    member.profile_image = stored
    db.session.commit()
    if previous and previous != stored:
        _remove_avatar_file(previous)

    # Keep the printed ID card in step with the new photo; never fail the upload.
    try:
        if member.digital_id_path:
            delete_digital_id(member)
        generate_digital_id(member)
        db.session.commit()
    except Exception:  # pragma: no cover - depends on local image tooling
        db.session.rollback()
        current_app.logger.exception('Digital ID regeneration after avatar upload failed')

    return no_store(success({'avatar_url': _avatar_url(member)}, status=201))


@api_bp.route('/member/profile/avatar', methods=['DELETE'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_avatar_delete():
    """Remove the signed-in member's profile photo.

    Resolves the member from the session only, so there is no member id to
    tamper with. The stored file is removed only when it lives directly inside
    the profiles directory.
    """
    member = _require_member()
    previous = member.profile_image
    if previous:
        member.profile_image = None
        db.session.commit()
        _remove_avatar_file(previous)
    return no_store(success({'avatar_url': None}))


# ---------------------------------------------------------------------------
# MD13-MD15 projects
# ---------------------------------------------------------------------------

PROJECT_LINK_FIELDS = ('github_link', 'demo_link')


def _project_or_404(project_id, member):
    project = Project.query.filter_by(id=project_id, member_id=member.id).first()
    if project is None:
        _not_found('project')
    return project


def _technologies_text(payload):
    value = payload.get('technologies')
    if value is None:
        return None
    if isinstance(value, str):
        items = [part.strip() for part in value.split(',')]
    elif isinstance(value, list):
        if not all(isinstance(item, str) for item in value):
            raise ValidationError({'technologies': 'Expected a list of strings.'})
        items = [item.strip() for item in value]
    else:
        raise ValidationError({'technologies': 'Expected a list of strings.'})
    joined = ', '.join(item for item in items if item)
    if len(joined) > 200:
        raise ValidationError({'technologies': 'Must be at most 200 characters.'})
    return joined or None


@api_bp.route('/member/projects', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_project_create():
    member = _require_member()
    payload = require_json()
    title = get_string(payload, 'title', max_length=200)
    description = get_string(payload, 'description', required=False, max_length=5000)
    links = {
        field: get_string(payload, field, required=False, max_length=200)
        for field in PROJECT_LINK_FIELDS
    }
    technologies = _technologies_text(payload)
    is_public = get_bool(payload, 'is_public', True)

    project = Project(
        title=title,
        description=description,
        github_link=links['github_link'],
        demo_link=links['demo_link'],
        technologies=technologies,
        member_id=member.id,
        is_public=is_public,
        is_admin_project=False,
    )
    db.session.add(project)
    db.session.commit()
    return no_store(success(_project_payload(project), status=201))


@api_bp.route('/member/projects/<int:project_id>', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_project_detail(project_id):
    member = _require_member()
    return no_store(success(_project_payload(_project_or_404(project_id, member))))


@api_bp.route('/member/projects/<int:project_id>', methods=['PATCH'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_project_update(project_id):
    member = _require_member()
    project = _project_or_404(project_id, member)
    payload = require_json()

    if 'title' in payload:
        project.title = get_string(payload, 'title', max_length=200)
    if 'description' in payload:
        project.description = get_string(payload, 'description', required=False, max_length=5000)
    for field in PROJECT_LINK_FIELDS:
        if field in payload:
            setattr(project, field, get_string(payload, field, required=False, max_length=200))
    if 'technologies' in payload:
        project.technologies = _technologies_text(payload)
    if 'is_public' in payload:
        project.is_public = get_bool(payload, 'is_public', True)

    db.session.commit()
    return no_store(success(_project_payload(project)))


@api_bp.route('/member/projects/<int:project_id>', methods=['DELETE'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_project_delete(project_id):
    member = _require_member()
    project = _project_or_404(project_id, member)
    db.session.delete(project)
    db.session.commit()
    return no_store(success(None, status=204))


@api_bp.route('/member/projects/<int:project_id>/submit', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_project_submit(project_id):
    """Publish decision for a member project.

    The original application has no moderation queue for member projects: the
    member's own edit form sets ``is_public`` directly. This endpoint therefore
    applies that same publish rule and reports ``review_required: false`` rather
    than implying a queue that does not exist.
    """
    member = _require_member()
    project = _project_or_404(project_id, member)
    project.is_public = True
    db.session.commit()
    return no_store(
        success(
            {
                **_project_payload(project),
                'status': 'published',
                'review_required': False,
            },
            status=202,
        )
    )


# ---------------------------------------------------------------------------
# MD21 session report
# ---------------------------------------------------------------------------

@api_bp.route('/member/sessions/<int:session_id>/report', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_session_report(session_id):
    # Instructors can be administrators without a member profile, so this route
    # authorises on the assigned instructor account itself.
    session = SessionSchedule.query.get(session_id)
    if session is None:
        _not_found('session')
    if session.instructor_user_id != current_user.id:
        raise ApiError(
            'Only the assigned instructor can report on this session.',
            status=403,
            code='NOT_INSTRUCTOR',
        )

    payload = require_json()
    winner_username = get_string(payload, 'winner_username', max_length=120)
    participant_count = payload.get('participant_count', 0)
    try:
        participant_count = int(participant_count or 0)
    except (TypeError, ValueError):
        raise ValidationError({'participant_count': 'Expected an integer.'})
    if participant_count < 0:
        raise ValidationError({'participant_count': 'Must be 0 or greater.'})
    notes = get_string(payload, 'notes', required=False, max_length=2000)

    report = SessionReport.query.filter_by(
        session_id=session.id, instructor_user_id=current_user.id
    ).first()
    if report is not None and report.status == 'approved':
        raise ApiError(
            'This report is already approved; ask an administrator for changes.',
            status=409,
            code='REPORT_APPROVED',
        )
    created = report is None
    if created:
        report = SessionReport(
            session_id=session.id, instructor_user_id=current_user.id
        )
        db.session.add(report)
    report.winner_username = winner_username
    report.participant_count = participant_count
    report.notes = notes
    report.status = 'pending'
    report.submitted_at = utc_now()
    db.session.commit()

    return no_store(
        success(
            {
                'id': report.id,
                'session_id': report.session_id,
                'status': report.status,
                'participant_count': report.participant_count,
                'submitted_at': _iso(report.submitted_at),
            },
            status=201 if created else 200,
        )
    )


# ---------------------------------------------------------------------------
# MD29-MD34 quiz attempts
# ---------------------------------------------------------------------------

def _quiz_or_404(quiz_id):
    quiz = Quiz.query.get(quiz_id)
    if quiz is None or quiz.status != 'published':
        _not_found('quiz')
    return quiz


def _attempt_or_404(attempt_id, member):
    attempt = QuizAttempt.query.filter_by(id=attempt_id, member_id=member.id).first()
    if attempt is None:
        _not_found('attempt')
    return attempt


def _quiz_attempt_payload(attempt):
    return {
        'attempt_id': attempt.id,
        'quiz_id': attempt.quiz_id,
        'status': attempt.status,
        'started_at': _iso(attempt.started_at),
        'expires_at': _iso(attempt.expires_at),
        'submitted_at': _iso(attempt.submitted_at),
        'score': attempt.score,
        'correct_count': attempt.correct_count,
        'total_count': attempt.total_count,
        'violation_count': attempt.violation_count,
        'confidence_adjusted_score': attempt.confidence_adjusted_score,
    }


def _require_open_attempt(attempt):
    if attempt.status != 'in_progress':
        raise ApiError(
            'This attempt has already been submitted.',
            status=409,
            code='ATTEMPT_SUBMITTED',
        )
    if quiz_rules.attempt_expired(attempt) or quiz_rules.has_ended(attempt.quiz):
        attempt.status = 'timed_out'
        attempt.submitted_at = app_now_naive()
        quiz_rules.calculate_attempt_scores(attempt)
        quiz_rules.finalize_results_if_due(attempt.quiz)
        db.session.commit()
        raise ApiError(
            'This attempt expired before the request was received.',
            status=409,
            code='ATTEMPT_EXPIRED',
        )


def _apply_quiz_answers(attempt, rows):
    """Upsert answers, scoring each one on the server from the stored option."""
    if not isinstance(rows, list):
        raise ValidationError({'answers': 'Expected a list of answers.'})
    saved = 0
    for index, row in enumerate(rows):
        if not isinstance(row, dict):
            raise ValidationError({f'answers.{index}': 'Expected an object.'})
        question = QuizQuestion.query.get(row.get('question_id'))
        if question is None or question.quiz_id != attempt.quiz_id or not question.is_active:
            raise ValidationError(
                {f'answers.{index}.question_id': 'Unknown question for this quiz.'}
            )
        option = QuizOption.query.get(row.get('choice_id') or row.get('option_id'))
        if option is None or option.question_id != question.id:
            raise ValidationError(
                {f'answers.{index}.choice_id': 'Unknown option for this question.'}
            )
        answer = QuizAttemptAnswer.query.filter_by(
            attempt_id=attempt.id, question_id=question.id
        ).first()
        if answer is None:
            answer = QuizAttemptAnswer(attempt_id=attempt.id, question_id=question.id)
            db.session.add(answer)
        answer.selected_option_id = option.id
        answer.is_correct = bool(option.is_correct)
        answer.submitted_at = utc_now()
        saved += 1
    return saved


@api_bp.route('/member/quizzes/<int:quiz_id>/attempts', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_quiz_start(quiz_id):
    quiz = _quiz_or_404(quiz_id)
    if current_user.id == quiz.created_by_user_id:
        raise ApiError(
            'Quiz creators cannot attempt their own quiz.',
            status=403,
            code='QUIZ_OWNER',
        )
    member = _require_member()
    if not quiz_rules.is_live(quiz) or quiz_rules.has_ended(quiz):
        raise ApiError(
            'This quiz is not open for attempts.',
            status=409,
            code='QUIZ_CLOSED',
        )
    existing = QuizAttempt.query.filter_by(quiz_id=quiz.id, member_id=member.id).first()
    if existing is not None:
        raise ApiError(
            'You have already attempted this quiz.',
            status=409,
            code='ALREADY_ATTEMPTED',
        )

    now = app_now_naive()
    expires_at = now + timedelta(minutes=quiz.duration_minutes or 0)
    quiz_end = quiz_rules.end_at(quiz)
    if quiz_end and quiz_end < expires_at:
        expires_at = quiz_end
    if expires_at <= now:
        raise ApiError(
            'This quiz has already closed.',
            status=409,
            code='QUIZ_CLOSED',
        )
    attempt = QuizAttempt(
        quiz_id=quiz.id,
        member_id=member.id,
        status='in_progress',
        started_at=now,
        expires_at=expires_at,
        random_seed=str(member.id * 100000 + quiz.id),
    )
    db.session.add(attempt)
    db.session.commit()
    return no_store(
        success(
            {
                'attempt_id': attempt.id,
                'quiz_id': quiz.id,
                'status': attempt.status,
                'expires_at': _iso(attempt.expires_at),
            },
            status=201,
        )
    )


@api_bp.route('/member/attempts/<int:attempt_id>/answers', methods=['PATCH'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_attempt_answers(attempt_id):
    member = _require_member()
    attempt = _attempt_or_404(attempt_id, member)
    _require_open_attempt(attempt)
    payload = require_json()
    saved = _apply_quiz_answers(attempt, payload.get('answers'))
    db.session.commit()
    return no_store(success({'saved': saved, 'attempt_id': attempt.id}))


@api_bp.route('/member/attempts/<int:attempt_id>/violation', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_attempt_violation(attempt_id):
    member = _require_member()
    attempt = _attempt_or_404(attempt_id, member)
    payload = require_json()
    kind = (payload.get('kind') or payload.get('violation_type') or '').strip().lower()
    if kind not in ('tab_switch', 'blur', 'paste', 'inactivity'):
        raise ValidationError({'kind': 'Expected tab_switch, blur, paste or inactivity.'})
    _require_open_attempt(attempt)
    details = get_string(payload, 'details', required=False, max_length=500) or ''

    counters = {
        'tab_switch': 'tab_switch_count',
        'blur': 'blur_count',
        'paste': 'paste_attempt_count',
        'inactivity': 'inactivity_count',
    }
    setattr(attempt, counters[kind], int(getattr(attempt, counters[kind]) or 0) + 1)
    attempt.violation_count = int(attempt.violation_count or 0) + 1
    db.session.add(
        QuizViolation(attempt_id=attempt.id, violation_type=kind, details=details)
    )

    auto_submitted = False
    if attempt.violation_count >= QUIZ_MAX_VIOLATIONS:
        attempt.status = 'auto_submitted'
        attempt.auto_submit_reason = 'max_violations'
        attempt.submitted_at = app_now_naive()
        quiz_rules.calculate_attempt_scores(attempt)
        auto_submitted = True
    db.session.commit()

    remaining = max(0, QUIZ_MAX_VIOLATIONS - attempt.violation_count)
    return no_store(
        success(
            {
                'violations': attempt.violation_count,
                'remaining': remaining,
                'auto_submitted': auto_submitted,
                'status': attempt.status,
            }
        )
    )


@api_bp.route('/member/attempts/<int:attempt_id>/submit', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_attempt_submit(attempt_id):
    member = _require_member()
    attempt = _attempt_or_404(attempt_id, member)
    if attempt.status != 'in_progress':
        raise ApiError(
            'This attempt has already been submitted.',
            status=409,
            code='ATTEMPT_SUBMITTED',
        )

    payload = get_optional_json()
    if 'answers' in payload:
        _apply_quiz_answers(attempt, payload.get('answers'))

    if quiz_rules.has_ended(attempt.quiz) or quiz_rules.attempt_expired(attempt):
        attempt.status = 'timed_out'
    else:
        attempt.status = 'submitted'
    attempt.submitted_at = app_now_naive()
    quiz_rules.calculate_attempt_scores(attempt)
    quiz_rules.finalize_results_if_due(attempt.quiz)
    db.session.commit()
    return no_store(success(_quiz_attempt_payload(attempt), status=201))


@api_bp.route('/member/attempts/<int:attempt_id>', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_attempt_detail(attempt_id):
    member = _require_member()
    attempt = _attempt_or_404(attempt_id, member)
    if quiz_rules.finalize_results_if_due(attempt.quiz):
        db.session.commit()
    released = quiz_rules.results_release_due(attempt.quiz)

    review = None
    if released:
        answers = {a.question_id: a for a in attempt.answers.all()}
        review = []
        for question in attempt.quiz.questions.filter_by(is_active=True).order_by(
            QuizQuestion.order_index.asc()
        ).all():
            answer = answers.get(question.id)
            correct = question.options.filter_by(is_correct=True).first()
            review.append(
                {
                    'question_id': question.id,
                    'question_text': question.question_text,
                    'selected_option_id': answer.selected_option_id if answer else None,
                    'correct_option_id': correct.id if correct else None,
                    'is_correct': bool(answer.is_correct) if answer else False,
                    'answered': answer is not None,
                }
            )

    leaderboard_row = (
        QuizLeaderboard.query.filter_by(quiz_id=attempt.quiz_id, member_id=member.id).first()
        if released
        else None
    )
    return no_store(
        success(
            {
                **_quiz_attempt_payload(attempt),
                'quiz_title': attempt.quiz.title,
                'results_released': released,
                'rank': leaderboard_row.rank if leaderboard_row else None,
                'points_awarded': leaderboard_row.points_awarded if leaderboard_row else 0,
                'review': review,
            }
        )
    )


@api_bp.route('/member/quizzes/<int:quiz_id>/leaderboard', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_quiz_leaderboard(quiz_id):
    _require_member()
    quiz = _quiz_or_404(quiz_id)
    if quiz_rules.finalize_results_if_due(quiz):
        db.session.commit()
    if not quiz_rules.results_release_due(quiz):
        raise ApiError(
            'The leaderboard is published after the quiz window closes.',
            status=409,
            code='LEADERBOARD_CLOSED',
        )
    paging = get_pagination(max_per_page=50, default_per_page=20)
    rows = (
        QuizLeaderboard.query.filter_by(quiz_id=quiz.id)
        .order_by(QuizLeaderboard.rank.asc())
        .all()
    )
    return no_store(
        success(
            {
                'quiz': {'id': quiz.id, 'title': quiz.title},
                'participant_count': len(rows),
                'rows': [
                    {
                        'rank': row.rank,
                        'display_name': row.member.full_name if row.member else '',
                        'score': row.score,
                        'points_awarded': row.points_awarded,
                    }
                    for row in _paginate_list(rows, paging)
                ],
                'meta': _pagination_meta(paging, len(rows)),
            }
        )
    )


# ---------------------------------------------------------------------------
# MD37-MD38 competition enrolment and submission
# ---------------------------------------------------------------------------

def _competition_or_404(competition_id):
    competition = Competition.query.get(competition_id)
    if competition is None or competition.status in ('draft', 'cancelled'):
        _not_found('competition')
    return competition


def _enrollment_payload(enrollment, mode):
    return {
        'id': enrollment.id,
        'competition_id': enrollment.competition_id,
        'status': enrollment.status,
        'mode': mode,
        'enrolled_at': _iso(enrollment.enrolled_at),
    }


@api_bp.route('/member/competitions/<int:competition_id>/enroll', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_competition_enroll(competition_id):
    member = _require_member()
    competition = _competition_or_404(competition_id)
    payload = get_optional_json()

    if get_bool(payload, 'agree_terms', False) is not True:
        raise ValidationError({'agree_terms': 'You must accept the competition terms.'})
    mode = (payload.get('mode') or 'individual').strip().lower()
    if mode not in ('individual', 'team'):
        raise ValidationError({'mode': "Expected 'individual' or 'team'."})

    blockers = competition_rules.enroll_blockers(competition, member, current_user.id)
    if blockers:
        code, message = blockers[0]
        raise ApiError(
            message,
            status=409,
            code=code,
            details={'reasons': [{'code': c, 'message': m} for c, m in blockers]},
        )

    existing = CompetitionEnrollment.query.filter_by(
        competition_id=competition.id, member_id=member.id
    ).first()
    if existing is not None:
        raise ApiError(
            'You are already enrolled in this competition.',
            status=409,
            code='ALREADY_ENROLLED',
        )
    if competition_rules.team_for_competition(member.id, competition.id):
        raise ApiError(
            'You are already enrolled under a team for this competition.',
            status=409,
            code='ALREADY_ENROLLED',
        )

    if mode == 'team':
        allowed, code, reason = competition_rules.can_team_enroll(
            competition, member, current_user.id
        )
        if not allowed:
            raise ApiError(reason, status=409, code=code)
        membership = competition_rules.team_membership(member.id)
        team = membership.team
        team_enrollment = CompetitionTeamEnrollment(
            competition_id=competition.id,
            team_id=team.id,
            leader_member_id=member.id,
            status='enrolled',
            enrolled_at=utc_now(),
        )
        db.session.add(team_enrollment)
        db.session.flush()
        for row in team.members.filter_by(status='approved').all():
            db.session.add(
                CompetitionTeamEnrollmentMember(
                    enrollment_id=team_enrollment.id, member_id=row.member_id
                )
            )
        db.session.commit()
        return no_store(
            success(
                {
                    **_enrollment_payload(team_enrollment, 'team'),
                    'team': {'id': team.id, 'name': team.name},
                },
                status=201,
            )
        )

    enrollment = CompetitionEnrollment(
        competition_id=competition.id,
        member_id=member.id,
        status='enrolled',
        # ``CompetitionEnrollment.enrolled_at`` is the one local-time default
        # in this pair, so it is written on the app clock, not UTC.
        enrolled_at=app_now_naive(),
    )
    db.session.add(enrollment)
    db.session.commit()
    return no_store(success(_enrollment_payload(enrollment, 'individual'), status=201))


COMPETITION_FILE_EXTENSIONS = {
    'video': ('mp4', 'mov', 'avi', 'webm'),
    'report': ('pdf', 'doc', 'docx'),
}


@api_bp.route('/member/competitions/<int:competition_id>/submissions', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_competition_submit(competition_id):
    member = _require_member()
    competition = _competition_or_404(competition_id)
    blockers = competition_rules.submit_blockers(competition, member, current_user.id)
    allowed, code, message = competition_rules.can_submit(
        competition, member, current_user.id, blockers=blockers
    )
    if not allowed:
        raise ApiError(
            message,
            status=409,
            code=code,
            details={'reasons': [{'code': c, 'message': m} for c, m in blockers]},
        )

    submission_value = None
    if competition.submission_type in COMPETITION_FILE_EXTENSIONS:
        file = request.files.get('submission_file')
        if file is None or not (file.filename or '').strip():
            raise ValidationError({'submission_file': 'A file is required for this competition.'})
        filename = secure_filename(file.filename)
        extension = filename.lower().rsplit('.', 1)[-1] if '.' in filename else ''
        if extension not in COMPETITION_FILE_EXTENSIONS[competition.submission_type]:
            raise ValidationError(
                {'submission_file': f"Expected a {competition.submission_type} file."}
            )
        max_mb = competition.submission_max_mb or 10
        blob = file.read(int(max_mb * 1024 * 1024) + 1)
        if not blob:
            raise ValidationError({'submission_file': 'The uploaded file is empty.'})
        if len(blob) > max_mb * 1024 * 1024:
            raise ApiError(
                f'The file exceeds the {max_mb} MB limit.',
                status=413,
                code='PAYLOAD_TOO_LARGE',
            )
        directory = os.path.join(current_app.config['UPLOAD_FOLDER'], 'competitions')
        os.makedirs(directory, exist_ok=True)
        stored = (
            f"comp_{competition.id}_member_{member.id}_"
            f"{int(time.time())}_{filename}"
        )
        with open(os.path.join(directory, stored), 'wb') as handle:
            handle.write(blob)
        submission_value = stored
    else:
        payload = get_optional_json()
        submission_value = get_string(payload, 'submission_url', max_length=500)

    submission = CompetitionSubmission(
        competition_id=competition.id,
        member_id=member.id,
        submission_type=competition.submission_type,
        submission_value=submission_value,
    )
    enrollment = CompetitionEnrollment.query.filter_by(
        competition_id=competition.id, member_id=member.id
    ).first()
    if enrollment is not None and enrollment.admin_notice:
        enrollment.admin_notice = None
        enrollment.admin_notice_at = None
        enrollment.admin_notice_by = None
    db.session.add(submission)
    db.session.commit()
    return no_store(success(_submission_payload(submission), status=201))


# ---------------------------------------------------------------------------
# MD42-MD44 election apply / withdraw / vote
# ---------------------------------------------------------------------------

def _election_candidate_payload(candidate):
    return {
        'id': candidate.id,
        'election_id': candidate.election_id,
        'position_id': candidate.election_position_id,
        'status': candidate.status,
        'manifesto': candidate.manifesto,
        'passport_url': passport_static_url(candidate.passport_image)
        if candidate.passport_image
        else None,
        'submitted_at': _iso(candidate.submitted_at),
    }


@api_bp.route(
    '/member/elections/<int:election_id>/apply/<int:position_id>', methods=['POST']
)
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_election_apply(election_id, position_id):
    member = _require_member()
    election = _election_for_action(election_id)
    position = ElectionPosition.query.filter_by(
        id=position_id, election_id=election.id
    ).first()
    if position is None:
        _not_found('position')

    eligible, reason = member_meets_election_eligibility(member, election)
    if not eligible:
        raise ApiError(reason, status=409, code='INELIGIBLE')
    if not election.is_application_open():
        raise ApiError(
            'The application window is closed.',
            status=409,
            code='APPLICATION_CLOSED',
        )

    existing = ElectionCandidate.query.filter_by(
        election_position_id=position.id, member_id=member.id
    ).first()
    if not election.allow_multiple_positions:
        other = ElectionCandidate.query.filter(
            ElectionCandidate.election_id == election.id,
            ElectionCandidate.member_id == member.id,
            ElectionCandidate.election_position_id != position.id,
            ~ElectionCandidate.status.in_(['withdrawn', 'rejected']),
        ).first()
        if other is not None:
            raise ApiError(
                'You may only apply for one position in this election.',
                status=409,
                code='ALREADY_APPLIED',
            )

    if request.form:
        payload = request.form.to_dict(flat=True)
    else:
        payload = request.get_json(silent=True) if request.is_json else {}
    if payload is None:
        payload = {}
    if not isinstance(payload, dict):
        raise ValidationError({'body': 'Expected an object.'})
    manifesto = (payload.get('manifesto') or '').strip()
    if len(manifesto) < 50:
        raise ValidationError({'manifesto': 'Write at least 50 characters.'})
    if len(manifesto) > 5000:
        raise ValidationError({'manifesto': 'Must be at most 5000 characters.'})
    action = (payload.get('action') or 'submit').strip().lower()
    if action not in ('draft', 'submit'):
        raise ValidationError({'action': "Expected 'draft' or 'submit'."})

    candidate = existing
    if candidate is not None and candidate.status in ('approved', 'disqualified'):
        raise ApiError(
            'This candidacy can no longer be edited.',
            status=409,
            code='CANDIDACY_LOCKED',
        )
    created = candidate is None
    if created:
        candidate = ElectionCandidate(
            election_id=election.id,
            election_position_id=position.id,
            member_id=member.id,
            status='draft',
        )
        db.session.add(candidate)
    candidate.manifesto = manifesto

    file = request.files.get('passport_image')
    if file is not None and (file.filename or '').strip():
        saved, error = save_election_passport(file, election.id, member.id)
        if error:
            raise ValidationError({'passport_image': error})
        if candidate.passport_image:
            delete_election_passport(candidate.passport_image)
        candidate.passport_image = saved

    if action == 'submit':
        if not candidate.passport_image:
            raise ValidationError({'passport_image': 'A passport photo is required.'})
        candidate.status = 'submitted'
        candidate.submitted_at = utc_now()
    db.session.commit()
    return no_store(
        success(_election_candidate_payload(candidate), status=201 if created else 200)
    )


@api_bp.route(
    '/member/elections/<int:election_id>/withdraw/<int:candidate_id>', methods=['POST']
)
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_election_withdraw(election_id, candidate_id):
    member = _require_member()
    election = _election_or_404(election_id)
    candidate = ElectionCandidate.query.filter_by(
        id=candidate_id, election_id=election.id, member_id=member.id
    ).first()
    if candidate is None:
        _not_found('candidacy')
    if candidate.status in ('withdrawn', 'disqualified'):
        return no_store(success(None, status=204))
    candidate.status = 'withdrawn'
    db.session.commit()
    return no_store(success(None, status=204))


@api_bp.route('/member/elections/<int:election_id>/vote', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_election_vote(election_id):
    member = _require_member()
    election = _election_for_action(election_id)

    eligible, reason = member_meets_election_eligibility(member, election)
    if not eligible:
        raise ApiError(reason, status=409, code='INELIGIBLE')
    if not election.is_voting_open():
        raise ApiError('Voting is not open.', status=409, code='VOTING_CLOSED')

    payload = require_json()
    votes = payload.get('votes')
    if not isinstance(votes, list) or not votes:
        raise ValidationError({'votes': 'Expected at least one vote.'})

    positions = {
        position.id: position
        for position in election.positions.order_by(ElectionPosition.display_order.asc()).all()
    }
    already_voted = {
        vote.election_position_id
        for vote in ElectionVote.query.filter_by(
            election_id=election.id, voter_member_id=member.id
        ).all()
    }

    selections = []
    seen_positions = set()
    for index, row in enumerate(votes):
        if not isinstance(row, dict):
            raise ValidationError({f'votes.{index}': 'Expected an object.'})
        position_id = row.get('position_id')
        candidate_id = row.get('candidate_id')
        if position_id not in positions:
            raise ValidationError({f'votes.{index}.position_id': 'Unknown position.'})
        if position_id in seen_positions:
            raise ValidationError({f'votes.{index}.position_id': 'Position voted twice.'})
        seen_positions.add(position_id)
        if position_id in already_voted:
            raise ApiError(
                'You have already voted for this position.',
                status=409,
                code='ALREADY_VOTED',
            )
        candidate = ElectionCandidate.query.filter_by(
            id=candidate_id, election_position_id=position_id, status='approved'
        ).first()
        if candidate is None:
            raise ValidationError({f'votes.{index}.candidate_id': 'Unknown candidate.'})
        if candidate.member_id == member.id:
            raise ApiError(
                'You cannot vote for yourself.',
                status=409,
                code='SELF_VOTE',
            )
        selections.append((position_id, candidate.id))

    votes = [
        ElectionVote(
            election_id=election.id,
            election_position_id=position_id,
            voter_member_id=member.id,
            candidate_id=candidate_id,
        )
        for position_id, candidate_id in selections
    ]
    db.session.add_all(votes)
    db.session.commit()
    if election.show_live_results:
        tally_election_results(election)
        db.session.commit()

    return no_store(
        success(
            {
                'election_id': election.id,
                'voted_positions': [position_id for position_id, _ in selections],
                'receipt': f"EL-{election.id}-{member.id}-{len(selections)}",
                # Recorded stamp, converted to the local frame at the edge.
                'voted_at': _iso(utc_to_app_naive(votes[0].cast_at)),
            },
            status=201,
        )
    )


# ---------------------------------------------------------------------------
# MD47-MD49 team requests, decisions and removals
# ---------------------------------------------------------------------------

def _team_or_404(team_id):
    team = Team.query.get(team_id)
    if team is None:
        _not_found('team')
    return team


def _is_team_leader(team, member_id):
    return (
        TeamMember.query.filter_by(
            team_id=team.id, member_id=member_id, status='approved', is_leader=True
        ).first()
        is not None
    )


def _notify_team(callable_name, *args, **kwargs):
    """Send an existing team SMS without failing the API request."""
    try:
        getattr(get_notification_service(), callable_name)(*args, **kwargs)
    except Exception:  # pragma: no cover - external messaging is best effort
        current_app.logger.exception('Team notification failed')


@api_bp.route('/member/teams/<int:team_id>/requests', methods=['POST'])
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_team_join_request(team_id):
    member = _require_member()
    team = _team_or_404(team_id)
    if team.is_suspended:
        raise ApiError(
            'This team is suspended and not accepting requests.',
            status=409,
            code='TEAM_SUSPENDED',
        )
    if not team.is_open:
        raise ApiError(
            'This team is not open for join requests.',
            status=409,
            code='TEAM_CLOSED',
        )
    if competition_rules.team_membership(member.id) is not None:
        raise ApiError(
            'You are already in an approved team.',
            status=409,
            code='ALREADY_IN_TEAM',
        )

    existing = TeamMember.query.filter_by(team_id=team.id, member_id=member.id).first()
    if existing is not None and existing.status == 'pending':
        raise ApiError(
            'You already requested to join this team.',
            status=409,
            code='ALREADY_REQUESTED',
        )
    # An approved membership anywhere was already rejected above, so the only
    # state reused here is a previous rejection or withdrawal.
    membership = existing or TeamMember(team_id=team.id, member_id=member.id, is_leader=False)
    membership.status = 'pending'
    membership.requested_at = utc_now()
    membership.approved_at = None
    membership.approved_by_member_id = None
    if existing is None:
        db.session.add(membership)
    db.session.commit()
    _notify_team('send_team_join_request_sms_to_admins', member, team)

    return no_store(
        success(
            {
                'id': membership.id,
                'team_id': team.id,
                'status': membership.status,
                'requested_at': _iso(membership.requested_at),
            },
            status=201 if existing is None else 200,
        )
    )


@api_bp.route(
    '/member/teams/<int:team_id>/requests/<int:request_id>/decision', methods=['POST']
)
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_team_request_decision(team_id, request_id):
    member = _require_member()
    team = _team_or_404(team_id)
    if not _is_team_leader(team, member.id):
        raise ApiError(
            'Only the team leader can decide join requests.',
            status=403,
            code='NOT_TEAM_LEADER',
        )

    payload = require_json()
    decision = (payload.get('decision') or '').strip().lower()
    if decision not in ('approve', 'reject'):
        raise ValidationError({'decision': "Expected 'approve' or 'reject'."})

    request_row = TeamMember.query.get(request_id)
    if request_row is None or request_row.team_id != team.id:
        _not_found('join request')
    if request_row.status != 'pending':
        raise ApiError(
            'This request has already been decided.',
            status=409,
            code='REQUEST_DECIDED',
        )

    if decision == 'approve':
        other = TeamMember.query.filter_by(
            member_id=request_row.member_id, status='approved'
        ).first()
        if other is not None and other.team_id != team.id:
            raise ApiError(
                'That member is already approved in another team.',
                status=409,
                code='ALREADY_IN_ANOTHER_TEAM',
            )
    request_row.status = 'approved' if decision == 'approve' else 'rejected'
    request_row.approved_at = utc_now()
    request_row.approved_by_member_id = member.id
    db.session.commit()

    _notify_team(
        'send_team_join_decision_sms',
        request_row.member,
        team,
        decision=request_row.status,
    )
    return no_store(
        success(
            {
                'id': request_row.id,
                'team_id': team.id,
                'member_id': request_row.member_id,
                'status': request_row.status,
            }
        )
    )


@api_bp.route(
    '/member/teams/<int:team_id>/members/<int:member_id>', methods=['DELETE']
)
@json_endpoint
@rate_limit('member_write')
@api_login_required
def member_team_remove_member(team_id, member_id):
    actor = _require_member()
    team = _team_or_404(team_id)
    if not _is_team_leader(team, actor.id) and current_user.role != 'admin':
        raise ApiError(
            'Only the team leader can remove members.',
            status=403,
            code='NOT_TEAM_LEADER',
        )

    membership = TeamMember.query.filter_by(
        team_id=team.id, member_id=member_id, status='approved'
    ).first()
    if membership is None:
        _not_found('team member')
    if membership.is_leader:
        raise ApiError(
            'The team leader cannot be removed from the team.',
            status=409,
            code='LEADER_CANNOT_BE_REMOVED',
        )

    db.session.delete(membership)
    db.session.commit()
    return no_store(success(None, status=204))
