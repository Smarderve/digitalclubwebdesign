"""Tests for event lifecycle, post-event gallery tasks and publication privacy.

Run with the project's virtual environment:

    .venv/Scripts/python.exe -m unittest tests.test_event_galleries
"""

import io
import os
import unittest
from datetime import timedelta

os.environ.setdefault('DATABASE_URL', 'sqlite:///:memory:')
os.environ.setdefault('FLASK_ENV', 'development')
os.environ.setdefault('RATELIMIT_ENABLED', '0')

from PIL import Image  # noqa: E402
from flask_login import login_user  # noqa: E402
from app.api.errors import ApiError  # noqa: E402

from app import create_app, db  # noqa: E402
from app.models import (  # noqa: E402
    Event,
    EventGallery,
    Member,
    User,
    _schedule_now,
)
from app.services.event_galleries import (  # noqa: E402
    AWAITING_REVIEW,
    AWAITING_SUBMISSION,
    CHANGES_REQUESTED,
    NO_PHOTOS,
    PUBLISHED,
    GalleryError,
    add_photos,
    ensure_task,
    resolve_no_photos,
    review_gallery,
    submit_for_review,
)


def png_bytes(width=400, height=300):
    buffer = io.BytesIO()
    Image.new('RGB', (width, height), (58, 182, 88)).save(buffer, format='PNG')
    buffer.seek(0)
    return buffer


class EventGalleryTest(unittest.TestCase):
    def setUp(self):
        self.app = create_app()
        self.ctx = self.app.app_context()
        self.ctx.push()
        db.create_all()
        self.admin = self._user('admin@example.com', 'admin')
        self.member = self._member('member@example.com', 'Amina Juma')
        db.session.commit()

    def tearDown(self):
        db.session.remove()
        self.ctx.pop()

    def _user(self, email, role='student'):
        user = User(email=email, role=role, is_approved=True, is_active_account=True)
        user.set_password('test-password-123')
        db.session.add(user)
        db.session.flush()
        return user

    def _member(self, email, name, visibility='public'):
        user = self._user(email)
        member = Member(user_id=user.id, full_name=name, course='Computer Science', profile_visibility=visibility)
        db.session.add(member)
        db.session.flush()
        return member

    def _event(self, *, days, title='Club workshop', status='scheduled'):
        event = Event(
            title=title,
            description='A session about building things.',
            event_date=_schedule_now() + timedelta(days=days),
            location='Lab 2',
            category='workshop',
            status=status,
        )
        db.session.add(event)
        db.session.commit()
        return event

    def _get(self, endpoint, *args, user=None):
        with self.app.test_request_context('/api/v1/test'):
            if user is not None:
                login_user(user)
            return self.app.view_functions[endpoint](*args)

    def _status(self, endpoint, *args, user=None):
        try:
            return self._get(endpoint, *args, user=user).status_code
        except ApiError as error:
            return error.status

    def _post(self, endpoint, payload, *args, user=None):
        with self.app.test_request_context('/api/v1/test', method='POST', json=payload):
            if user is not None:
                login_user(user)
            return self.app.view_functions[endpoint](*args)

    # -- lifecycle ---------------------------------------------------------

    def test_lifecycle_states_are_date_authoritative(self):
        upcoming = self._event(days=3)
        ongoing = self._event(days=0)
        ongoing.event_date = _schedule_now() - timedelta(minutes=30)
        completed = self._event(days=-5)
        cancelled = self._event(days=-5, status='cancelled')
        db.session.commit()

        self.assertEqual(upcoming.lifecycle_status(), 'upcoming')
        self.assertEqual(ongoing.lifecycle_status(), 'ongoing')
        self.assertEqual(completed.lifecycle_status(), 'completed')
        self.assertEqual(cancelled.lifecycle_status(), 'cancelled')

    def test_cancelled_event_never_becomes_completed(self):
        event = self._event(days=-30, status='cancelled')
        self.assertEqual(event.lifecycle_status(), 'cancelled')
        gallery, created = ensure_task(event)
        self.assertIsNone(gallery)
        self.assertFalse(created)

    def test_task_creation_is_idempotent(self):
        event = self._event(days=-1)
        first, created = ensure_task(event)
        second, created_again = ensure_task(event)
        self.assertTrue(created)
        self.assertFalse(created_again)
        self.assertEqual(first.id, second.id)
        self.assertEqual(EventGallery.query.filter_by(event_id=event.id).count(), 1)
        self.assertEqual(first.status, AWAITING_SUBMISSION)

    # -- upload ------------------------------------------------------------

    def test_valid_photos_can_be_added_with_captions(self):
        event = self._event(days=-1)
        files = []
        for index in range(2):
            buffer = png_bytes()
            file = type('Upload', (), {})()
            file.filename = f'photo-{index}.png'
            file.stream = buffer
            file.save = lambda target, buf=buffer: open(target, 'wb').write(buf.getvalue())
            files.append(file)
        photos = add_photos(event, self.admin, files, captions=['Opening', 'Groups'], alts=['People arriving', 'Teams working'])
        self.assertEqual(len(photos), 2)
        gallery = EventGallery.query.filter_by(event_id=event.id).first()
        self.assertEqual(gallery.photos.count(), 2)
        stored = os.path.join(self.app.config['EVENT_GALLERY_FOLDER'], f'event-{event.id}', photos[0].filename)
        self.assertTrue(os.path.isfile(stored))
        self.assertFalse(photos[0].filename.startswith('..'))

    def test_invalid_file_content_is_rejected(self):
        event = self._event(days=-1)
        file = type('Upload', (), {})()
        file.filename = 'not-an-image.png'
        file.stream = io.BytesIO(b'<script>alert(1)</script>')
        with self.assertRaises(GalleryError) as context:
            add_photos(event, self.admin, [file])
        self.assertIn(context.exception.code, ('PHOTO_CONTENT', 'PHOTO_DECODE'))

    def test_path_traversal_name_is_not_used(self):
        event = self._event(days=-1)
        buffer = png_bytes()
        file = type('Upload', (), {})()
        file.filename = '../../evil.png'
        file.stream = buffer
        file.save = lambda target: open(target, 'wb').write(buffer.getvalue())
        photos = add_photos(event, self.admin, [file])
        self.assertTrue(photos[0].filename.startswith(f'{event.id}-'))
        self.assertNotIn('..', photos[0].filename)

    # -- workflow ----------------------------------------------------------

    def test_submission_and_publication_keep_drafts_private(self):
        event = self._event(days=-1)
        buffer = png_bytes()
        file = type('Upload', (), {})()
        file.filename = 'group.png'
        file.stream = buffer
        file.save = lambda target: open(target, 'wb').write(buffer.getvalue())
        photos = add_photos(event, self.admin, [file], captions=['Group photo'], alts=['Members at the workshop'])

        draft = self._status('api_v1.public_event_gallery_photo', event.id, photos[0].id)
        self.assertEqual(draft, 404)

        gallery = submit_for_review(event, self.admin)
        self.assertEqual(gallery.status, AWAITING_REVIEW)
        still_private = self._status('api_v1.public_event_gallery_photo', event.id, photos[0].id)
        self.assertEqual(still_private, 404)

        gallery = review_gallery(event, self.admin, 'approve')
        self.assertEqual(gallery.status, PUBLISHED)

        public = self._get('api_v1.public_event_detail', event.id)
        body = public.get_json()['data']
        self.assertEqual(public.status_code, 200)
        self.assertEqual(body['gallery']['status'], 'published')
        self.assertEqual(len(body['gallery']['photos']), 1)
        self.assertEqual(body['gallery']['photos'][0]['alt_text'], 'Members at the workshop')
        self.assertTrue(body['gallery']['photos'][0]['url'].startswith('/api/v1/public/events/'))
        published_file = self._status('api_v1.public_event_gallery_photo', event.id, photos[0].id)
        self.assertEqual(published_file, 200)

    def test_changes_requested_allows_correction(self):
        event = self._event(days=-1)
        buffer = png_bytes()
        file = type('Upload', (), {})()
        file.filename = 'group.png'
        file.stream = buffer
        file.save = lambda target: open(target, 'wb').write(buffer.getvalue())
        add_photos(event, self.admin, [file], captions=['Group'], alts=['Members'])
        submit_for_review(event, self.admin)
        gallery = review_gallery(event, self.admin, 'changes_requested', note='Add the speakers.')
        self.assertEqual(gallery.status, CHANGES_REQUESTED)
        gallery = submit_for_review(event, self.admin)
        self.assertEqual(gallery.status, AWAITING_REVIEW)

    def test_no_photos_requires_reason_and_is_recorded(self):
        event = self._event(days=-1)
        ensure_task(event)
        with self.assertRaises(GalleryError):
            resolve_no_photos(event, self.admin, 'none')
        gallery = resolve_no_photos(event, self.admin, 'The photographer was absent and no images were taken.')
        self.assertEqual(gallery.status, NO_PHOTOS)
        self.assertEqual(gallery.no_photos_by, self.admin.id)

    def test_public_detail_of_cancelled_event_still_works(self):
        event = self._event(days=-2, title='Cancelled hackathon', status='cancelled')
        event.cancelled_reason = 'Venue flooded'
        db.session.commit()
        response = self._get('api_v1.public_event_detail', event.id)
        self.assertEqual(response.status_code, 200)
        body = response.get_json()['data']
        self.assertEqual(body['status'], 'cancelled')
        self.assertEqual(body['cancelled_reason'], 'Venue flooded')

    def test_gallery_task_api_denied_for_plain_member(self):
        status = self._status('api_v1.admin_event_gallery_tasks', user=self.member.user)
        self.assertEqual(status, 403)

    def test_admin_task_list_contains_completed_events_only(self):
        completed = self._event(days=-2, title='Completed event')
        upcoming = self._event(days=3, title='Future event')
        response = self._get('api_v1.admin_event_gallery_tasks', user=self.admin)
        self.assertEqual(response.status_code, 200)
        ids = [row['event']['id'] for row in response.get_json()['data']['items']]
        self.assertIn(completed.id, ids)
        self.assertNotIn(upcoming.id, ids)


if __name__ == '__main__':
    unittest.main()
