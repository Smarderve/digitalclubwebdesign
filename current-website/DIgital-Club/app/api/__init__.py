"""Versioned JSON API foundation (``/api/v1``).

The API lives beside the existing Jinja blueprints and never replaces them.
Every view in this package returns the envelope built in :mod:`app.api.responses`
and is wrapped by the decorators in :mod:`app.api.errors`,
:mod:`app.api.auth` and :mod:`app.api.ratelimit`.
"""

from flask import Blueprint

api_bp = Blueprint('api_v1', __name__, url_prefix='/api/v1')

# Imported for their side effect: each module registers its routes on api_bp.
from app.api import accounts as _accounts  # noqa: E402,F401
from app.api import admin as _admin  # noqa: E402,F401
from app.api import event_galleries as _event_galleries  # noqa: E402,F401
from app.api import finance as _finance  # noqa: E402,F401
from app.api import judging as _judging  # noqa: E402,F401
from app.api import leadership as _leadership  # noqa: E402,F401
from app.api import social as _social  # noqa: E402,F401
from app.api import auth as _auth  # noqa: E402,F401
from app.api import health as _health  # noqa: E402,F401
from app.api import me as _me  # noqa: E402,F401
from app.api import member as _member  # noqa: E402,F401
from app.api import public as _public  # noqa: E402,F401

__all__ = ['api_bp']
