"""Post-event photograph workflow.

An event that has ended always carries an outstanding gallery task until an
authorised reviewer either publishes its photographs or records an audited
"no photos available" decision. The task row is the single source of truth and
is created idempotently (one row per event), never by a frontend timer.
"""

import os
import secrets

from flask import current_app
from PIL import Image, UnidentifiedImageError
from sqlalchemy import or_
from werkzeug.utils import secure_filename

from app import db
from app.leadership import record_audit
from app.models import Event, EventGallery, EventPhoto, _schedule_now

ALLOWED_EXTENSIONS = {'jpg', 'jpeg', 'png', 'webp'}
MAX_PHOTO_BYTES = 8 * 1024 * 1024
MAX_PHOTOS_PER_EVENT = 24
MAX_CAPTION = 200

MAGIC = (
    (b'\xff\xd8\xff', 'jpg'),
    (b'\x89PNG\r\n\x1a\n', 'png'),
    (b'RIFF', 'webp'),
)

# Gallery workflow states. The event lifecycle lives on Event.lifecycle_status.
AWAITING_SUBMISSION = 'awaiting_submission'
AWAITING_REVIEW = 'awaiting_review'
CHANGES_REQUESTED = 'changes_requested'
PUBLISHED = 'published'
NO_PHOTOS = 'no_photos'

EDITABLE_STATES = {AWAITING_SUBMISSION, CHANGES_REQUESTED}
OPEN_TASK_STATES = {AWAITING_SUBMISSION, AWAITING_REVIEW, CHANGES_REQUESTED}

STATUS_LABELS = {
    AWAITING_SUBMISSION: 'Awaiting submission',
    AWAITING_REVIEW: 'Awaiting review',
    CHANGES_REQUESTED: 'Changes requested',
    PUBLISHED: 'Published',
    NO_PHOTOS: 'No photos available',
    'not_due': 'Not due',
}


class GalleryError(Exception):
    def __init__(self, message, *, status=400, code='GALLERY_ERROR'):
        super().__init__(message)
        self.message = message
        self.status = status
        self.code = code


def status_label(status):
    return STATUS_LABELS.get(status, status.replace('_', ' ') if status else 'Not due')


def ensure_task(event, *, actor=None, now=None):
    """Return the gallery row for a completed event, creating it once.

    Events that are still upcoming/ongoing/cancelled have no task. The unique
    constraint on ``event_id`` makes concurrent creation safe: the loser of the
    race rolls back its insert and re-reads the winner's row.
    """
    if event.lifecycle_status(now=now) != 'completed':
        return None, False
    gallery = EventGallery.query.filter_by(event_id=event.id).first()
    if gallery is not None:
        return gallery, False
    gallery = EventGallery(event_id=event.id, status=AWAITING_SUBMISSION)
    db.session.add(gallery)
    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        existing = EventGallery.query.filter_by(event_id=event.id).first()
        if existing is None:
            raise
        return existing, False
    record_audit(
        'event.gallery_task_created',
        'event',
        event.id,
        actor=actor,
        after=AWAITING_SUBMISSION,
        reason='Post-event photographs are required.',
    )
    db.session.commit()
    return gallery, True


def completed_events_needing_tasks(now=None):
    now = now or _schedule_now()
    rows = []
    for event in Event.query.order_by(Event.event_date.desc()).all():
        if event.lifecycle_status(now=now) != 'completed':
            continue
        gallery, _ = ensure_task(event, now=now)
        rows.append((event, gallery))
    return rows


def is_overdue(event, gallery, now=None):
    if gallery is None or gallery.status not in OPEN_TASK_STATES:
        return False
    if gallery.status == AWAITING_REVIEW:
        return False
    now = now or _schedule_now()
    return (now - event.effective_end()).days >= 7


# ---------------------------------------------------------------------------
# Files
# ---------------------------------------------------------------------------

def _detect_extension(stream, declared):
    head = stream.read(16)
    stream.seek(0)
    for magic, extension in MAGIC:
        if head.startswith(magic):
            if extension == 'webp':
                if head[:4] != b'RIFF' or head[8:12] != b'WEBP':
                    continue
            return extension
    if declared == 'png' and head.startswith(b'\x89PNG'):
        return 'png'
    return None


def store_photo(event, file):
    """Validate a real image and store it under a generated name.

    Extension alone is never trusted: the bytes must decode through Pillow, the
    dimensions must be sane, and the stored name is generated so a crafted
    filename cannot escape the gallery directory.
    """
    filename = secure_filename(file.filename or '')
    declared = filename.rsplit('.', 1)[-1].lower() if '.' in filename else ''
    if declared not in ALLOWED_EXTENSIONS:
        raise GalleryError('Upload JPG, PNG or WebP images.', code='PHOTO_TYPE')
    stream = file.stream
    stream.seek(0, os.SEEK_END)
    size = stream.tell()
    stream.seek(0)
    if size <= 0:
        raise GalleryError('The image file is empty.', code='PHOTO_EMPTY')
    if size > MAX_PHOTO_BYTES:
        raise GalleryError('Each photograph must be 8 MB or smaller.', code='PHOTO_SIZE')

    extension = _detect_extension(stream, declared)
    if extension is None:
        raise GalleryError('The file does not contain a supported image.', code='PHOTO_CONTENT')

    stream.seek(0)
    try:
        with Image.open(stream) as probe:
            probe.verify()
        stream.seek(0)
        with Image.open(stream) as image:
            width, height = image.size
            image_format = (image.format or '').lower()
    except (UnidentifiedImageError, OSError, ValueError):
        raise GalleryError('The image could not be decoded.', code='PHOTO_DECODE')
    finally:
        stream.seek(0)
    if image_format not in ('jpeg', 'png', 'webp'):
        raise GalleryError('Upload JPG, PNG or WebP images.', code='PHOTO_TYPE')
    if width < 200 or height < 200 or width > 12000 or height > 12000:
        raise GalleryError('Images must be between 200px and 12000px on each side.', code='PHOTO_DIMENSIONS')

    directory = os.path.join(current_app.config['EVENT_GALLERY_FOLDER'], f'event-{event.id}')
    os.makedirs(directory, exist_ok=True)
    stored = f'{event.id}-{secrets.token_hex(16)}.{extension}'
    stream.seek(0)
    file.save(os.path.join(directory, stored))
    return stored


def photo_path(event, photo):
    """Absolute path to the private original; never exposed to the browser."""
    root = os.path.abspath(current_app.config['EVENT_GALLERY_FOLDER'])
    path = os.path.abspath(os.path.join(root, f'event-{event.id}', photo.filename))
    if not path.startswith(root + os.sep):
        return None
    return path


def delete_photo_file(event, photo):
    path = photo_path(event, photo)
    if path is None:
        return
    try:
        if os.path.isfile(path):
            os.remove(path)
    except OSError:
        current_app.logger.warning('Could not remove event photo %s', path)


def photo_payload(event, photo, url):
    return {
        'id': photo.id,
        'url': url,
        'caption': photo.caption,
        'alt_text': photo.alt_text,
        'position': photo.position,
    }


def gallery_payload(event, gallery, *, include_pending=False, photo_url_builder=None):
    if gallery is None:
        return {
            'status': 'not_due',
            'status_label': status_label('not_due'),
            'photos': [],
            'photo_count': 0,
            'overdue': False,
        }
    photos = gallery.photos
    if not include_pending and gallery.status != PUBLISHED:
        photos = []
    return {
        'status': gallery.status,
        'status_label': status_label(gallery.status),
        'submitted_at': gallery.submitted_at,
        'reviewed_at': gallery.reviewed_at,
        'review_note': gallery.review_note,
        'no_photos_reason': gallery.no_photos_reason,
        'photo_count': gallery.photos.count(),
        'overdue': is_overdue(event, gallery),
        'photos': [photo_payload(event, photo, photo_url_builder(event, photo)) for photo in photos]
        if photo_url_builder else [],
    }


# ---------------------------------------------------------------------------
# Workflow
# ---------------------------------------------------------------------------

def add_photos(event, user, files, captions=None, alts=None):
    gallery, _ = ensure_task(event, actor=user)
    if gallery is None:
        raise GalleryError('This event has not ended yet.', status=409, code='GALLERY_NOT_DUE')
    if gallery.status not in EDITABLE_STATES:
        raise GalleryError(
            'Photographs can only be added before submission or after changes are requested.',
            status=409,
            code='GALLERY_LOCKED',
        )
    files = [file for file in files if file is not None and file.filename]
    if not files:
        raise GalleryError('Choose at least one photograph.', code='PHOTO_REQUIRED')
    if gallery.photos.count() + len(files) > MAX_PHOTOS_PER_EVENT:
        raise GalleryError(
            f'An event gallery holds at most {MAX_PHOTOS_PER_EVENT} photographs.',
            code='PHOTO_LIMIT',
        )
    created = []
    start = gallery.photos.count()
    for index, file in enumerate(files):
        stored = store_photo(event, file)
        photo = EventPhoto(
            gallery_id=gallery.id,
            filename=stored,
            original_name=secure_filename(file.filename or '')[:200],
            caption=(captions or [None] * len(files))[index] if captions and index < len(captions) else None,
            alt_text=(alts or [None] * len(files))[index] if alts and index < len(alts) else None,
            position=start + index,
            created_by=getattr(user, 'id', None),
        )
        db.session.add(photo)
        created.append(photo)
    record_audit(
        'event.gallery_photos_added',
        'event',
        event.id,
        actor=user,
        after=f'{len(created)} photograph(s)',
    )
    db.session.commit()
    return created


def update_photo(event, user, photo, *, caption=None, alt_text=None, position=None):
    gallery = photo.gallery
    if gallery.status not in EDITABLE_STATES:
        raise GalleryError('This gallery is locked for review.', status=409, code='GALLERY_LOCKED')
    if caption is not None:
        photo.caption = caption[:MAX_CAPTION] if caption.strip() else None
    if alt_text is not None:
        photo.alt_text = alt_text[:MAX_CAPTION] if alt_text.strip() else None
    if position is not None:
        photo.position = max(0, int(position))
    record_audit('event.gallery_photo_updated', 'event_photo', photo.id, actor=user, reason='Caption, alt text or order changed.')
    db.session.commit()
    return photo


def remove_photo(event, user, photo):
    gallery = photo.gallery
    if gallery.status not in EDITABLE_STATES:
        raise GalleryError('This gallery is locked for review.', status=409, code='GALLERY_LOCKED')
    delete_photo_file(event, photo)
    record_audit('event.gallery_photo_removed', 'event_photo', photo.id, actor=user, reason=photo.filename)
    db.session.delete(photo)
    db.session.commit()


def submit_for_review(event, user):
    gallery, _ = ensure_task(event, actor=user)
    if gallery is None:
        raise GalleryError('This event has not ended yet.', status=409, code='GALLERY_NOT_DUE')
    if gallery.status not in EDITABLE_STATES:
        raise GalleryError('This gallery is not open for submission.', status=409, code='GALLERY_LOCKED')
    if gallery.photos.count() == 0:
        raise GalleryError('Add at least one photograph before submitting.', code='PHOTO_REQUIRED')
    if gallery.photos.filter(or_(EventPhoto.caption.is_(None), EventPhoto.alt_text.is_(None))).count():
        raise GalleryError(
            'Every photograph needs a caption and alt text before submission.',
            code='PHOTO_METADATA',
        )
    gallery.status = AWAITING_REVIEW
    gallery.submitted_by = getattr(user, 'id', None)
    gallery.submitted_at = _schedule_now()
    gallery.review_note = None
    record_audit('event.gallery_submitted', 'event', event.id, actor=user, after=AWAITING_REVIEW)
    db.session.commit()
    return gallery


def review_gallery(event, user, decision, note=None):
    gallery = EventGallery.query.filter_by(event_id=event.id).first()
    if gallery is None or gallery.status != AWAITING_REVIEW:
        raise GalleryError('There is no submitted gallery waiting for review.', status=409, code='GALLERY_NOT_SUBMITTED')
    decision = (decision or '').strip().lower()
    if decision not in ('approve', 'changes_requested'):
        raise GalleryError('Choose approve or request changes.', code='REVIEW_DECISION')
    if decision == 'changes_requested' and not (note or '').strip():
        raise GalleryError('Explain what must be corrected.', code='REVIEW_NOTE')
    gallery.status = PUBLISHED if decision == 'approve' else CHANGES_REQUESTED
    gallery.reviewed_by = getattr(user, 'id', None)
    gallery.reviewed_at = _schedule_now()
    gallery.review_note = (note or '').strip() or None
    record_audit(
        'event.gallery_published' if decision == 'approve' else 'event.gallery_changes_requested',
        'event',
        event.id,
        actor=user,
        after=gallery.status,
        reason=gallery.review_note,
    )
    db.session.commit()
    return gallery


def resolve_no_photos(event, user, reason):
    reason = (reason or '').strip()
    if len(reason) < 10:
        raise GalleryError('Explain why this event has no photographs (at least 10 characters).', code='NO_PHOTO_REASON')
    gallery, _ = ensure_task(event, actor=user)
    if gallery is None:
        raise GalleryError('This event has not ended yet.', status=409, code='GALLERY_NOT_DUE')
    if gallery.status == PUBLISHED:
        raise GalleryError('A published gallery already documents this event.', status=409, code='GALLERY_PUBLISHED')
    if gallery.photos.count() and gallery.status != AWAITING_SUBMISSION:
        raise GalleryError('Remove or finish the submitted photographs first.', status=409, code='GALLERY_HAS_PHOTOS')
    gallery.status = NO_PHOTOS
    gallery.no_photos_reason = reason
    gallery.no_photos_by = getattr(user, 'id', None)
    gallery.no_photos_at = _schedule_now()
    record_audit('event.gallery_no_photos', 'event', event.id, actor=user, reason=reason)
    db.session.commit()
    return gallery
