"""Request validation helpers shared by API views.

All failures raise :class:`ValidationError`, which becomes a ``422`` envelope
with a ``details`` map of field -> message. Messages describe the expected input,
never the server state.
"""

from flask import request

from app.api.errors import ApiError


class ValidationError(ApiError):
    status = 422
    code = 'VALIDATION_ERROR'
    message = 'The submitted data is invalid.'

    def __init__(self, details=None, message=None):
        super().__init__(message=message, details=details or {})


def require_json():
    """Return the JSON body as a dict, or raise a safe 4xx error."""
    if not request.is_json:
        raise ApiError(
            'This endpoint expects a JSON request body.',
            status=415,
            code='UNSUPPORTED_MEDIA_TYPE',
        )
    payload = request.get_json(silent=True)
    if payload is None:
        raise ApiError('The JSON body could not be parsed.', status=400, code='BAD_REQUEST')
    if not isinstance(payload, dict):
        raise ValidationError({'body': 'Expected a JSON object.'})
    return payload


def get_optional_json():
    """Return a JSON object body, or an empty dict when no body was sent."""
    if not request.is_json:
        return {}
    payload = request.get_json(silent=True)
    if payload is None:
        return {}
    if not isinstance(payload, dict):
        raise ValidationError({'body': 'Expected a JSON object.'})
    return payload


def get_string(payload, field, required=True, max_length=255, strip=True):
    """Read a string field with length limits."""
    value = payload.get(field)
    if value is None or (isinstance(value, str) and not value.strip()):
        if required:
            raise ValidationError({field: 'This field is required.'})
        return None
    if not isinstance(value, str):
        raise ValidationError({field: 'Expected a string.'})
    if strip:
        value = value.strip()
    if len(value) > max_length:
        raise ValidationError({field: f'Must be at most {max_length} characters.'})
    return value


def get_int(payload, field, required=True, minimum=None, maximum=None):
    value = payload.get(field)
    if value is None or value == '':
        if required:
            raise ValidationError({field: 'This field is required.'})
        return None
    if isinstance(value, bool):
        raise ValidationError({field: 'Expected an integer.'})
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        raise ValidationError({field: 'Expected an integer.'})
    if minimum is not None and parsed < minimum:
        raise ValidationError({field: f'Must be at least {minimum}.'})
    if maximum is not None and parsed > maximum:
        raise ValidationError({field: f'Must be at most {maximum}.'})
    return parsed


def get_bool(payload, field, default=None):
    value = payload.get(field, default)
    if value is None:
        return None
    if isinstance(value, bool):
        return value
    if isinstance(value, str) and value.lower() in ('true', 'false', '1', '0'):
        return value.lower() in ('true', '1')
    if isinstance(value, int) and value in (0, 1):
        return bool(value)
    raise ValidationError({field: 'Expected a boolean.'})


def get_pagination(max_per_page=100, default_per_page=20):
    """Read ``page``/``per_page`` query parameters with hard limits."""
    raw_page = request.args.get('page', '1')
    raw_per_page = request.args.get('per_page', str(default_per_page))
    try:
        page = int(raw_page)
        per_page = int(raw_per_page)
    except (TypeError, ValueError):
        raise ValidationError({'pagination': 'page and per_page must be integers.'})
    if page < 1:
        raise ValidationError({'page': 'Must be 1 or greater.'})
    if per_page < 1 or per_page > max_per_page:
        raise ValidationError({'per_page': f'Must be between 1 and {max_per_page}.'})
    return {'page': page, 'per_page': per_page, 'offset': (page - 1) * per_page}
