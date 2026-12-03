"""Tests for the self-service profile editor and avatar upload.

Run with the project's virtual environment:

    .venv/Scripts/python.exe -m unittest tests.test_profile_avatar
"""

import io
import os
import shutil
import tempfile
import unittest
from unittest import mock

os.environ.setdefault('DATABASE_URL', 'sqlite:///:memory:')
os.environ.setdefault('FLASK_ENV', 'development')
os.environ.setdefault('RATELIMIT_ENABLED', '0')

from PIL import Image  # noqa: E402
from flask_login import login_user  # noqa: E402

from app import create_app, db  # noqa: E402
from app.api.errors import ApiError  # noqa: E402
from app.models import Member, User  # noqa: E402
from app.api.serializers import member_avatar  # noqa: E402
from app.services.accounts import AccountError, create_student_account  # noqa: E402


def image_bytes(fmt='PNG', width=400, height=300):
    buffer = io.BytesIO()
    Image.new('RGB', (width, height), (20, 120, 200)).save(buffer, format=fmt)
    buffer.seek(0)
    return buffer


class ProfileEditorTest(unittest.TestCase):
    def setUp(self):
        self.upload_root = tempfile.mkdtemp(prefix='kiut-profile-tests-')
        self.app = create_app()
        self.app.config['UPLOAD_FOLDER'] = self.upload_root
        self.ctx = self.app.app_context()
        self.ctx.push()
        db.create_all()
        self.user = User(
            email='member@example.com',
            role='student',
            is_approved=True,
            is_active_account=True,
        )
        self.user.set_password('test-password-123')
        db.session.add(self.user)
        db.session.flush()
        self.member = Member(
            user_id=self.user.id,
            full_name='Amina Juma',
            course='Bachelor of Computer Science',
            year='Year 2',
            phone='0712345678',
            profile_visibility='public',
        )
        db.session.add(self.member)
        db.session.commit()
        self.id_patch = mock.patch('app.api.member.generate_digital_id')
        self.id_patch.start()
        self.delete_id_patch = mock.patch('app.api.member.delete_digital_id')
        self.delete_id_patch.start()

    def tearDown(self):
        self.delete_id_patch.stop()
        self.id_patch.stop()
        db.session.remove()
        self.ctx.pop()
        shutil.rmtree(self.upload_root, ignore_errors=True)

    def _upload(self, buffer, filename='photo.png', login=True, content_type='image/png'):
        with self.app.test_request_context(
            '/api/v1/member/profile/avatar',
            method='POST',
            data={'avatar': (buffer, filename, content_type)},
        ):
            if login:
                login_user(self.user)
            return self.app.view_functions['api_v1.member_avatar_upload']()

    def _upload_status(self, buffer, filename='photo.png', login=True):
        try:
            response = self._upload(buffer, filename=filename, login=login)
            return response.status_code
        except ApiError as error:
            return error.status

    def _post_json(self, endpoint, payload, login=True):
        with self.app.test_request_context('/api/v1/test', method='PATCH', json=payload):
            if login:
                login_user(self.user)
            try:
                return self.app.view_functions[endpoint]()
            except ApiError as error:
                return error

    def _member_row(self):
        return Member.query.get(self.member.id)

    def test_valid_png_is_decoded_stored_and_exposed(self):
        response = self._upload(image_bytes())
        self.assertEqual(response.status_code, 201)
        payload = response.get_json()['data']
        self.assertTrue(payload['avatar_url'].startswith('/static/uploads/profiles/'))
        stored = self._member_row().profile_image
        self.assertTrue(stored.endswith('.png'))
        self.assertTrue(os.path.isfile(os.path.join(self.upload_root, 'profiles', stored)))

    def test_webp_is_supported(self):
        response = self._upload(image_bytes('WEBP'), filename='photo.webp')
        self.assertEqual(response.status_code, 201)
        self.assertTrue(self._member_row().profile_image.endswith('.webp'))

    def test_disguised_file_is_rejected_by_real_content(self):
        buffer = io.BytesIO(b'<script>alert(1)</script>')
        status = self._upload_status(buffer, filename='photo.png')
        self.assertEqual(status, 422)
        self.assertIsNone(self._member_row().profile_image)

    def test_path_like_filename_is_not_used(self):
        response = self._upload(image_bytes(), filename='../../evil.png')
        self.assertEqual(response.status_code, 201)
        stored = self._member_row().profile_image
        self.assertNotIn('..', stored)
        self.assertNotIn('/', stored)
        self.assertTrue(stored.startswith(f'{self.user.id}_'))

    def test_oversized_upload_is_rejected(self):
        big = io.BytesIO(b'0' * (2 * 1024 * 1024 + 10))
        status = self._upload_status(big, filename='big.png')
        self.assertEqual(status, 413)

    def test_small_image_is_rejected(self):
        status = self._upload_status(image_bytes(width=32, height=32))
        self.assertEqual(status, 422)
        self.assertIsNone(self._member_row().profile_image)

    def test_signed_out_upload_is_rejected(self):
        status = self._upload_status(image_bytes(), login=False)
        self.assertEqual(status, 401)

    def test_removing_the_photo_deletes_the_file(self):
        self.assertEqual(self._upload(image_bytes()).status_code, 201)
        stored = self._member_row().profile_image
        path = os.path.join(self.upload_root, 'profiles', stored)
        self.assertTrue(os.path.isfile(path))

        with self.app.test_request_context('/api/v1/member/profile/avatar', method='DELETE'):
            login_user(self.user)
            response = self.app.view_functions['api_v1.member_avatar_delete']()

        self.assertEqual(response.get_json()['data']['avatar_url'], None)
        self.assertIsNone(self._member_row().profile_image)
        self.assertFalse(os.path.exists(path))

    def test_profile_update_persists_editable_fields(self):
        payload = {
            'full_name': 'Amina J. Juma',
            'title': 'Frontend developer',
            'phone': '0712345678',
            'course': 'Bachelor of Computer Science',
            'year': 'Year 3',
            'bio': 'I build small tools for campus.',
            'github': 'github.com/amina',
            'linkedin': 'linkedin.com/in/amina',
            'areas_of_interest': ['Web Development', 'UI/UX Design'],
        }
        response = self._post_json('api_v1.member_profile_update', payload)
        self.assertEqual(response.status_code, 200)
        data = response.get_json()['data']
        self.assertEqual(data['full_name'], 'Amina J. Juma')
        self.assertEqual(data['year'], 'Year 3')
        self.assertEqual(data['areas_of_interest'], ['Web Development', 'UI/UX Design'])

        row = self._member_row()
        self.assertEqual(row.bio, 'I build small tools for campus.')
        self.assertEqual(row.title, 'Frontend developer')

    def test_profile_update_rejects_unknown_course(self):
        payload = {
            'full_name': 'Amina Juma',
            'phone': '0712345678',
            'course': 'Underwater Basket Weaving',
            'year': 'Year 2',
        }
        response = self._post_json('api_v1.member_profile_update', payload)
        self.assertEqual(getattr(response, 'status', getattr(response, 'status_code', None)), 422)

    # --- Avatar identity -------------------------------------------------

    def test_default_avatar_follows_gender_and_falls_back_to_neutral(self):
        row = self._member_row()
        self.assertEqual(member_avatar(row)['variant'], 'neutral')
        row.gender = 'male'
        self.assertEqual(member_avatar(row)['variant'], 'male')
        row.gender = 'female'
        self.assertEqual(member_avatar(row)['variant'], 'female')
        row.gender = 'rather_not_say'
        self.assertEqual(member_avatar(row)['variant'], 'neutral')
        row.gender = None
        self.assertEqual(member_avatar(row)['variant'], 'neutral')

    def test_selected_icon_takes_priority_over_gender_default(self):
        row = self._member_row()
        row.gender = 'female'
        row.avatar_icon = 'developer'
        row.avatar_theme = 'ocean'
        avatar = member_avatar(row)
        self.assertEqual(avatar['kind'], 'icon')
        self.assertEqual(avatar['icon'], 'developer')
        self.assertEqual(avatar['theme'], 'ocean')

    def test_photo_takes_priority_and_removal_restores_icon(self):
        row = self._member_row()
        row.avatar_icon = 'mentor'
        row.profile_image = 'stored.png'
        self.assertEqual(member_avatar(row)['kind'], 'photo')
        row.profile_image = None
        avatar = member_avatar(row)
        self.assertEqual(avatar['kind'], 'icon')
        self.assertEqual(avatar['icon'], 'mentor')

    def test_default_theme_is_stable(self):
        row = self._member_row()
        self.assertEqual(member_avatar(row)['theme'], member_avatar(row)['theme'])
        self.assertIn(member_avatar(row)['theme'], (
            'forest', 'jade', 'slate', 'ocean', 'teal', 'clay', 'indigo', 'stone',
        ))

    def test_profile_update_saves_avatar_selection_and_survives_unrelated_edit(self):
        base = {
            'full_name': 'Amina Juma',
            'phone': '0712345678',
            'course': 'Bachelor of Computer Science',
            'year': 'Year 2',
        }
        response = self._post_json('api_v1.member_profile_update', {
            **base,
            'gender': 'female',
            'avatar_icon': 'creator',
            'avatar_theme': 'teal',
        })
        self.assertEqual(response.status_code, 200)
        data = response.get_json()['data']
        self.assertEqual(data['avatar']['kind'], 'icon')
        self.assertEqual(data['avatar']['icon'], 'creator')
        self.assertEqual(data['gender'], 'female')

        response = self._post_json('api_v1.member_profile_update', {
            'full_name': 'Amina Juma',
            'phone': '0712345678',
            'course': 'Bachelor of Computer Science',
            'year': 'Year 2',
            'bio': 'Unrelated edit.',
        })
        self.assertEqual(response.status_code, 200)
        row = self._member_row()
        self.assertEqual(row.avatar_icon, 'creator')
        self.assertEqual(row.avatar_theme, 'teal')
        self.assertEqual(row.gender, 'female')

    def test_avatar_default_can_be_restored(self):
        base = {
            'full_name': 'Amina Juma',
            'phone': '0712345678',
            'course': 'Bachelor of Computer Science',
            'year': 'Year 2',
        }
        self._post_json('api_v1.member_profile_update', {**base, 'avatar_icon': 'analyst'})
        response = self._post_json('api_v1.member_profile_update', {**base, 'avatar_icon': None})
        self.assertEqual(response.get_json()['data']['avatar']['kind'], 'default')

    def test_invalid_avatar_values_are_rejected(self):
        for payload in (
            {'avatar_icon': 'not-an-icon'},
            {'avatar_theme': '#ff00ff'},
            {'gender': 'unknown'},
        ):
            response = self._post_json('api_v1.member_profile_update', payload)
            self.assertEqual(getattr(response, 'status', getattr(response, 'status_code', None)), 422)
        row = self._member_row()
        self.assertIsNone(row.avatar_icon)
        self.assertIsNone(row.avatar_theme)
        self.assertIsNone(row.gender)

    def test_registration_stores_gender_and_rejects_invalid_values(self):
        user = create_student_account(
            email='new.male@example.com',
            password='test-password-123',
            full_name='New Member',
            phone='0712345678',
            course='Bachelor of Computer Science',
            year='Year 1',
            gender='male',
        )
        self.assertEqual(user.member.gender, 'male')
        self.assertEqual(member_avatar(user.member)['variant'], 'male')
        with self.assertRaises(AccountError):
            create_student_account(
                email='new.invalid@example.com',
                password='test-password-123',
                full_name='New Member',
                phone='0712345678',
                course='Bachelor of Computer Science',
                year='Year 1',
                gender='robot',
            )


if __name__ == '__main__':
    unittest.main()
