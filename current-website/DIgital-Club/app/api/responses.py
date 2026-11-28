"""JSON envelope, request identifiers and cache headers for the API.

Success shape::

    {"data": ..., "meta": {"request_id": "..."}}

Error shape::

    {"error": {"code": "...", "message": "...", "details": {...}},
     "meta": {"request_id": "..."}}

The same envelope is used for every status, so a client never has to guess
whether a body is data or an error. ``request_id`` is generated per request and
echoed in the ``X-Request-ID`` response header, which is what makes a user
report traceable in server logs without exposing internals to the client.
"""

import uuid

from flask import g, jsonify

REQUEST_ID_HEADER = 'X-Request-ID'


def get_request_id():
    """Return the request id, creating it on first use."""
    request_id = getattr(g, 'request_id', None)
    if not request_id:
        request_id = uuid.uuid4().hex[:16]
        g.request_id = request_id
    return request_id


def _meta(extra=None):
    meta = {'request_id': get_request_id()}
    if extra:
        meta.update(extra)
    return meta


def _apply_headers(response, headers):
    for name, value in (headers or {}).items():
        response.headers[name] = value
    return response


def success(data=None, status=200, meta=None, headers=None):
    """Return a success envelope. ``data`` may be any JSON-serialisable value."""
    response = jsonify({'data': data, 'meta': _meta(meta)})
    response.status_code = status
    return _apply_headers(response, headers)


def error(code, message, status=400, details=None, headers=None):
    """Return an error envelope.

    ``message`` must be safe to show to a client: no exception text, no SQL, no
    file paths and no configuration values.
    """
    body = {'error': {'code': code, 'message': message}, 'meta': _meta()}
    if details:
        body['error']['details'] = details
    response = jsonify(body)
    response.status_code = status
    return _apply_headers(response, headers)


def no_store(response):
    """Mark a response as non-cacheable (personalised or session-bound data)."""
    response.headers['Cache-Control'] = 'no-store'
    response.headers['Pragma'] = 'no-cache'
    return response
