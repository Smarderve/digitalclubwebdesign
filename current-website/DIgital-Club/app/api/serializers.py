"""Small serialisation helpers shared by API modules.

These started as private helpers in :mod:`app.api.member`. They are lifted here
instead of imported across modules so a second surface can reuse them without
depending on another module's private names.
"""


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
