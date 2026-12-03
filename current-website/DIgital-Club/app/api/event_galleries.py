"""Event photograph tasks, submission and review.

The gallery workflow is separate from the event lifecycle: an event is completed
by its dates, while its gallery moves through submission and review states here.
Draft files are served only through permission-gated routes; the public route
releases a file only after the gallery has been published.
"""

import json
import os

from flask import current_app, request, send_file
from flask_login import current_user

from app import db
from app.api import api_bp
from app.api.errors import ApiError, json_endpoint
from app.api.responses import no_store, success
from app.api.serializers import iso
from app.api.validation import get_int, get_optional_json, get_string, require_json
from app.leadership import api_permission_required
from app.models import Event, EventGallery, EventPhoto
from app.services.event_galleries import (
    AWAITING_REVIEW,
    CHANGES_REQUESTED,
    MAX_PHOTOS_PER_EVENT,
    PUBLISHED,
    GalleryError,
    add_photos,
    completed_events_needing_tasks,
    ensure_task,
    gallery_payload,
    is_overdue,
    photo_path,
    remove_photo,
    resolve_no_photos,
    review_gallery,
    status_label,
    submit_for_review,
    update_photo,
)

EVENTS_MANAGE = api_permission_required('content.events.manage')
GALLERY_REVIEW = api_permission_required('content.gallery.manage')


def _error(error):
    raise ApiError(error.message, status=error.status, code=error.code)


def _event_or_404(event_id):
    event = Event.query.get(event_id)
    if event is None:
        raise ApiError('That event does not exist.', status=404, code='NOT_FOUND')
    return event


def _admin_photo_url(event, photo):
    return f'/api/v1/admin/events/{event.id}/gallery/photos/{photo.id}/file'


def _event_row(event):
    return {
        'id': event.id,
        'title': event.title,
        'starts_at': iso(event.event_date),
        'ends_at': iso(event.effective_end()),
        'venue': event.location,
        'category': event.category,
        'status': event.lifecycle_status(),
    }


def _task_payload(event, gallery):
    return {
        'event': _event_row(event),
        'gallery': {
            'status': gallery.status if gallery else 'not_due',
            'status_label': status_label(gallery.status if gallery else 'not_due'),
            'photo_count': gallery.photos.count() if gallery else 0,
            'overdue': is_overdue(event, gallery) if gallery else False,
            'submitted_at': iso(gallery.submitted_at) if gallery else None,
        },
        'manage_path': f'/admin/events/{event.id}/gallery',
    }


def _gallery_response(event, gallery, *, status=200):
    payload = gallery_payload(
        event,
        gallery,
        include_pending=True,
        photo_url_builder=_admin_photo_url,
    )
    return no_store(success(
        {
            'event': _event_row(event),
            'gallery': payload,
            'limits': {'max_photos': MAX_PHOTOS_PER_EVENT},
            'can': {
                'edit': gallery is not None and gallery.status in ('awaiting_submission', 'changes_requested'),
                'submit': gallery is not None and gallery.status in ('awaiting_submission', 'changes_requested'),
                'review': gallery is not None and gallery.status == AWAITING_REVIEW,
                'resolve_no_photos': gallery is not None and gallery.status != PUBLISHED,
            },
        },
        status=status,
    ))


@api_bp.route('/admin/events/gallery-tasks', methods=['GET'])
@json_endpoint
@EVENTS_MANAGE
def admin_event_gallery_tasks():
    """Outstanding post-event tasks. One row per completed event, idempotently."""
    include_resolved = (request.args.get('include_resolved') or '').lower() in ('1', 'true', 'yes')
    rows = []
    for event, gallery in completed_events_needing_tasks():
        if gallery is None:
            continue
        if not include_resolved and gallery.status in (PUBLISHED, 'no_photos'):
            continue
        rows.append(_task_payload(event, gallery))
    return no_store(success({'items': rows, 'total': len(rows)}))


@api_bp.route('/admin/events/<int:event_id>/gallery', methods=['GET'])
@json_endpoint
@EVENTS_MANAGE
def admin_event_gallery(event_id):
    event = _event_or_404(event_id)
    gallery = EventGallery.query.filter_by(event_id=event.id).first()
    if event.lifecycle_status() == 'completed':
        gallery, _ = ensure_task(event, actor=current_user)
    return _gallery_response(event, gallery)


@api_bp.route('/admin/events/<int:event_id>/gallery/photos', methods=['POST'])
@json_endpoint
@EVENTS_MANAGE
def admin_event_gallery_upload(event_id):
    event = _event_or_404(event_id)
    files = request.files.getlist('photos')
    if not files:
        raise ApiError('Choose at least one photograph.', status=400, code='PHOTO_REQUIRED')
    try:
        captions = json.loads(request.form.get('captions') or '[]')
        alts = json.loads(request.form.get('alt_texts') or '[]')
    except ValueError:
        raise ApiError('Photo captions must be a JSON array.', status=400, code='PHOTO_METADATA')
    if not isinstance(captions, list) or not isinstance(alts, list):
        raise ApiError('Photo captions must be a JSON array.', status=400, code='PHOTO_METADATA')
    try:
        photos = add_photos(event, current_user, files, captions=captions, alts=alts)
    except GalleryError as error:
        _error(error)
    gallery = EventGallery.query.filter_by(event_id=event.id).first()
    return _gallery_response(event, gallery, status=201) if photos else _gallery_response(event, gallery)


@api_bp.route('/admin/events/<int:event_id>/gallery/photos/<int:photo_id>', methods=['PATCH'])
@json_endpoint
@EVENTS_MANAGE
def admin_event_gallery_update_photo(event_id, photo_id):
    event = _event_or_404(event_id)
    photo = EventPhoto.query.get(photo_id)
    if photo is None or photo.gallery.event_id != event.id:
        raise ApiError('That photograph does not exist in this gallery.', status=404, code='NOT_FOUND')
    payload = get_optional_json()
    try:
        update_photo(
            event,
            current_user,
            photo,
            caption=payload.get('caption') if 'caption' in payload else None,
            alt_text=payload.get('alt_text') if 'alt_text' in payload else None,
            position=get_int(payload, 'position', minimum=0) if 'position' in payload else None,
        )
    except GalleryError as error:
        _error(error)
    return _gallery_response(event, photo.gallery)


@api_bp.route('/admin/events/<int:event_id>/gallery/photos/<int:photo_id>', methods=['DELETE'])
@json_endpoint
@EVENTS_MANAGE
def admin_event_gallery_delete_photo(event_id, photo_id):
    event = _event_or_404(event_id)
    photo = EventPhoto.query.get(photo_id)
    if photo is None or photo.gallery.event_id != event.id:
        raise ApiError('That photograph does not exist in this gallery.', status=404, code='NOT_FOUND')
    gallery = photo.gallery
    try:
        remove_photo(event, current_user, photo)
    except GalleryError as error:
        _error(error)
    return _gallery_response(event, gallery)


@api_bp.route('/admin/events/<int:event_id>/gallery/order', methods=['POST'])
@json_endpoint
@EVENTS_MANAGE
def admin_event_gallery_reorder(event_id):
    event = _event_or_404(event_id)
    payload = require_json()
    ids = payload.get('photo_ids')
    gallery = EventGallery.query.filter_by(event_id=event.id).first()
    if gallery is None:
        raise ApiError('This event has no gallery task.', status=404, code='NOT_FOUND')
    if not isinstance(ids, list) or not ids:
        raise ApiError('Send the photograph ids in their new order.', status=400, code='PHOTO_ORDER')
    try:
        photos = {photo.id: photo for photo in gallery.photos}
        if set(ids) != set(photos):
            raise GalleryError('The order must list every photograph exactly once.', code='PHOTO_ORDER')
        for position, photo_id in enumerate(ids):
            photos[photo_id].position = position
        db.session.commit()
    except GalleryError as error:
        _error(error)
    return _gallery_response(event, gallery)


@api_bp.route('/admin/events/<int:event_id>/gallery/submit', methods=['POST'])
@json_endpoint
@EVENTS_MANAGE
def admin_event_gallery_submit(event_id):
    event = _event_or_404(event_id)
    try:
        gallery = submit_for_review(event, current_user)
    except GalleryError as error:
        _error(error)
    return _gallery_response(event, gallery)


@api_bp.route('/admin/events/<int:event_id>/gallery/review', methods=['POST'])
@json_endpoint
@GALLERY_REVIEW
def admin_event_gallery_review(event_id):
    event = _event_or_404(event_id)
    payload = require_json()
    try:
        gallery = review_gallery(
            event,
            current_user,
            get_string(payload, 'decision', max_length=30),
            get_string(payload, 'note', required=False, max_length=1000),
        )
    except GalleryError as error:
        _error(error)
    return _gallery_response(event, gallery)


@api_bp.route('/admin/events/<int:event_id>/gallery/no-photos', methods=['POST'])
@json_endpoint
@GALLERY_REVIEW
def admin_event_gallery_no_photos(event_id):
    event = _event_or_404(event_id)
    payload = require_json()
    try:
        gallery = resolve_no_photos(event, current_user, get_string(payload, 'reason', max_length=1000))
    except GalleryError as error:
        _error(error)
    return _gallery_response(event, gallery)


@api_bp.route('/admin/events/<int:event_id>/gallery/photos/<int:photo_id>/file', methods=['GET'])
@json_endpoint
@EVENTS_MANAGE
def admin_event_gallery_photo_file(event_id, photo_id):
    photo = EventPhoto.query.get(photo_id)
    if photo is None or photo.gallery.event_id != event_id:
        raise ApiError('That photograph does not exist.', status=404, code='NOT_FOUND')
    event = photo.gallery.event
    path = photo_path(event, photo)
    if path is None or not os.path.isfile(path):
        raise ApiError('The photograph file is unavailable.', status=404, code='NOT_FOUND')
    return no_store(send_file(path, max_age=0))


@api_bp.route('/public/events/<int:event_id>/gallery/photos/<int:photo_id>', methods=['GET'])
@json_endpoint
def public_event_gallery_photo(event_id, photo_id):
    photo = EventPhoto.query.get(photo_id)
    if photo is None or photo.gallery.event_id != event_id:
        raise ApiError('The requested resource does not exist.', status=404, code='NOT_FOUND')
    if photo.gallery.status != PUBLISHED:
        raise ApiError('The requested resource does not exist.', status=404, code='NOT_FOUND')
    path = photo_path(photo.gallery.event, photo)
    if path is None or not os.path.isfile(path):
        raise ApiError('The requested resource does not exist.', status=404, code='NOT_FOUND')
    response = send_file(path, max_age=3600)
    response.headers['Cache-Control'] = 'public, max-age=3600'
    return response
