"""Shared member aggregates used by ``/me`` and the member API.

The rank and tier rules were previously written inside the member dashboard and
rankings views. They live here so the session context and the member panel
cannot drift apart: one query decides a member's points, rank and tier.
"""

from sqlalchemy import func

from app import db
from app.models import Member, RewardTransaction, Trophy, User


def points_totals_subquery():
    """Approved members with their summed reward points."""
    return (
        db.session.query(
            Member.id.label('member_id'),
            func.coalesce(func.sum(RewardTransaction.points), 0).label('points'),
        )
        .select_from(Member)
        .join(User, User.id == Member.user_id)
        .outerjoin(RewardTransaction, RewardTransaction.member_id == Member.id)
        .filter(User.is_approved.is_(True))
        .group_by(Member.id)
        .subquery()
    )


def member_points_and_rank(member):
    """Return ``(points, rank)`` for one member, ranked against all members."""
    totals = points_totals_subquery()
    points = int(member.get_total_points() or 0)
    higher = (
        db.session.query(func.count())
        .select_from(totals)
        .filter(totals.c.points > points)
        .scalar()
        or 0
    )
    return points, 1 + int(higher)


def tier_state(points):
    """Return ``(tier, next_tier)`` derived from the active trophy ladder."""
    trophies = (
        Trophy.query.filter_by(is_active=True)
        .order_by(Trophy.points_required.asc())
        .all()
    )
    earned = None
    upcoming = None
    for trophy in trophies:
        if points >= trophy.points_required:
            earned = trophy
        elif upcoming is None:
            upcoming = trophy
    tier = None
    if earned is not None:
        tier = {'name': earned.name, 'points_required': earned.points_required}
    next_tier = None
    if upcoming is not None:
        next_tier = {
            'name': upcoming.name,
            'points_required': upcoming.points_required,
            'points_remaining': max(0, upcoming.points_required - points),
        }
    return tier, next_tier


def membership_summary(member):
    """Membership state and the covering period, from the latest verified payment."""
    from app.services.subscriptions import plan_for_member

    latest = member.get_latest_payment()
    pending = member.get_pending_payment()
    return {
        'state': member.get_membership_status(),
        'plan': plan_for_member(member),
        'valid_from': latest.start_date.isoformat() if latest else None,
        'valid_until': latest.end_date.isoformat() if latest else None,
        'days_remaining': latest.days_remaining() if latest else None,
        'payment_pending': pending is not None,
    }
