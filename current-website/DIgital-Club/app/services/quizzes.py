"""Quiz timing, scoring and result-release rules.

These rules were written inside the member HTML views, and the member API
imported them back out of that view module. They live here so both surfaces
share one clock and one scoring rule, and so the API layer never depends on a
view module.

Nothing in this module commits. ``finalize_results_if_due`` runs from GET
handlers (quiz pages, attempt detail, leaderboards), so it reports whether it
changed anything and leaves the commit to the caller that owns the request's
transaction.
"""

from datetime import datetime, timedelta

from app import db
from app.models import Member, QuizAttempt, QuizLeaderboard, RewardTransaction
from app.time_utils import app_now_naive, utc_to_app_naive
from app.utils import get_notification_service


def is_live(quiz):
    """A published quiz whose scheduled start has arrived."""
    if quiz.status != 'published':
        return False
    if quiz.scheduled_start_at and app_now_naive() < quiz.scheduled_start_at:
        return False
    return True


def end_at(quiz):
    """When the quiz's duration elapses, or ``None`` without a start.

    ``scheduled_start_at`` is a form-typed window column and already local.
    ``published_at``/``created_at`` are audit columns stored in UTC, so they
    are converted before being used as a fallback start; otherwise an
    unscheduled quiz would appear to end three hours early.
    """
    start_at = quiz.scheduled_start_at
    if start_at is None and quiz.published_at is not None:
        start_at = utc_to_app_naive(quiz.published_at)
    if start_at is None and quiz.created_at is not None:
        start_at = utc_to_app_naive(quiz.created_at)
    if not start_at:
        return None
    return start_at + timedelta(minutes=(quiz.duration_minutes or 0))


def has_ended(quiz):
    end = end_at(quiz)
    return bool(end and app_now_naive() >= end)


def attempt_expired(attempt):
    """An attempt is expired at its own deadline or the quiz's, whichever is first."""
    now = app_now_naive()
    expires_at = attempt.expires_at
    quiz_end = end_at(attempt.quiz)
    if quiz_end and (not expires_at or quiz_end < expires_at):
        expires_at = quiz_end
    return bool(expires_at and now >= expires_at)


def results_release_due(quiz):
    """Results are published one minute after the quiz window closes."""
    end = end_at(quiz)
    if not end:
        return False
    return app_now_naive() >= (end + timedelta(minutes=1))


def calculate_attempt_scores(attempt):
    """Score an attempt on the server: raw percentage minus violation penalties."""
    answers = attempt.answers.all()
    total = attempt.quiz.questions.filter_by(is_active=True).count()
    correct = sum(1 for a in answers if a.is_correct)
    raw_score = (correct / total) * 100 if total else 0
    confidence_factor = max(0, 1 - (attempt.violation_count * 0.05))
    adjusted = round(raw_score - (attempt.violation_count * 5), 2)
    attempt.total_count = total
    attempt.correct_count = correct
    attempt.score = round(raw_score, 2)
    attempt.confidence_factor = round(confidence_factor, 2)
    attempt.confidence_adjusted_score = adjusted


def award_points_and_leaderboard(quiz):
    """Write the leaderboard and reward rows for a closed quiz, once.

    Returns True when rows were added to the session. The SMS for a negative
    adjusted score is sent here, where the penalty is actually awarded, so it
    can only fire for a quiz that is being finalised for the first time.
    """
    if QuizLeaderboard.query.filter_by(quiz_id=quiz.id).first():
        return False

    QuizLeaderboard.query.filter_by(quiz_id=quiz.id).delete(synchronize_session=False)
    RewardTransaction.query.filter(
        RewardTransaction.transaction_type == 'quiz',
        RewardTransaction.reason.ilike(f"Quiz {quiz.id} -%")
    ).delete(synchronize_session=False)
    attempts = QuizAttempt.query.filter_by(quiz_id=quiz.id).filter(
        QuizAttempt.status.in_(['submitted', 'timed_out', 'auto_submitted'])
    ).all()
    attempts.sort(
        key=lambda a: (
            -(a.confidence_adjusted_score or 0),
            a.submitted_at or datetime.max,
            a.started_at or datetime.max,
        )
    )

    notification_service = get_notification_service()

    for rank, att in enumerate(attempts, start=1):
        if rank == 1:
            points = 30
        elif rank == 2:
            points = 20
        elif rank == 3:
            points = 10
        else:
            points = 5

        db.session.add(
            QuizLeaderboard(
                quiz_id=quiz.id,
                attempt_id=att.id,
                member_id=att.member_id,
                rank=rank,
                score=att.confidence_adjusted_score or 0,
                points_awarded=points,
            )
        )
        db.session.add(
            RewardTransaction(
                member_id=att.member_id,
                points=points,
                transaction_type='quiz',
                reason=f"Quiz {quiz.id} - {quiz.title} (Rank {rank})",
                admin_id=quiz.approved_by_user_id or quiz.created_by_user_id
            )
        )
        if (att.confidence_adjusted_score or 0) < 0:
            db.session.add(
                RewardTransaction(
                    member_id=att.member_id,
                    points=-5,
                    transaction_type='quiz',
                    reason=f"Quiz {quiz.id} - Penalty (negative adjusted score)",
                    admin_id=quiz.approved_by_user_id or quiz.created_by_user_id
                )
            )
            member = Member.query.get(att.member_id)
            if member and member.phone:
                try:
                    notification_service.send_sms(
                        member.phone,
                        f"Quiz update: You received a -5 points penalty for {quiz.title} due to negative adjusted score after violation penalties."
                    )
                except Exception:
                    pass
    return True


def finalize_results_if_due(quiz):
    """Close open attempts, score them, and award points once the release is due.

    Returns True when this call left changes in the session, so the caller can
    decide whether to commit. It never commits itself: it is reached from GET
    handlers as well as POSTs.
    """
    if quiz.status != 'published' or not results_release_due(quiz):
        return False

    changed = False
    now_local = app_now_naive()

    in_progress = QuizAttempt.query.filter_by(quiz_id=quiz.id, status='in_progress').all()
    for attempt in in_progress:
        attempt.status = 'timed_out'
        attempt.submitted_at = attempt.expires_at or now_local
        calculate_attempt_scores(attempt)
        changed = True

    scored_attempts = QuizAttempt.query.filter_by(quiz_id=quiz.id).filter(
        QuizAttempt.status.in_(['submitted', 'timed_out', 'auto_submitted'])
    ).all()
    for attempt in scored_attempts:
        if attempt.score is None or attempt.confidence_adjusted_score is None:
            calculate_attempt_scores(attempt)
            changed = True

    if award_points_and_leaderboard(quiz):
        changed = True

    return changed
