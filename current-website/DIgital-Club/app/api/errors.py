"""API error handling.

Two rules the rest of the API depends on:

1. Every error returned under ``/api/`` uses the envelope from
   :mod:`app.api.responses`, including routing errors (404/405) and 500s.
2. An unexpected exception never reaches the client as a traceback, SQL error or
   database detail. It is logged server-side with the request id; the client gets
   a fixed message.

HTML pages keep their existing behaviour: the global handlers below only take
over for ``/api/`` paths and re-dispatch everything else to Flask.
"""

from functools import wraps

from flask import current_app, request
from werkzeug.exceptions import HTTPException

from app.api.responses import error

DEFAULT_MESSAGES = {
    400: ('BAD_REQUEST', 'The request could not be understood.'),
    401: ('AUTH_REQUIRED', 'Authentication is required.'),
    403: ('FORBIDDEN', 'You do not have permission to perform this action.'),
    404: ('NOT_FOUND', 'The requested resource does not exist.'),
    405: ('METHOD_NOT_ALLOWED', 'That method is not allowed for this resource.'),
    409: ('CONFLICT', 'The request conflicts with the current state.'),
    413: ('PAYLOAD_TOO_LARGE', 'The request payload is too large.'),
    415: ('UNSUPPORTED_MEDIA_TYPE', 'Unsupported request content type.'),
    422: ('VALIDATION_ERROR', 'The submitted data is invalid.'),
    429: ('RATE_LIMITED', 'Too many requests. Please try again later.'),
    500: ('INTERNAL_ERROR', 'An internal error occurred.'),
    503: ('SERVICE_UNAVAILABLE', 'The service is temporarily unavailable.'),
}


class ApiError(Exception):
    """A deliberate, client-safe API failure."""

    status = 400
    code = 'BAD_REQUEST'
    message = 'The request could not be understood.'

    def __init__(self, message=None, status=None, code=None, details=None):
        super().__init__(message or self.message)
        if message:
            self.message = message
        if status:
            self.status = status
        if code:
            self.code = code
        self.details = details

    def to_response(self):
        return error(self.code, self.message, self.status, self.details)


def is_api_request():
    return request.path.startswith('/api/')


def http_error_response(exc):
    """Map an HTTPException to the API envelope without leaking its detail."""
    status = exc.code or 500
    code, message = DEFAULT_MESSAGES.get(status, ('HTTP_ERROR', 'The request failed.'))
    return error(code, message, status)


def register_api_error_handlers(app):
    """Register JSON error handling for API paths on the given app.

    Nothing here changes HTML responses: handlers return the original exception
    for non-API paths so Flask renders its normal page (or the existing 404
    redirect).
    """

    @app.errorhandler(ApiError)
    def handle_api_error(exc):  # pragma: no cover - exercised via endpoints
        return exc.to_response()

    @app.errorhandler(HTTPException)
    def handle_http_exception(exc):
        if not is_api_request():
            return exc
        return http_error_response(exc)

    return app


def json_endpoint(view):
    """Wrap an API view so unexpected failures become a safe JSON 500.

    The exception is logged with the request id; the response contains no
    traceback, query, parameter or database information.
    """

    @wraps(view)
    def wrapper(*args, **kwargs):
        try:
            return view(*args, **kwargs)
        except ApiError:
            raise
        except HTTPException:
            raise
        except Exception:
            current_app.logger.exception(
                'Unhandled API exception (request_id=%s, %s %s)',
                getattr(request, 'request_id', ''),
                request.method,
                request.path,
            )
            return error(*DEFAULT_MESSAGES[500], status=500)

    return wrapper
