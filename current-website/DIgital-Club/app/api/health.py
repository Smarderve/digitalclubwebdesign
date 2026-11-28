"""API health and diagnostics.

``/health`` is a liveness check with no database access, so a probe cannot be
taken down by a slow database. ``/ready`` checks database connectivity.
``/diagnostics`` is admin-only and returns booleans and labels only — never a
secret, connection string, exception or row of data.
"""

from flask import current_app
from flask_login import current_user
from sqlalchemy import text

from app import db
from app.api import api_bp
from app.api.auth import api_role_required
from app.api.errors import json_endpoint
from app.api.ratelimit import rate_limit
from app.api.responses import error, success


@api_bp.route('/health', methods=['GET'])
@json_endpoint
@rate_limit('health')
def health():
    return success(
        {
            'status': 'ok',
            'service': 'digital-club-api',
            'api_version': 'v1',
        }
    )


@api_bp.route('/ready', methods=['GET'])
@json_endpoint
@rate_limit('ready')
def ready():
    try:
        db.session.execute(text('SELECT 1'))
    except Exception:
        current_app.logger.exception('API readiness check failed')
        return error('SERVICE_UNAVAILABLE', 'The service is not ready.', 503)
    finally:
        db.session.rollback()
    return success({'status': 'ready', 'database': True})


@api_bp.route('/diagnostics', methods=['GET'])
@json_endpoint
@rate_limit('diagnostics')
@api_role_required('admin')
def diagnostics():
    try:
        dialect = db.engine.dialect.name
        db.session.execute(text('SELECT 1'))
        database_connected = True
    except Exception:
        current_app.logger.exception('API diagnostics database check failed')
        dialect = 'unknown'
        database_connected = False
    finally:
        try:
            db.session.rollback()
        except Exception:
            pass

    return success(
        {
            'environment': current_app.config.get('ENVIRONMENT', 'unknown'),
            'authentication': 'flask-login-session',
            'csrf': {
                'enabled': bool(current_app.config.get('WTF_CSRF_ENABLED', True)),
                'header': 'X-CSRF-Token',
            },
            'rate_limiting': {
                'enabled': bool(current_app.config.get('RATELIMIT_ENABLED', True)),
                'backend': 'process-local',
            },
            'turnstile': {
                'configured': bool(
                    current_app.config.get('TURNSTILE_SITE_KEY')
                    and current_app.config.get('TURNSTILE_SECRET_KEY')
                ),
            },
            'secret_key_configured': bool(current_app.config.get('SECRET_KEY')),
            'database': {'connected': database_connected, 'dialect': dialect},
            'viewer_role': current_user.role,
        }
    )
