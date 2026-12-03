"""Public website read endpoints (contract §12.9.3, PU1–PU23).

All handlers are unauthenticated and reuse the existing models and rules. The
allow-list in each serializer is the contract: nothing else is ever returned,
which keeps e-mail addresses, phone numbers, member numbers, payments and
administrative fields out of the public surface.

Cache headers: content responses are ``public, max-age=60``; ``/stats`` and
``/verify-id`` are ``no-store`` because they are either volatile or an
enumeration surface.
"""

import re
from datetime import datetime

from flask import current_app, request
from sqlalchemy import func, or_

from app import db
from app.api import api_bp
from app.api.errors import ApiError, json_endpoint
from app.api.ratelimit import rate_limit
from app.api.serializers import member_avatar, profile_avatar_url
from app.api.responses import error, no_store, success
from app.api.sanitize import plain_text, sanitize_html
from app.api.validation import ValidationError, get_pagination, get_string, require_json
from app.election_utils import election_phase
from app.models import (
    Blog,
    Competition,
    Election,
    ElectionCandidate,
    ElectionPosition,
    Event,
    Gallery,
    Leader,
    Member,
    News,
    Newsletter,
    Project,
    RSVP,
    SessionWeek,
    SystemSettings,
    Technology,
    Topic,
    Trophy,
    User,
)
from app.time_utils import app_now_naive

PUBLIC_CACHE = 'public, max-age=60'
SEARCH_TYPES = ('news', 'blogs', 'events', 'projects', 'members')


# ---------------------------------------------------------------------------
# Serializers
# ---------------------------------------------------------------------------

def _iso(value):
    if value is None:
        return None
    if isinstance(value, (datetime,)):
        return value.isoformat()
    if hasattr(value, 'isoformat'):
        return value.isoformat()
    return str(value)


def _media_url(value):
    """Turn a stored upload path into a same-origin URL the SPA can load."""
    if not value:
        return None
    value = str(value).strip()
    if not value:
        return None
    if value.startswith(('http://', 'https://', '/static/', '/')):
        return value
    return '/static/uploads/' + value.lstrip('/')


def _cached(response):
    response.headers['Cache-Control'] = PUBLIC_CACHE
    return response


def _display_name(user, member=None):
    member = member or (getattr(user, 'member', None) if user else None)
    if member is not None and (member.full_name or '').strip():
        return member.full_name.strip()
    if user is not None and user.email:
        return user.email.split('@')[0]
    return ''


def _member_slug(member):
    base = re.sub(r'[^a-z0-9]+', '-', (member.full_name or '').lower()).strip('-')
    base = base or 'member'
    return f'{base}-{member.id}'


def _resolve_member_slug(slug):
    match = re.search(r'-(\d+)$', slug or '')
    if not match:
        return None
    member = Member.query.get(int(match.group(1)))
    if member is None or _member_slug(member) != slug:
        return None
    return member


def _approved_members():
    return Member.query.join(User).filter(User.is_approved.is_(True))


def _news_payload(item):
    return {
        'id': item.id,
        'title': item.title,
        'summary': plain_text(item.content, 240),
        'image_url': _media_url(item.image),
        'published_at': _iso(item.published_date),
    }


def _blog_payload(item):
    author = _display_name(item.author)
    return {
        'id': item.id,
        'slug': item.slug,
        'title': item.title,
        'excerpt': item.excerpt or plain_text(item.content, 240),
        'cover_url': _media_url(item.featured_image),
        'published_at': _iso(item.published_date or item.created_at),
        'views': item.views or 0,
        'author': author,
        'tags': item.get_tags_list(),
    }


def _event_rsvp_state(item):
    now = app_now_naive()
    open_for_registration = (
        item.lifecycle_status(now=now) == 'upcoming'
        and bool(item.event_date)
        and item.event_date > now
    )
    return {
        'state': 'open' if open_for_registration else 'closed',
        'opens_at': None,
        'closes_at': _iso(item.event_date),
    }


def _event_organizer(item):
    member = getattr(item, 'organizer', None)
    if member is None:
        return None
    public = member.is_profile_public()
    return {
        'display_name': member.full_name,
        'public_slug': _member_slug(member) if public else None,
        'avatar_url': profile_avatar_url(member.profile_image) if public and member.profile_image else None,
        'avatar': member_avatar(member) if public else None,
        'course': member.course if public else None,
    }


def _event_gallery_public(item):
    """Only the published gallery leaves the server; drafts stay private."""
    gallery = getattr(item, 'gallery', None)
    if gallery is None or gallery.status != 'published':
        return {'status': 'pending', 'photos': []}
    photos = gallery.photos
    return {
        'status': 'published',
        'photos': [
            {
                'id': photo.id,
                'url': f'/api/v1/public/events/{item.id}/gallery/photos/{photo.id}',
                'caption': photo.caption,
                'alt_text': photo.alt_text or photo.caption or f'{item.title} photograph',
            }
            for photo in photos
        ],
    }


def _event_payload(item, *, full=False):
    gallery = _event_gallery_public(item)
    return {
        'id': item.id,
        'title': item.title,
        'slug': f'event-{item.id}',
        'starts_at': _iso(item.event_date),
        'ends_at': _iso(item.effective_end()),
        'venue': item.location,
        'category': item.category,
        'cover_url': _media_url(item.image),
        'description': (item.description or '').strip() if full else plain_text(item.description, 280),
        'rsvp': _event_rsvp_state(item),
        'target_audience': item.target_audience,
        'status': item.lifecycle_status(),
        'cancelled_reason': item.cancelled_reason if item.lifecycle_status() == 'cancelled' else None,
        'organizer': _event_organizer(item),
        'gallery': gallery,
    }


def _project_year(item):
    return str(item.created_at.year) if item.created_at else None


def _project_owner(item):
    if item.member is not None and (item.member.full_name or '').strip():
        return item.member.full_name.strip()
    team = item.get_team_list()
    if team:
        return ', '.join(team)
    return 'KIUT Digital Club'


def _project_summary(item):
    return plain_text(item.description, 240)


def _project_payload(item):
    return {
        'id': item.id,
        'title': item.title,
        'summary': _project_summary(item),
        'cover_url': _media_url(item.image),
        'technologies': item.get_technologies_list(),
        'owner_display_name': _project_owner(item),
        'year': _project_year(item),
    }


def _member_public_payload(member):
    return {
        'public_slug': _member_slug(member),
        'display_name': member.full_name,
        'course': member.course,
        'year': member.year,
        'status': member.status,
        'avatar_url': profile_avatar_url(member.profile_image),
    }


def _election_payload(item):
    return {
        'id': item.id,
        'slug': re.sub(r'[^a-z0-9]+', '-', (item.title or '').lower()).strip('-') or f'election-{item.id}',
        'title': item.title,
        'term': item.term_label,
        'status': item.status,
        'phase': election_phase(item),
        'applications': {
            'open': _iso(item.application_starts_at),
            'close': _iso(item.application_ends_at),
        },
        'voting': {
            'open': _iso(item.voting_starts_at),
            'close': _iso(item.voting_ends_at),
        },
        'positions_count': item.positions.count(),
    }


def _stats_payload():
    approved = _approved_members()
    now = app_now_naive()
    return {
        'members': {
            'total': approved.count(),
            'students': approved.filter(Member.status == 'student').count(),
            'alumni': approved.filter(Member.status == 'alumni').count(),
        },
        'projects': {
            'total': Project.query.count(),
            'published': Project.query.filter(Project.is_public.is_(True)).count(),
        },
        'events': {
            'total': Event.query.count(),
            'upcoming': Event.query.filter(Event.event_date >= now).count(),
        },
        'competitions': {'total': Competition.query.count()},
        'sessions': {'total': SessionWeek.query.count()},
    }


# ---------------------------------------------------------------------------
# PU1 / PU2 — home and statistics
# ---------------------------------------------------------------------------

@api_bp.route('/public/home', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_home():
    now = app_now_naive()
    featured = (
        Project.query.filter(Project.is_public.is_(True))
        .order_by(Project.is_featured.desc(), Project.created_at.desc())
        .limit(3)
        .all()
    )
    return _cached(
        success(
            {
                'stats': _stats_payload(),
                'featured_projects': [_project_payload(item) for item in featured],
                'upcoming_events': [
                    _event_payload(item)
                    for item in Event.query.filter(
                        Event.event_date >= now, Event.target_audience == 'everyone'
                    )
                    .order_by(Event.event_date.asc())
                    .limit(3)
                    .all()
                ],
                'latest_news': [
                    _news_payload(item)
                    for item in News.query.order_by(News.published_date.desc()).limit(3).all()
                ],
                'latest_blog': [
                    _blog_payload(item)
                    for item in Blog.query.filter(Blog.is_published.is_(True))
                    .order_by(Blog.published_date.desc())
                    .limit(3)
                    .all()
                ],
            }
        )
    )


@api_bp.route('/public/stats', methods=['GET'])
@json_endpoint
@rate_limit('public_stats')
def public_stats():
    return no_store(success(_stats_payload()))


# ---------------------------------------------------------------------------
# PU3 / PU4 — news
# ---------------------------------------------------------------------------

@api_bp.route('/public/news', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_news():
    pagination = get_pagination(max_per_page=50)
    query = News.query
    q = (request.args.get('q') or '').strip()
    if q:
        like = f'%{q}%'
        query = query.filter(or_(News.title.ilike(like), News.content.ilike(like)))
    date_from = (request.args.get('from') or '').strip()
    date_to = (request.args.get('to') or '').strip()
    try:
        if date_from:
            query = query.filter(News.published_date >= datetime.fromisoformat(date_from))
        if date_to:
            query = query.filter(News.published_date <= datetime.fromisoformat(date_to))
    except ValueError:
        raise ValidationError({'date': 'Use ISO dates (YYYY-MM-DD).'})
    total = query.count()
    items = (
        query.order_by(News.published_date.desc())
        .offset(pagination['offset'])
        .limit(pagination['per_page'])
        .all()
    )
    return _cached(
        success(
            [_news_payload(item) for item in items],
            meta={
                'pagination': {
                    'page': pagination['page'],
                    'per_page': pagination['per_page'],
                    'total': total,
                }
            },
        )
    )


@api_bp.route('/public/news/<int:news_id>', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_news_detail(news_id):
    item = News.query.get(news_id)
    if item is None:
        raise ApiError('The requested resource does not exist.', status=404, code='NOT_FOUND')
    payload = _news_payload(item)
    payload['body'] = item.content or ''
    author = User.query.get(item.author_id) if item.author_id else None
    payload['author'] = {'display_name': _display_name(author)}
    return _cached(success(payload))


# ---------------------------------------------------------------------------
# PU5 / PU6 — blog
# ---------------------------------------------------------------------------

@api_bp.route('/public/blogs', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_blogs():
    pagination = get_pagination(max_per_page=50)
    query = Blog.query.filter(Blog.is_published.is_(True))
    q = (request.args.get('q') or '').strip()
    if q:
        like = f'%{q}%'
        query = query.filter(
            or_(Blog.title.ilike(like), Blog.excerpt.ilike(like), Blog.content.ilike(like))
        )
    tag = (request.args.get('tag') or '').strip()
    if tag:
        query = query.filter(Blog.tags.ilike(f'%{tag}%'))
    total = query.count()
    items = (
        query.order_by(Blog.published_date.desc())
        .offset(pagination['offset'])
        .limit(pagination['per_page'])
        .all()
    )
    return _cached(
        success(
            [_blog_payload(item) for item in items],
            meta={
                'pagination': {
                    'page': pagination['page'],
                    'per_page': pagination['per_page'],
                    'total': total,
                }
            },
        )
    )


@api_bp.route('/public/blogs/<slug>', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_blog_detail(slug):
    item = Blog.query.filter(Blog.slug == slug, Blog.is_published.is_(True)).first()
    if item is None:
        raise ApiError('The requested resource does not exist.', status=404, code='NOT_FOUND')
    # The view counter stays server-side: the client never sends a number.
    item.views = (item.views or 0) + 1
    db.session.commit()
    payload = _blog_payload(item)
    payload['body_html_sanitised'] = sanitize_html(item.content)
    return _cached(success(payload))


# ---------------------------------------------------------------------------
# PU7 / PU8 / PU9 — events
# ---------------------------------------------------------------------------

@api_bp.route('/public/events', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_events():
    pagination = get_pagination(max_per_page=50)
    now = app_now_naive()
    scope = (request.args.get('scope') or 'upcoming').strip().lower()
    query = Event.query.filter(Event.target_audience == 'everyone')
    if scope == 'past':
        # Cancelled events stay in the archive at their original date.
        query = query.filter(Event.event_date < now).order_by(Event.event_date.desc(), Event.id.desc())
    elif scope == 'upcoming':
        query = query.filter(Event.event_date >= now, Event.status != 'cancelled').order_by(
            Event.event_date.asc(), Event.id.asc()
        )
    elif scope == 'cancelled':
        query = query.filter(Event.status == 'cancelled').order_by(Event.event_date.desc())
    else:
        raise ValidationError({'scope': 'Choose upcoming, past or cancelled.'})
    category = (request.args.get('category') or '').strip()
    if category:
        query = query.filter(Event.category == category)
    total = query.count()
    items = query.offset(pagination['offset']).limit(pagination['per_page']).all()
    return _cached(
        success(
            [_event_payload(item) for item in items],
            meta={
                'pagination': {
                    'page': pagination['page'],
                    'per_page': pagination['per_page'],
                    'total': total,
                },
                'scope': scope,
            },
        )
    )


def _public_event_or_404(event_id):
    item = Event.query.get(event_id)
    if item is None or item.target_audience != 'everyone':
        raise ApiError('The requested resource does not exist.', status=404, code='NOT_FOUND')
    return item


@api_bp.route('/public/events/<int:event_id>', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_event_detail(event_id):
    item = _public_event_or_404(event_id)
    payload = _event_payload(item, full=True)
    payload.update(
        {
            'description': item.description or '',
            'requirements': [],
            'capacity': item.max_attendees,
            'registered_count': RSVP.query.filter(RSVP.event_id == item.id).count(),
        }
    )
    return _cached(success(payload))


@api_bp.route('/public/events/<int:event_id>/rsvp', methods=['POST'])
@json_endpoint
@rate_limit('public_rsvp')
def public_event_rsvp(event_id):
    item = _public_event_or_404(event_id)
    if item.event_date and item.event_date <= app_now_naive():
        return error('RSVP_CLOSED', 'Registration for this event has closed.', 409)
    payload = require_json()
    full_name = get_string(payload, 'full_name', max_length=100)
    email = get_string(payload, 'email', max_length=120)
    phone = get_string(payload, 'phone', required=False, max_length=20)
    student_id = get_string(payload, 'student_id', required=False, max_length=40)

    turnstile_token = get_string(payload, 'turnstile_token', required=True, max_length=4096)
    from app.routes.main import _verify_turnstile

    if not current_app.config.get('TURNSTILE_SITE_KEY') or not current_app.config.get(
        'TURNSTILE_SECRET_KEY'
    ):
        return error('TURNSTILE_FAILED', 'Human verification is not configured.', 400)
    if not _verify_turnstile(turnstile_token, request.remote_addr):
        return error('TURNSTILE_FAILED', 'Human verification failed. Please try again.', 400)

    if RSVP.query.filter(RSVP.event_id == item.id, RSVP.email == email).first():
        return error('ALREADY_REGISTERED', 'This email is already registered for the event.', 409)

    member = None
    if student_id:
        member = Member.query.filter(Member.member_id_number == student_id).first()

    rsvp = RSVP(
        event_id=item.id,
        member_id=member.id if member else None,
        full_name=full_name,
        email=email,
        phone=phone,
        status='pending',
    )
    db.session.add(rsvp)
    db.session.commit()
    return success({'rsvp': {'status': 'pending'}}, status=201)


# ---------------------------------------------------------------------------
# PU10 / PU11 — projects
# ---------------------------------------------------------------------------

@api_bp.route('/public/projects', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_projects():
    pagination = get_pagination(max_per_page=50)
    query = Project.query.filter(Project.is_public.is_(True))
    q = (request.args.get('q') or '').strip()
    if q:
        like = f'%{q}%'
        query = query.filter(
            or_(Project.title.ilike(like), Project.description.ilike(like), Project.technologies.ilike(like))
        )
    technology = (request.args.get('technology') or '').strip()
    if technology:
        query = query.filter(Project.technologies.ilike(f'%{technology}%'))
    year = (request.args.get('year') or '').strip()
    if year:
        try:
            query = query.filter(
                db.extract('year', Project.created_at) == int(year)
            )
        except ValueError:
            raise ValidationError({'year': 'Use a four-digit year.'})
    course = (request.args.get('course') or '').strip()
    if course:
        query = query.join(Member, Project.member_id == Member.id).filter(
            Member.course.ilike(f'%{course}%')
        )
    total = query.count()
    items = (
        query.order_by(Project.is_featured.desc(), Project.created_at.desc())
        .offset(pagination['offset'])
        .limit(pagination['per_page'])
        .all()
    )
    return _cached(
        success(
            [_project_payload(item) for item in items],
            meta={
                'pagination': {
                    'page': pagination['page'],
                    'per_page': pagination['per_page'],
                    'total': total,
                }
            },
        )
    )


@api_bp.route('/public/projects/<int:project_id>', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_project_detail(project_id):
    item = Project.query.get(project_id)
    if item is None or not item.is_public:
        raise ApiError('The requested resource does not exist.', status=404, code='NOT_FOUND')
    links = []
    if item.github_link:
        links.append({'label': 'GitHub', 'url': item.github_link})
    if item.demo_link:
        links.append({'label': 'Live demo', 'url': item.demo_link})
    return _cached(
        success(
            {
                'id': item.id,
                'title': item.title,
                'description': item.description or '',
                'cover_url': _media_url(item.image),
                'technologies': item.get_technologies_list(),
                'links': links,
                'owner_display_name': _project_owner(item),
                'created_at': _iso(item.created_at),
                'year': _project_year(item),
            }
        )
    )


# ---------------------------------------------------------------------------
# PU12 — gallery
# ---------------------------------------------------------------------------

@api_bp.route('/public/gallery', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_gallery():
    pagination = get_pagination(max_per_page=50)
    query = Gallery.query
    category = (request.args.get('category') or '').strip().lower()
    if category:
        query = query.filter(
            or_(func.lower(Gallery.type) == category, Gallery.caption.ilike(f'%{category}%'))
        )
    total = query.count()
    items = (
        query.order_by(Gallery.uploaded_at.desc())
        .offset(pagination['offset'])
        .limit(pagination['per_page'])
        .all()
    )
    return _cached(
        success(
            [
                {
                    'id': item.id,
                    'title': item.caption or '',
                    'image_url': _media_url(item.url),
                    'thumb_url': _media_url(item.url),
                    'category': item.type,
                    'captured_at': _iso(item.uploaded_at),
                }
                for item in items
            ],
            meta={
                'pagination': {
                    'page': pagination['page'],
                    'per_page': pagination['per_page'],
                    'total': total,
                }
            },
        )
    )


# ---------------------------------------------------------------------------
# PU13 / PU14 — leaders, topics
# ---------------------------------------------------------------------------

@api_bp.route('/public/leaders', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_leaders():
    items = (
        Leader.query.order_by(Leader.display_order.asc(), Leader.id.asc()).all()
    )
    payload = []
    for leader in items:
        member = leader.member
        payload.append(
            {
                'id': leader.id,
                'name': _display_name(leader.user, member),
                'position': leader.position,
                'programme': member.course if member else None,
                'year': member.year if member else None,
                'photo_url': profile_avatar_url(member.profile_image) if member else None,
                'bio': member.bio if member else None,
                'term': None,
            }
        )
    return _cached(success(payload))


@api_bp.route('/public/topics', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_topics():
    return _cached(
        success(
            {
                'topics': [
                    {
                        'id': item.id,
                        'name': item.name,
                        'slug': re.sub(r'[^a-z0-9]+', '-', (item.name or '').lower()).strip('-'),
                        'description': item.description,
                    }
                    for item in Topic.query.order_by(Topic.name.asc()).all()
                ],
                'technologies': [
                    {
                        'id': item.id,
                        'name': item.name,
                        'category': item.category,
                        'icon': item.icon,
                    }
                    for item in Technology.query.filter(Technology.is_active.is_(True))
                    .order_by(Technology.name.asc())
                    .all()
                ],
            }
        )
    )


# ---------------------------------------------------------------------------
# PU15 / PU16 — elections
# ---------------------------------------------------------------------------

@api_bp.route('/public/elections', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_elections():
    items = (
        Election.query.filter(~Election.status.in_(['draft', 'cancelled']))
        .order_by(Election.created_at.desc())
        .all()
    )
    return _cached(success([_election_payload(item) for item in items]))


@api_bp.route('/public/elections/<id_or_slug>', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_election_detail(id_or_slug):
    item = None
    if str(id_or_slug).isdigit():
        item = Election.query.get(int(id_or_slug))
    if item is None:
        wanted = str(id_or_slug).lower()
        for candidate in Election.query.filter(~Election.status.in_(['draft', 'cancelled'])).all():
            derived = re.sub(r'[^a-z0-9]+', '-', (candidate.title or '').lower()).strip('-')
            if derived == wanted:
                item = candidate
                break
    if item is None or item.status in ('draft', 'cancelled'):
        raise ApiError('The requested resource does not exist.', status=404, code='NOT_FOUND')

    payload = _election_payload(item)
    payload.update(
        {
            'description': item.description,
            'eligibility': 'Active paid membership required'
            if item.requires_paid_membership
            else 'Open to approved club members',
        }
    )
    show_candidates = item.candidates_visible()
    positions = []
    for position in item.positions.order_by(ElectionPosition.display_order.asc()).all():
        candidates = []
        if show_candidates:
            candidates = [
                {
                    'id': candidate.id,
                    'display_name': _display_name(
                        getattr(candidate.member, 'user', None), candidate.member
                    ),
                    'year': candidate.member.year if candidate.member else None,
                    'manifesto': candidate.manifesto,
                    'photo_url': _media_url(candidate.passport_image),
                }
                for candidate in position.candidates.filter_by(status='approved')
                .order_by(ElectionCandidate.submitted_at.asc())
                .all()
            ]
        positions.append(
            {
                'id': position.id,
                'title': position.title,
                'seats': position.seats_available,
                'description': position.description,
                'candidates': candidates,
            }
        )
    payload['positions'] = positions
    return _cached(success(payload))


# ---------------------------------------------------------------------------
# PU17 / PU18 — members
# ---------------------------------------------------------------------------

@api_bp.route('/public/members', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_members():
    pagination = get_pagination(max_per_page=50)
    # MD5: only public, opted-in profiles are listed.
    query = _approved_members().filter(
        Member.profile_visibility == 'public',
        Member.discoverable.is_(True),
    )
    q = (request.args.get('q') or '').strip()
    if q:
        query = query.filter(Member.full_name.ilike(f'%{q}%'))
    course = (request.args.get('course') or '').strip()
    if course:
        query = query.filter(Member.course.ilike(f'%{course}%'))
    year = (request.args.get('year') or '').strip()
    if year:
        query = query.filter(Member.year.ilike(f'%{year}%'))
    status = (request.args.get('status') or '').strip().lower()
    if status in ('student', 'alumni'):
        query = query.filter(Member.status == status)
    total = query.count()
    items = (
        query.order_by(Member.full_name.asc())
        .offset(pagination['offset'])
        .limit(pagination['per_page'])
        .all()
    )
    return _cached(
        success(
            [_member_public_payload(member) for member in items],
            meta={
                'pagination': {
                    'page': pagination['page'],
                    'per_page': pagination['per_page'],
                    'total': total,
                }
            },
        )
    )


@api_bp.route('/public/members/<public_slug>', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_member_detail(public_slug):
    member = _resolve_member_slug(public_slug)
    if member is None or member.user is None or not member.user.is_approved:
        raise ApiError('The requested resource does not exist.', status=404, code='NOT_FOUND')
    # A private profile is indistinguishable from a missing one.
    if not member.is_profile_public():
        raise ApiError('The requested resource does not exist.', status=404, code='NOT_FOUND')
    privacy = member.get_privacy()['sections']

    projects = (
        Project.query.filter(Project.member_id == member.id, Project.is_public.is_(True))
        .order_by(Project.created_at.desc())
        .all()
    )
    skills = []
    for project in projects:
        for tech in project.get_technologies_list():
            if tech and tech not in skills:
                skills.append(tech)
    achievements = []
    for member_trophy in member.member_trophies.order_by(None).all():
        trophy = Trophy.query.get(member_trophy.trophy_id)
        if trophy is not None:
            achievements.append(
                {
                    'name': trophy.name,
                    'description': trophy.description,
                    'earned_at': _iso(member_trophy.earned_at),
                }
            )
    payload = _member_public_payload(member)
    payload.update(
        {
            'joined_year': member.created_at.year if member.created_at else None,
            # Hidden sections keep their shape but carry no data.
            'bio': member.bio if privacy['bio'] else None,
            'skills': skills if privacy['skills'] else [],
            'interests': member.get_areas_list() if privacy['interests'] else [],
            'links': {
                key: value
                for key, value in {'github': member.github, 'linkedin': member.linkedin}.items()
                if value
            }
            if privacy['links']
            else {},
            'projects': [
                {
                    'id': project.id,
                    'title': project.title,
                    'summary': _project_summary(project),
                    'technologies': project.get_technologies_list(),
                    'cover_url': _media_url(project.image),
                    'year': _project_year(project),
                }
                for project in projects
            ]
            if privacy['projects']
            else [],
            'achievements': achievements if privacy['achievements'] else [],
            'learning': {},
        }
    )
    return _cached(success(payload))


# ---------------------------------------------------------------------------
# PU19 — digital ID verification
# ---------------------------------------------------------------------------

@api_bp.route('/public/verify-id/<member_number>', methods=['GET'])
@json_endpoint
@rate_limit('verify_id')
def public_verify_id(member_number):
    member = Member.query.filter(Member.member_id_number == member_number).first()
    if member is None or member.user is None or not member.user.is_approved:
        return no_store(success({'valid': False}))

    latest_payment = member.get_latest_payment()
    return no_store(
        success(
            {
                'valid': True,
                'member': {
                    'display_name': member.full_name,
                    'avatar': member_avatar(member),
                    'course': member.course,
                    'year': member.year,
                    'status': member.status,
                    'member_since': _iso(member.created_at),
                    'id_valid_until': _iso(latest_payment.end_date) if latest_payment else None,
                },
            }
        )
    )


# ---------------------------------------------------------------------------
# PU20 / PU23 — contact and site identity
# ---------------------------------------------------------------------------

DEFAULT_ADDRESS = [
    'Kampala International University in Tanzania',
    'Kampala Road No. 2, Off Nyerere Road',
    'Gongo la Mboto, Dar es Salaam, Tanzania',
]


def _setting(key, default=''):
    try:
        value = SystemSettings.get_setting(key, default)
    except Exception:
        current_app.logger.debug('setting %s unavailable', key, exc_info=True)
        return default
    return value if value is not None else default


@api_bp.route('/public/contact', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_contact():
    address = _setting('contact_address', '') or DEFAULT_ADDRESS
    if isinstance(address, str):
        address = [line.strip() for line in address.splitlines() if line.strip()]
    return _cached(
        success(
            {
                'address': address,
                'phone': _setting('contact_phone', '+255 716 153 399'),
                'email': _setting('contact_email', 'digitalclub@kiut.ac.tz'),
                'hours': _setting('contact_hours', 'Monday–Friday, 9:00 AM – 5:00 PM'),
                'social': {
                    'facebook': _setting('social_facebook', ''),
                    'twitter': _setting('social_twitter', ''),
                    'instagram': _setting('social_instagram', ''),
                    'linkedin': _setting('social_linkedin', ''),
                    'github': _setting('social_github', ''),
                },
                'meeting_times': _setting('meeting_times', ''),
            }
        )
    )


@api_bp.route('/public/site', methods=['GET'])
@json_endpoint
@rate_limit('public_read')
def public_site():
    return _cached(
        success(
            {
                'club_name': _setting('club_name', 'KIUT Digital Club'),
                'tagline': _setting(
                    'club_tagline',
                    'Empowering students through technology and innovation at Kampala International University in Tanzania.',
                ),
                'social': {
                    'facebook': _setting('social_facebook', ''),
                    'twitter': _setting('social_twitter', ''),
                    'instagram': _setting('social_instagram', ''),
                    'linkedin': _setting('social_linkedin', ''),
                    'github': _setting('social_github', ''),
                },
                'feature_flags': {
                    'newsletter': True,
                    'public_rsvp': True,
                    'elections': Election.query.filter(
                        ~Election.status.in_(['draft', 'cancelled'])
                    ).count()
                    > 0,
                    'public_profiles': True,
                },
            }
        )
    )


# ---------------------------------------------------------------------------
# PU21 — newsletter
# ---------------------------------------------------------------------------

@api_bp.route('/public/newsletter/subscribe', methods=['POST'])
@json_endpoint
@rate_limit('public_newsletter')
def public_newsletter_subscribe():
    payload = require_json()
    email = get_string(payload, 'email', max_length=120)
    get_string(payload, 'name', required=False, max_length=100)
    if '@' not in email or '.' not in email.split('@')[-1]:
        raise ValidationError({'email': 'Enter a valid email address.'})
    if Newsletter.query.filter(Newsletter.email == email).first():
        return error('ALREADY_SUBSCRIBED', 'This email is already subscribed.', 409)
    db.session.add(Newsletter(email=email))
    db.session.commit()
    return success({'subscribed': True}, status=201)


# ---------------------------------------------------------------------------
# PU22 — search
# ---------------------------------------------------------------------------

@api_bp.route('/public/search', methods=['GET'])
@json_endpoint
@rate_limit('public_search')
def public_search():
    q = (request.args.get('q') or '').strip()
    if len(q) < 2:
        return error('QUERY_TOO_SHORT', 'Enter at least two characters to search.', 422)
    raw_types = (request.args.get('types') or '').strip()
    requested = [part.strip() for part in raw_types.split(',') if part.strip()] or list(SEARCH_TYPES)
    requested = [part for part in requested if part in SEARCH_TYPES]
    if not requested:
        raise ValidationError({'types': f'Choose from {", ".join(SEARCH_TYPES)}.'})
    try:
        limit = min(max(int(request.args.get('limit', '5')), 1), 20)
    except ValueError:
        raise ValidationError({'limit': 'Use an integer between 1 and 20.'})

    like = f'%{q}%'
    results = {kind: [] for kind in requested}

    if 'news' in requested:
        for item in (
            News.query.filter(or_(News.title.ilike(like), News.content.ilike(like)))
            .order_by(News.published_date.desc())
            .limit(limit)
            .all()
        ):
            results['news'].append(
                {'type': 'news', 'id': item.id, 'title': item.title, 'url': f'/news/{item.id}'}
            )
    if 'blogs' in requested:
        for item in (
            Blog.query.filter(
                Blog.is_published.is_(True),
                or_(Blog.title.ilike(like), Blog.excerpt.ilike(like), Blog.content.ilike(like)),
            )
            .order_by(Blog.published_date.desc())
            .limit(limit)
            .all()
        ):
            results['blogs'].append(
                {'type': 'blogs', 'id': item.id, 'title': item.title, 'url': f'/blogs/{item.slug}'}
            )
    if 'events' in requested:
        for item in (
            Event.query.filter(
                Event.target_audience == 'everyone',
                or_(Event.title.ilike(like), Event.description.ilike(like)),
            )
            .order_by(Event.event_date.desc())
            .limit(limit)
            .all()
        ):
            results['events'].append(
                {
                    'type': 'events',
                    'id': item.id,
                    'title': item.title,
                    'url': f'/events/{item.id}/rsvp',
                }
            )
    if 'projects' in requested:
        for item in (
            Project.query.filter(
                Project.is_public.is_(True),
                or_(
                    Project.title.ilike(like),
                    Project.description.ilike(like),
                    Project.technologies.ilike(like),
                ),
            )
            .order_by(Project.created_at.desc())
            .limit(limit)
            .all()
        ):
            results['projects'].append(
                {
                    'type': 'projects',
                    'id': item.id,
                    'title': item.title,
                    'url': f'/projects#{item.id}',
                }
            )
    if 'members' in requested:
        for member in (
            _approved_members()
            .filter(
                Member.profile_visibility == 'public',
                Member.discoverable.is_(True),
            )
            .filter(Member.full_name.ilike(like))
            .order_by(Member.full_name.asc())
            .limit(limit)
            .all()
        ):
            results['members'].append(
                {
                    'type': 'members',
                    'id': member.id,
                    'title': member.full_name,
                    'url': f'/members/{_member_slug(member)}',
                    'display_name': member.full_name,
                    'course': member.course,
                    'year': member.year,
                    'status': member.status,
                    'avatar_url': profile_avatar_url(member.profile_image),
                    'avatar': member_avatar(member),
                }
            )

    return _cached(success({'query': q, 'results': results}))
