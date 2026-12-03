"""Member social graph (Phase 10, first slice).

Follow, follow requests for private profiles, and blocks. Every route is
personal to the signed-in member: lists are that member's own lists, and no
endpoint accepts a "viewer" identity from the request.

Rules, all enforced here rather than in the client:

* A member cannot follow, request or block themselves (``422 SELF_ACTION``).
* The target must be an approved, active member (``404 NOT_FOUND`` — existence
  of a deactivated or unapproved account is not disclosed).
* A block in either direction closes every social action (``409 BLOCKED``).
* A public profile is followed immediately (``201``); a private profile gets a
  pending request (``202``) that only its owner can accept or decline.
* Blocking removes follows both ways and cancels pending requests both ways.

Deliberately absent from this slice: report/moderation records, audit entries
and notification fan-out. They need a moderation policy and an admin surface,
so they are recorded as outstanding rather than half-built.
"""

from flask_login import current_user

from app import db
from app.api import api_bp
from app.api.auth import api_login_required
from app.api.errors import ApiError, json_endpoint
from app.api.ratelimit import rate_limit
from app.api.responses import no_store, success
from app.api.serializers import iso, media_url
from app.models import Member, MemberBlock, MemberFollow, MemberFollowRequest, User


def _me():
    member = getattr(current_user, 'member', None)
    if member is None:
        raise ApiError(
            'A member profile is required for this resource.',
            status=404,
            code='PROFILE_REQUIRED',
        )
    return member


def _target(member_id):
    """An approved, active member other than the caller."""
    me = _me()
    if member_id == me.id:
        raise ApiError('You cannot do that to yourself.', status=422, code='SELF_ACTION')
    member = (
        Member.query.join(User, User.id == Member.user_id)
        .filter(
            Member.id == member_id,
            User.is_approved.is_(True),
            User.is_active_account.is_(True),
        )
        .first()
    )
    if member is None:
        raise ApiError(
            'The requested member does not exist.', status=404, code='NOT_FOUND'
        )
    return member


def _summary(member):
    return {
        'member_id': member.id,
        'display_name': member.full_name,
        'course': member.course,
        'year': member.year,
        'avatar_url': profile_avatar_url(member.profile_image),
        'avatar': member_avatar(member),
    }


def _block_exists(a_id, b_id):
    return (
        MemberBlock.query.filter(
            db.or_(
                db.and_(MemberBlock.blocker_id == a_id, MemberBlock.blocked_id == b_id),
                db.and_(MemberBlock.blocker_id == b_id, MemberBlock.blocked_id == a_id),
            )
        ).first()
        is not None
    )


def _follow(follower, following):
    link = MemberFollow(follower_id=follower.id, following_id=following.id)
    db.session.add(link)
    return link


def _pending_between(from_id, to_id):
    return MemberFollowRequest.query.filter_by(
        from_member_id=from_id, to_member_id=to_id, status='pending'
    ).first()


# ---------------------------------------------------------------------------
# Follow / unfollow
# ---------------------------------------------------------------------------

@api_bp.route('/member/follows/<int:member_id>', methods=['POST'])
@json_endpoint
@rate_limit('social_write')
@api_login_required
def member_follow(member_id):
    me = _me()
    target = _target(member_id)

    if _block_exists(me.id, target.id):
        raise ApiError('This action is not available.', status=409, code='BLOCKED')
    if MemberFollow.query.filter_by(follower_id=me.id, following_id=target.id).first():
        raise ApiError('You already follow this member.', status=409, code='ALREADY_FOLLOWING')
    if _pending_between(me.id, target.id):
        raise ApiError(
            'You already have a pending request.', status=409, code='ALREADY_REQUESTED'
        )

    # A pending request from the target is an implicit invitation: following
    # back accepts it instead of leaving two half-relationships behind.
    reverse = _pending_between(target.id, me.id)
    if reverse is not None:
        reverse.status = 'accepted'
        _follow(me, target)
        db.session.commit()
        return success({'state': 'following', 'request_id': reverse.id}, status=201)

    if target.is_profile_public():
        _follow(me, target)
        db.session.commit()
        return success({'state': 'following'}, status=201)

    pending = MemberFollowRequest(
        from_member_id=me.id, to_member_id=target.id, status='pending'
    )
    db.session.add(pending)
    db.session.commit()
    return success({'state': 'requested', 'request_id': pending.id}, status=202)


@api_bp.route('/member/follows/<int:member_id>', methods=['DELETE'])
@json_endpoint
@rate_limit('social_write')
@api_login_required
def member_unfollow(member_id):
    me = _me()
    if not Member.query.get(member_id):
        raise ApiError('The requested member does not exist.', status=404, code='NOT_FOUND')

    link = MemberFollow.query.filter_by(
        follower_id=me.id, following_id=member_id
    ).first()
    if link is not None:
        db.session.delete(link)
        db.session.commit()
        return success(status=204)

    pending = _pending_between(me.id, member_id)
    if pending is not None:
        pending.status = 'cancelled'
        db.session.commit()
        return success(status=204)

    raise ApiError('You do not follow this member.', status=409, code='NOT_FOLLOWING')


@api_bp.route('/member/follows/<int:member_id>/status', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_follow_status(member_id):
    """Return the session member's relationship to one approved member."""
    me = _me()
    target = Member.query.join(User, User.id == Member.user_id).filter(
        Member.id == member_id,
        User.is_approved.is_(True),
        User.is_active_account.is_(True),
    ).first()
    if target is None:
        raise ApiError('The requested member does not exist.', status=404, code='NOT_FOUND')
    if target.id == me.id:
        return no_store(success({'state': 'self'}))
    if _block_exists(me.id, target.id):
        return no_store(success({'state': 'blocked'}))
    if MemberFollow.query.filter_by(follower_id=me.id, following_id=target.id).first():
        return no_store(success({'state': 'following'}))
    outgoing = _pending_between(me.id, target.id)
    if outgoing is not None:
        return no_store(success({'state': 'request_pending', 'request_id': outgoing.id}))
    incoming = _pending_between(target.id, me.id)
    if incoming is not None:
        return no_store(success({'state': 'requested_you', 'request_id': incoming.id}))
    return no_store(success({'state': 'none'}))


# ---------------------------------------------------------------------------
# Lists and requests
# ---------------------------------------------------------------------------

@api_bp.route('/member/follows/followers', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_followers():
    me = _me()
    rows = (
        MemberFollow.query.filter_by(following_id=me.id)
        .order_by(MemberFollow.created_at.desc())
        .all()
    )
    return no_store(
        success([{**_summary(row.follower), 'followed_at': iso(row.created_at)} for row in rows])
    )


@api_bp.route('/member/follows/following', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_following():
    me = _me()
    rows = (
        MemberFollow.query.filter_by(follower_id=me.id)
        .order_by(MemberFollow.created_at.desc())
        .all()
    )
    return no_store(
        success([{**_summary(row.following), 'followed_at': iso(row.created_at)} for row in rows])
    )


@api_bp.route('/member/follows/requests', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_follow_requests():
    me = _me()
    rows = (
        MemberFollowRequest.query.filter_by(to_member_id=me.id, status='pending')
        .order_by(MemberFollowRequest.created_at.asc())
        .all()
    )
    return no_store(
        success(
            [
                {
                    'id': row.id,
                    'member': _summary(row.sender),
                    'created_at': iso(row.created_at),
                }
                for row in rows
            ]
        )
    )


def _own_request(request_id):
    me = _me()
    row = MemberFollowRequest.query.get(request_id)
    if row is None or row.to_member_id != me.id:
        raise ApiError(
            'The requested follow request does not exist.', status=404, code='NOT_FOUND'
        )
    if row.status != 'pending':
        raise ApiError(
            'This request has already been decided.', status=409, code='NO_REQUEST'
        )
    return row


@api_bp.route('/member/follows/requests/<int:request_id>/accept', methods=['POST'])
@json_endpoint
@rate_limit('social_write')
@api_login_required
def member_follow_request_accept(request_id):
    row = _own_request(request_id)
    me = _me()
    row.status = 'accepted'
    if not MemberFollow.query.filter_by(
        follower_id=row.from_member_id, following_id=me.id
    ).first():
        follow = MemberFollow(follower_id=row.from_member_id, following_id=me.id)
        db.session.add(follow)
    db.session.commit()
    return success({'state': 'following', 'request_id': row.id})


@api_bp.route('/member/follows/requests/<int:request_id>/decline', methods=['POST'])
@json_endpoint
@rate_limit('social_write')
@api_login_required
def member_follow_request_decline(request_id):
    row = _own_request(request_id)
    row.status = 'rejected'
    db.session.commit()
    return success(status=204)


# ---------------------------------------------------------------------------
# Blocks
# ---------------------------------------------------------------------------

@api_bp.route('/member/blocks', methods=['GET'])
@json_endpoint
@rate_limit('member_read')
@api_login_required
def member_blocks():
    me = _me()
    rows = (
        MemberBlock.query.filter_by(blocker_id=me.id)
        .order_by(MemberBlock.created_at.desc())
        .all()
    )
    return no_store(
        success([{**_summary(row.blocked), 'blocked_at': iso(row.created_at)} for row in rows])
    )


@api_bp.route('/member/blocks/<int:member_id>', methods=['POST'])
@json_endpoint
@rate_limit('social_write')
@api_login_required
def member_block_create(member_id):
    me = _me()
    target = _target(member_id)
    if MemberBlock.query.filter_by(blocker_id=me.id, blocked_id=target.id).first():
        raise ApiError('You already blocked this member.', status=409, code='ALREADY_BLOCKED')

    db.session.add(MemberBlock(blocker_id=me.id, blocked_id=target.id))
    MemberFollow.query.filter(
        db.or_(
            db.and_(
                MemberFollow.follower_id == me.id, MemberFollow.following_id == target.id
            ),
            db.and_(
                MemberFollow.follower_id == target.id, MemberFollow.following_id == me.id
            ),
        )
    ).delete(synchronize_session=False)
    MemberFollowRequest.query.filter(
        MemberFollowRequest.status == 'pending',
        db.or_(
            db.and_(
                MemberFollowRequest.from_member_id == me.id,
                MemberFollowRequest.to_member_id == target.id,
            ),
            db.and_(
                MemberFollowRequest.from_member_id == target.id,
                MemberFollowRequest.to_member_id == me.id,
            ),
        ),
    ).update({MemberFollowRequest.status: 'cancelled'}, synchronize_session=False)
    db.session.commit()
    return success({**_summary(target), 'blocked': True}, status=201)


@api_bp.route('/member/blocks/<int:member_id>', methods=['DELETE'])
@json_endpoint
@rate_limit('social_write')
@api_login_required
def member_block_remove(member_id):
    me = _me()
    row = MemberBlock.query.filter_by(blocker_id=me.id, blocked_id=member_id).first()
    if row is None:
        raise ApiError('That member is not blocked.', status=404, code='NOT_FOUND')
    db.session.delete(row)
    db.session.commit()
    return success(status=204)
