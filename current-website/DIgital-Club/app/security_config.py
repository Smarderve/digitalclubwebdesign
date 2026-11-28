"""Configuration guards and environment resolution.

Kept separate from ``create_app`` so the fail-closed rules are unit-testable
without booting the whole application. Nothing here prints or logs a secret
value.
"""

import os
from urllib.parse import urlparse

DEV_FALLBACK_SECRET = 'dev-secret-key-change-in-production'

_DEVELOPMENT_NAMES = {'development', 'dev', 'local'}
_TRUE_VALUES = {'1', 'true', 'yes', 'on'}
_FALSE_VALUES = {'0', 'false', 'no', 'off'}


def is_development(environ=None):
    """True only when the environment explicitly says it is development."""
    env = environ if environ is not None else os.environ
    value = (env.get('FLASK_ENV') or env.get('APP_ENV') or '').strip().lower()
    return value in _DEVELOPMENT_NAMES


def resolve_secret_key(environ=None):
    """Return the signing key, or refuse to start with no real key.

    Outside an explicit development environment a missing ``SECRET_KEY`` is a
    hard error: sessions, CSRF tokens and password-reset links would otherwise be
    signed with a publicly known string.
    """
    env = environ if environ is not None else os.environ
    secret = (env.get('SECRET_KEY') or '').strip()
    if secret:
        return secret
    if not is_development(env):
        raise RuntimeError(
            'SECRET_KEY is not configured. Refusing to start outside development '
            'because session cookies, CSRF tokens and password-reset links would '
            'be signed with a publicly known fallback. Set SECRET_KEY in the '
            'environment, or set FLASK_ENV=development for local work.'
        )
    return DEV_FALLBACK_SECRET


def env_bool(name, default, environ=None):
    env = environ if environ is not None else os.environ
    raw = (env.get(name) or '').strip().lower()
    if raw in _TRUE_VALUES:
        return True
    if raw in _FALSE_VALUES:
        return False
    return bool(default)


def resolve_cookie_secure(environ=None):
    """HTTPS-only session cookie by default outside development.

    Local development is plain HTTP on loopback, so the default there is off; the
    value can always be overridden explicitly with ``SESSION_COOKIE_SECURE``.
    """
    env = environ if environ is not None else os.environ
    raw = (env.get('SESSION_COOKIE_SECURE') or '').strip().lower()
    if raw in _TRUE_VALUES:
        return True
    if raw in _FALSE_VALUES:
        return False
    return not is_development(env)


def resolve_allowed_origins(environ=None):
    """Extra origins allowed to POST to this app, as a set of ``host:port``.

    Same-host requests are always allowed; this list exists only for setups where
    a trusted front-end origin differs from the app host (for example a Vite dev
    server talking to Flask without a proxy). Empty by default.
    """
    env = environ if environ is not None else os.environ
    raw = env.get('APP_ALLOWED_ORIGINS') or ''
    origins = set()
    for item in raw.split(','):
        item = item.strip()
        if not item:
            continue
        netloc = urlparse(item).netloc or item
        origins.add(netloc.lower())
    return origins
