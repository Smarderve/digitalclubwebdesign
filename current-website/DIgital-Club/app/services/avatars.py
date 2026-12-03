"""Avatar identity options shared by registration, profile and serializers.

Only identifiers live here. The actual illustrations are part of the shared
frontend Avatar component, so the API never serves arbitrary asset paths.
"""

GENDERS = ('male', 'female', 'rather_not_say')

AVATAR_ICONS = (
    'developer',
    'geometric',
    'line',
    'minimal',
    'circuit',
    'analyst',
    'builder',
    'creator',
    'mentor',
    'community',
)

AVATAR_THEMES = (
    'forest',
    'jade',
    'slate',
    'ocean',
    'teal',
    'clay',
    'indigo',
    'stone',
)

DEFAULT_AVATAR_VARIANTS = ('male', 'female', 'neutral')


def normalize_gender(value):
    """Return a supported gender value; ``None`` means "not specified"."""
    if value is None:
        return None
    text = str(value).strip().lower()
    if not text:
        return None
    if text not in GENDERS:
        raise ValueError('Choose Male, Female or Rather not say.')
    return text


def normalize_avatar_icon(value):
    """Return a supported icon id, or ``None`` for the gender-based default."""
    if value is None:
        return None
    text = str(value).strip().lower()
    if not text:
        return None
    if text not in AVATAR_ICONS:
        raise ValueError('Choose one of the available profile icons.')
    return text


def normalize_avatar_theme(value):
    """Return a supported palette id, or ``None`` to use the stable default."""
    if value is None:
        return None
    text = str(value).strip().lower()
    if not text:
        return None
    if text not in AVATAR_THEMES:
        raise ValueError('Choose one of the available avatar colours.')
    return text


def default_avatar_theme(member):
    """The stable palette for a member who has not chosen one.

    Derived from the row id, so the same member keeps the same colour across
    requests; it is never randomised per render.
    """
    seed = member.id or getattr(member, 'user_id', 0) or 0
    return AVATAR_THEMES[int(seed) % len(AVATAR_THEMES)]


def default_avatar_variant(member):
    """Male/female default illustration, or neutral when unspecified."""
    if getattr(member, 'gender', None) == 'male':
        return 'male'
    if getattr(member, 'gender', None) == 'female':
        return 'female'
    return 'neutral'


__all__ = [
    'AVATAR_ICONS',
    'AVATAR_THEMES',
    'DEFAULT_AVATAR_VARIANTS',
    'GENDERS',
    'default_avatar_theme',
    'default_avatar_variant',
    'normalize_avatar_icon',
    'normalize_avatar_theme',
    'normalize_gender',
]
