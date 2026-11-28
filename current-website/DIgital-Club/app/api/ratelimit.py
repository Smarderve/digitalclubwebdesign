"""Process-local rate limiting for the JSON API.

Design notes:

* Keyed by the authenticated user id when a session exists, otherwise by the
  client address. This keeps a shared campus NAT from locking out every student
  behind one IP once they are signed in (see R15/D15 in the audit).
* Limits are read from ``current_app.config['API_RATE_LIMITS']`` at request time,
  so a test or deployment can tune them without touching this module.
* State is in memory and therefore per process. With multiple Gunicorn workers
  the effective limit is per worker; a shared store (Redis) is required before
  running more than one worker in production. Recorded as R19.
"""

import threading
import time
from functools import wraps

from flask import current_app, request
from flask_login import current_user

from app.api.responses import error

_buckets = {}
_lock = threading.Lock()
_MAX_BUCKETS = 20000


def reset_rate_limits():
    """Clear all counters. Used by tests; harmless elsewhere."""
    with _lock:
        _buckets.clear()


def _identity():
    if current_user.is_authenticated:
        return f'user:{current_user.id}'
    return f"ip:{request.remote_addr or 'unknown'}"


def _limits(name):
    table = current_app.config.get('API_RATE_LIMITS') or {}
    return tuple(table.get(name) or table.get('default') or (60, 60))


def rate_limit(name):
    """Allow ``limit`` requests per ``window`` seconds for the named bucket."""

    def decorator(view):
        @wraps(view)
        def wrapper(*args, **kwargs):
            if not current_app.config.get('RATELIMIT_ENABLED', True):
                return view(*args, **kwargs)

            limit, window = _limits(name)
            now = time.monotonic()
            key = f'{name}:{_identity()}'

            with _lock:
                stamps = [t for t in _buckets.get(key, ()) if now - t < window]
                if len(stamps) >= limit:
                    retry_after = max(1, int(window - (now - stamps[0])) + 1)
                    _buckets[key] = stamps
                    limited = True
                else:
                    stamps.append(now)
                    _buckets[key] = stamps
                    limited = False
                    if len(_buckets) > _MAX_BUCKETS:
                        _buckets.clear()
                        _buckets[key] = stamps

            if limited:
                response = error(
                    'RATE_LIMITED',
                    'Too many requests. Please try again later.',
                    429,
                    {'retry_after': retry_after},
                )
                response.headers['Retry-After'] = str(retry_after)
                return response
            return view(*args, **kwargs)

        return wrapper

    return decorator
