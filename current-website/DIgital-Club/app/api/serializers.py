"""Small serialisation helpers shared by API modules.

These started as private helpers in :mod:`app.api.member`. They are lifted here
instead of imported across modules so a second surface can reuse them without
depending on another module's private names.
"""

from app.services.avatars import (
    AVATAR_ICONS,
    AVATAR_THEMES,
    default_avatar_theme,
    default_avatar_variant,
)


def iso(value):
    """ISO-8601 text for a datetime/date, or ``None``."""
    if value is None:
        return None
    if hasattr(value, 'isoformat'):
        return value.isoformat()
    return str(value)


def media_url(value):
    """Public URL for a stored upload path, or ``None``."""
    if not value:
        return None
    value = str(value).strip()
    if not value:
        return None
    if value.startswith(('http://', 'https://', '/static/', '/')):
        return value
    return '/static/uploads/' + value.lstrip('/')


def profile_avatar_url(value):
    """Public URL for a member photograph.

    Member photographs are stored as a bare filename inside ``uploads/profiles``
    (the HTML templates add that prefix themselves), while other media helpers
    resolve to ``uploads``. Keeping this mapping here means every API surface
    points at the real file instead of the uploads root.
    """
    if not value:
        return None
    value = str(value).strip()
    if not value:
        return None
    if value.startswith(('http://', 'https://', '/static/', '/')):
        return value
    name = value.replace(chr(92), '/').split('/')[-1]
    return '/static/uploads/profiles/' + name



# ---------------------------------------------------------------------------
# Member avatars
# ---------------------------------------------------------------------------

def resolve_avatar(member):
    """The one avatar-resolution rule used by every API payload.

    Priority: uploaded photograph, chosen icon, gender default, neutral
    default. The member's gender value itself is never serialised.
    """
    if member is None:
        return None
    theme = member.avatar_theme if member.avatar_theme in AVATAR_THEMES else default_avatar_theme(member)
    if member.profile_image:
        return {
            'kind': 'photo',
            'url': profile_avatar_url(member.profile_image),
            'icon': None,
            'variant': None,
            'theme': theme,
        }
    icon = member.avatar_icon if member.avatar_icon in AVATAR_ICONS else None
    if icon:
        return {
            'kind': 'icon',
            'url': None,
            'icon': icon,
            'variant': None,
            'theme': theme,
        }
    return {
        'kind': 'default',
        'url': None,
        'icon': None,
        'variant': default_avatar_variant(member),
        'theme': theme,
    }


def member_avatar(member):
    return resolve_avatar(member)


def pagination_meta(paging, total):
    """The ``meta.pagination`` block used by list endpoints."""
    per_page = paging['per_page']
    pages = (total + per_page - 1) // per_page if total else 0
    return {
        'page': paging['page'],
        'per_page': per_page,
        'total': total,
        'pages': pages,
    }
