"""API authentication, role enforcement and the CSRF handshake.

Authentication is the existing Flask-Login cookie session. There is no second
identity store, no JWT and no token that the browser stores: the decorators below
read ``current_user``, which Flask-Login already populates from the session on
every request. Authorisation is always decided on the server; a React route
guard is presentation only and is never trusted.
"""

from functools import wraps

from flask import request
from flask_login import current_user
from flask_wtf.csrf import generate_csrf

from app.api import api_bp
from app.api.errors import json_endpoint
from app.api.ratelimit import rate_limit
from app.api.responses import no_store, success

ROLE_ADMIN = 'admin'
ROLE_MEMBER = 'student'


def _effective_role(user):
    """Return the role used for access decisions.

    The legacy ``quizmaster`` account type is folded back to ``student`` so the
    member area and member-level APIs remain reachable for those accounts after
    the quizmaster role is removed.
    """
    role = getattr(user, 'role', None)
    return 'student' if role == 'quizmaster' else role


def api_login_required(view):
    """Return 401 unless a session user is present and the account is active."""

    @wraps(view)
    def wrapper(*args, **kwargs):
        if not current_user.is_authenticated:
            from app.api.responses import error

            return error('AUTH_REQUIRED', 'Authentication is required.', 401)
        if not getattr(current_user, 'is_active_account', True):
            from app.api.responses import error

            return error('ACCOUNT_INACTIVE', 'This account is not active.', 403)
        return view(*args, **kwargs)

    return wrapper


def api_role_required(*roles):
    """Return 401 when anonymous, 403 when the role is not allowed.

    Legacy ``quizmaster`` accounts are treated as ``student`` here so they
    continue to reach member-level endpoints after the quizmaster role is
    removed; every write endpoint still enforces its own, more specific rules.
    """

    allowed = tuple(roles)

    def decorator(view):
        @wraps(view)
        def wrapper(*args, **kwargs):
            from app.api.responses import error

            if not current_user.is_authenticated:
                return error('AUTH_REQUIRED', 'Authentication is required.', 401)
            if not getattr(current_user, 'is_active_account', True):
                return error('ACCOUNT_INACTIVE', 'This account is not active.', 403)
            if _effective_role(current_user) not in allowed:
                return error(
                    'FORBIDDEN',
                    'You do not have permission to perform this action.',
                    403,
                )
            return view(*args, **kwargs)

        return wrapper

    return decorator


@api_bp.route('/auth/csrf', methods=['GET'])
@json_endpoint
@rate_limit('csrf')
def get_csrf_token():
    """Issue the session-bound CSRF token.

    Safe to call while signed out: login and registration are themselves
    CSRF-protected, so the client must obtain a token before posting them.
    The token is bound to the session and must be sent back in the
    ``X-CSRF-Token`` header (or the ``csrf_token`` form field).
    """
    response = success({'csrf_token': generate_csrf()})
    return no_store(response)


@api_bp.route('/auth/csrf/verify', methods=['POST'])
@json_endpoint
@rate_limit('csrf_verify')
def verify_csrf_token():
    """Confirm the CSRF handshake: reaching this view means the token was valid.

    This endpoint exists so clients and tests can prove that token issuance,
    header handling and rejection all work before any real mutation endpoint
    exists. It changes no state.
    """
    return success({'valid': True, 'method': request.method})
