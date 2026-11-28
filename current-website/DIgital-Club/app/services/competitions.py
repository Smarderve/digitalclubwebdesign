"""Competition eligibility rules shared by the HTML views and the member API.

These checks were written inside the member views and then imported back out of
that view module by the member API. They live here so the dashboard and the
member panel answer "can this person submit / enrol a team?" with one rule set.

Reasons are returned as ``(code, message)`` pairs: the code is a stable machine
value for a JSON client, the message is the sentence a human reads. One rule
set produces both, so an endpoint that reports codes and a payload that lists
reasons cannot disagree about why a member is blocked.
"""

from app import db
from app.models import (
    CompetitionEnrollment,
    CompetitionJudge,
    CompetitionSubmission,
    CompetitionTeamEnrollment,
    CompetitionTeamEnrollmentMember,
    Member,
    TeamMember,
)
from app.time_utils import app_now_naive


def is_judge(competition_id, user_id):
    """The active judge row for this user, or None."""
    return CompetitionJudge.query.filter_by(
        competition_id=competition_id, user_id=user_id, is_active=True
    ).first()


def team_membership(member_id):
    """The member's approved team membership, or None."""
    return TeamMember.query.filter_by(member_id=member_id, status='approved').first()


def team_for_competition(member_id, competition_id):
    """The team enrolment this member belongs to for a competition, or None."""
    return db.session.query(CompetitionTeamEnrollment).join(
        CompetitionTeamEnrollmentMember,
        CompetitionTeamEnrollmentMember.enrollment_id == CompetitionTeamEnrollment.id
    ).filter(
        CompetitionTeamEnrollment.competition_id == competition_id,
        CompetitionTeamEnrollmentMember.member_id == member_id,
        CompetitionTeamEnrollment.status != 'disqualified'
    ).first()


def membership_blocker(competition, member):
    """The paid-membership rule, shared by enrolment and submission."""
    if competition.requires_paid_membership and not member.has_valid_membership():
        return (
            'MEMBERSHIP_REQUIRED',
            'A valid membership is required for this competition.',
        )
    return None


def year_blocker(competition, member):
    """The year-of-study rule, shared by enrolment and submission."""
    allowed_years = competition.get_allowed_years()
    if member.year and allowed_years and member.year not in allowed_years:
        return (
            'YEAR_NOT_ELIGIBLE',
            'Your year of study is not eligible for this level.',
        )
    return None


def enroll_blockers(competition, member, user_id):
    """Every reason this member cannot enrol individually, in rule order.

    Same shape as :func:`submit_blockers`. Duplicate-enrolment checks stay in
    the route because they depend on rows the caller has already loaded.
    """
    if not member:
        return [('PROFILE_REQUIRED', 'Profile required before enrolling.')]

    blockers = []
    if is_judge(competition.id, user_id):
        blockers.append(
            ('JUDGE_CANNOT_ENROLL', 'Judges cannot enrol in the competition they judge.')
        )
    now = app_now_naive()
    if (
        competition.status != 'published'
        or now < competition.starts_at
        or now > competition.ends_at
    ):
        blockers.append(
            ('ENROLLMENT_CLOSED', 'Enrolment is not open for this competition.')
        )
    for blocker in (membership_blocker(competition, member), year_blocker(competition, member)):
        if blocker is not None:
            blockers.append(blocker)
    return blockers


def submit_blockers(competition, member, user_id):
    """Every reason this member cannot submit, in rule order, as ``(code, message)``.

    The single source of truth for individual-entry eligibility: the submit
    endpoint raises the first blocker, and the detail/list payloads publish all
    of them as ``reasons``. Add a rule here once and both surfaces follow.
    """
    if not member:
        return [('PROFILE_REQUIRED', 'Profile required before submitting.')]

    blockers = []
    if is_judge(competition.id, user_id):
        blockers.append(
            ('JUDGE_CANNOT_SUBMIT', 'Judges cannot submit to the same competition.')
        )
    if team_for_competition(member.id, competition.id):
        blockers.append(
            (
                'TEAM_ENTRY',
                'You are enrolled under a team for this competition. Only team leader submits.',
            )
        )
    if competition.status != 'published':
        blockers.append(
            ('SUBMISSION_CLOSED', 'Competition is not open for submissions.')
        )
    now = app_now_naive()
    if now < competition.starts_at:
        blockers.append(('NOT_OPEN_YET', 'Submissions are not open yet.'))
    elif now > competition.ends_at:
        blockers.append(('SUBMISSION_CLOSED', 'The submission window has closed.'))
    for blocker in (
        membership_blocker(competition, member),
        year_blocker(competition, member),
    ):
        if blocker is not None:
            blockers.append(blocker)
    enrollment = CompetitionEnrollment.query.filter_by(
        competition_id=competition.id, member_id=member.id
    ).first()
    if enrollment is None:
        blockers.append(('NOT_ENROLLED', 'Enrol before submitting an entry.'))
    elif enrollment.status == 'disqualified':
        blockers.append(
            ('DISQUALIFIED', 'You have been disqualified from this competition.')
        )
    if CompetitionSubmission.query.filter_by(
        competition_id=competition.id, member_id=member.id
    ).first():
        blockers.append(
            ('ALREADY_SUBMITTED', 'You have already submitted for this competition.')
        )
    return blockers


def can_submit(competition, member, user_id, blockers=None):
    """``(allowed, code, message)`` for callers that need a stable code.

    ``blockers`` lets a caller that already computed :func:`submit_blockers`
    avoid running the rules twice; it must be that same list for this
    competition and member.
    """
    if blockers is None:
        blockers = submit_blockers(competition, member, user_id)
    if not blockers:
        return (True, '', '')
    code, message = blockers[0]
    return (False, code, message)


def can_team_enroll(competition, member, user_id):
    """``(allowed, code, message)`` for a team enrolment by its leader."""
    if not member:
        return False, 'PROFILE_REQUIRED', 'Profile required before team enrollment.'
    if is_judge(competition.id, user_id):
        return False, 'JUDGE_CANNOT_ENROLL', 'Judges cannot enroll teams in this competition.'
    if competition.status != 'published':
        return False, 'ENROLLMENT_CLOSED', 'Competition is not open for team enrollment.'
    now = app_now_naive()
    if now < competition.starts_at or now > competition.ends_at:
        return False, 'ENROLLMENT_CLOSED', 'Competition enrollment window is closed.'
    membership = team_membership(member.id)
    if not membership:
        return False, 'TEAM_NOT_ELIGIBLE', 'You are not in an approved team.'
    if not membership.is_leader:
        return False, 'NOT_TEAM_LEADER', 'Only team leader can enroll the team.'
    team = membership.team
    if not team:
        return False, 'TEAM_NOT_ELIGIBLE', 'Team not found.'
    if team.is_suspended:
        return (
            False,
            'TEAM_SUSPENDED',
            f'Team is suspended by admin. {team.suspension_reason or ""}'.strip(),
        )
    if team_for_competition(member.id, competition.id):
        return False, 'ALREADY_ENROLLED', 'Your team is already enrolled in this competition.'
    approved_members = team.members.filter_by(status='approved').join(
        Member, TeamMember.member_id == Member.id
    ).all()
    allowed_years = competition.get_allowed_years()
    ineligible = []
    unpaid = []
    for tm in approved_members:
        m = tm.member
        if m and m.year and allowed_years and m.year not in allowed_years:
            ineligible.append(f'{m.full_name} ({m.year})')
        if competition.requires_paid_membership and m and not m.has_valid_membership():
            unpaid.append(m.full_name)
    if ineligible:
        return (
            False,
            'YEAR_NOT_ELIGIBLE',
            f'Team enrollment blocked due to eligibility year mismatch: {", ".join(ineligible)}',
        )
    if unpaid:
        return (
            False,
            'MEMBERSHIP_REQUIRED',
            f'Team enrollment blocked. Valid membership required for: {", ".join(unpaid)}',
        )
    blocked = []
    for tm in approved_members:
        conflict = team_for_competition(tm.member_id, competition.id)
        if conflict and conflict.team_id != team.id:
            blocked.append(tm.member.full_name)
    if blocked:
        return (
            False,
            'TEAM_NOT_ELIGIBLE',
            f'Team enrollment blocked. Already enrolled in another team for this competition: {", ".join(blocked)}',
        )

    individual_conflicts = []
    for tm in approved_members:
        individual = CompetitionEnrollment.query.filter_by(
            competition_id=competition.id,
            member_id=tm.member_id,
            status='enrolled'
        ).first()
        if individual:
            individual_conflicts.append(tm.member.full_name)
    if individual_conflicts:
        return (
            False,
            'TEAM_NOT_ELIGIBLE',
            f'Team enrollment blocked. Already individually enrolled: {", ".join(individual_conflicts)}',
        )
    return True, '', ''
