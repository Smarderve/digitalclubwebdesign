"""Member-to-admin appointment workflow.

Run with the project's virtual environment:

    .venv/Scripts/python.exe -m unittest tests.test_admin_appointments

The suite uses an in-memory SQLite database and never touches a configured
database. It exercises the workflow through the API views in-process, so the
session, the database and the request context are the same objects.
"""

import os
import unittest

os.environ.setdefault('DATABASE_URL', 'sqlite:///:memory:')
os.environ.setdefault('FLASK_ENV', 'development')
os.environ.setdefault('RATELIMIT_ENABLED', '0')

from app import create_app, db  # noqa: E402
from app.leadership import active_appointment, has_permission, permissions_for  # noqa: E402
from app.models import (  # noqa: E402
    AuditEvent,
    LeadershipAppointment,
    Member,
    SystemSettings,
    User,
)


class AdminAppointmentTest(unittest.TestCase):
    def setUp(self):
        self.app = create_app()
        self.ctx = self.app.app_context()
        self.ctx.push()
        db.create_all()
        SystemSettings.set_setting('premium_fee', '10000')
        SystemSettings.set_setting('premium_providers', 'mixx,mpesa')
        db.session.commit()

        self.bootstrap = self._user('owner@example.com', 'admin')
        self.bootstrap.is_super_admin = True
        self.member = self._member('amina@example.com', 'Amina Juma')
        self.other = self._member('neema@example.com', 'Neema Mushi')
        db.session.commit()

        self.member_user_id = self.member.user_id
        self.member_member_id = self.member.id
        self.member_number = self.member.member_id_number if hasattr(self.member, 'member_id_number') else None
        self.member_password_hash = self.member.user.password_hash

    def tearDown(self):
        db.session.remove()
        self.ctx.pop()

    def _user(self, email, role='student'):
        user = User(email=email, role=role, is_approved=True, is_active_account=True)
        user.set_password('test-password-123')
        db.session.add(user)
        db.session.flush()
        return user

    def _member(self, email, name):
        user = self._user(email)
        member = Member(user_id=user.id, full_name=name, course='Computer Science')
        db.session.add(member)
        db.session.flush()
        member.user = user
        return member

    def _payload(self, response):
        body = response.get_json()
        return body.get('data', body)

    def _as(self, user, endpoint, payload=None, method=None, user_id=None):
        """Invoke one admin view in-process as ``user``."""
        from flask_login import login_user

        if method is None:
            method = 'GET' if payload is None else 'POST'
        path = '/api/v1/admin/admins'
        if user_id is not None:
            path = f'/api/v1/admin/admins/{user_id}'
        with self.app.test_request_context(path, method=method, json=payload):
            login_user(user)
            view = self.app.view_functions[endpoint]
            return view(user_id) if user_id is not None else view()

    # 1-5: register → appears in members → promote to Treasurer -------------
    def test_appoint_and_role_change_and_revoke(self):
        payload = {'position': 'treasurer', 'note': 'Elected at the AGM'}

        def call(endpoint, payload, method='POST', user_id=None):
            return self._as(self.bootstrap, endpoint, payload, method, user_id)

        # Promote the existing member as Treasurer.
        response = call('api_v1.admin_appoint', payload, user_id=self.member_user_id)
        self.assertEqual(response.status_code, 200, response.get_json())

        member_user = User.query.get(self.member_user_id)
        self.assertEqual(member_user.role, 'admin')
        self.assertEqual(member_user.member.id, self.member_member_id)
        self.assertEqual(member_user.password_hash, self.member_password_hash)
        self.assertIn('finance.payments.approve', permissions_for(member_user))
        self.assertNotIn('courses.create', permissions_for(member_user))
        self.assertEqual(Member.query.filter_by(user_id=self.member_user_id).count(), 1)
        self.assertEqual(User.query.count(), 3)

        appointment = active_appointment(member_user)
        self.assertIsNotNone(appointment)
        self.assertEqual(appointment.position, 'treasurer')
        self.assertEqual(appointment.appointed_by, self.bootstrap.id)

        # Change the role: permissions follow the new position.
        response = call(
            'api_v1.admin_change_role', {'position': 'project_manager'}, method='PATCH',
            user_id=self.member_user_id,
        )
        self.assertEqual(response.status_code, 200, response.get_json())
        db.session.refresh(member_user)
        self.assertFalse(has_permission(member_user, 'finance.view'))
        self.assertTrue(has_permission(member_user, 'competitions.create'))
        self.assertEqual(active_appointment(member_user).position, 'project_manager')

        # Revoke: the person stays a member with their identity intact.
        response = call('api_v1.admin_revoke', {}, user_id=self.member_user_id)
        self.assertEqual(response.status_code, 200, response.get_json())
        db.session.refresh(member_user)
        self.assertEqual(member_user.role, 'student')
        self.assertIsNone(active_appointment(member_user))
        self.assertEqual(member_user.member.id, self.member_member_id)
        self.assertEqual(member_user.password_hash, self.member_password_hash)
        self.assertEqual(Member.query.filter_by(user_id=self.member_user_id).count(), 1)
        self.assertTrue(member_user.check_password('test-password-123'))

        actions = {event.action for event in AuditEvent.query.all()}
        self.assertIn('admin.appoint', actions)
        self.assertIn('admin.change_role', actions)
        self.assertIn('admin.revoke', actions)

    # 8-9: safeguards --------------------------------------------------------
    def test_member_cannot_appoint_themselves(self):
        from flask_login import login_user

        with self.app.test_request_context(
            f'/api/v1/admin/admins/{self.member_user_id}/appoint',
            method='POST',
            json={'position': 'treasurer'},
        ):
            login_user(self.member.user)
            response = self.app.view_functions['api_v1.admin_appoint'](self.member_user_id)
        self.assertEqual(response.status_code, 403)
        db.session.refresh(self.member.user)
        self.assertEqual(self.member.user.role, 'student')

    def test_duplicate_appointment_is_rejected(self):
        from app.api.errors import ApiError

        def appoint():
            return self._as(
                self.bootstrap,
                'api_v1.admin_appoint',
                {'position': 'secretary'},
                'POST',
                self.member_user_id,
            )

        self.assertEqual(appoint().status_code, 200)
        with self.assertRaises(ApiError) as raised:
            appoint()
        self.assertEqual(raised.exception.status, 409)
        self.assertEqual(
            LeadershipAppointment.query.filter_by(
                user_id=self.member_user_id, status='active'
            ).count(),
            1,
        )

    def test_unknown_role_is_rejected_by_the_backend(self):
        from app.api.validation import ValidationError

        with self.assertRaises(ValidationError) as raised:
            self._as(
                self.bootstrap,
                'api_v1.admin_appoint',
                {'position': 'quizmaster'},
                'POST',
                self.member_user_id,
            )
        self.assertEqual(raised.exception.status, 422)
        db.session.refresh(self.member.user)
        self.assertEqual(self.member.user.role, 'student')

    def test_secretary_cannot_appoint(self):
        from app.api.errors import ApiError

        secretary = self._user('secretary@example.com', 'admin')
        db.session.add(
            LeadershipAppointment(user_id=secretary.id, position='secretary', status='active')
        )
        db.session.commit()

        with self.assertRaises(ApiError) as raised:
            self._as(
                secretary,
                'api_v1.admin_appoint',
                {'position': 'treasurer'},
                'POST',
                self.member_user_id,
            )
        self.assertEqual(raised.exception.status, 403)
        db.session.refresh(self.member.user)
        self.assertEqual(self.member.user.role, 'student')

    def test_admins_list_shows_the_appointment_and_permissions(self):
        from flask_login import login_user

        with self.app.test_request_context(
            f'/api/v1/admin/admins/{self.member_user_id}/appoint',
            method='POST',
            json={'position': 'chairperson'},
        ):
            login_user(self.bootstrap)
            self.app.view_functions['api_v1.admin_appoint'](self.member_user_id)

        with self.app.test_request_context('/api/v1/admin/admins', method='GET'):
            login_user(self.bootstrap)
            response = self.app.view_functions['api_v1.admin_admins']()
        self.assertEqual(response.status_code, 200)
        rows = self._payload(response)
        row = next(item for item in rows if item['user_id'] == self.member_user_id)
        self.assertEqual(row['position'], 'chairperson')
        self.assertEqual(row['position_label'], 'Chairperson')
        self.assertIn('finance.payments.approve', row['permissions'])


if __name__ == '__main__':
    unittest.main()
