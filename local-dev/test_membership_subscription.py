"""Focused tests for Digital Club Premium submission and verification.

Runs on an isolated SQLite database; never touches instance/dev_local.db.
"""

from __future__ import annotations

import io
import os
import sys
import unittest
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import patch

BACKEND = Path(__file__).resolve().parent.parent / 'current-website' / 'DIgital-Club'
ARTIFACTS = Path(__file__).resolve().parent / '.test-artifacts'
ARTIFACTS.mkdir(exist_ok=True)
DB_PATH = ARTIFACTS / 'test_membership.sqlite'
if DB_PATH.exists():
    DB_PATH.unlink()

UPLOADS = ARTIFACTS / 'uploads_membership'
UPLOADS.mkdir(parents=True, exist_ok=True)

os.environ.update(
    {
        'FLASK_ENV': 'development',
        'SECRET_KEY': 'membership-test-secret',
        'DATABASE_URL': 'sqlite:///' + DB_PATH.as_posix(),
        'QUIZ_REMINDER_RUN_ON_REQUEST': '0',
        'RATELIMIT_ENABLED': '0',
        'SESSION_COOKIE_SECURE': '0',
        'TURNSTILE_SITE_KEY': '1x00000000000000000000AA',
        'TURNSTILE_SECRET_KEY': '1x0000000000000000000000000000000AA',
    }
)

sys.path.insert(0, str(BACKEND))
os.chdir(BACKEND)

from app import create_app, db  # noqa: E402
from app.models import Member, MembershipPayment, SystemSettings, User  # noqa: E402

app = create_app()
app.config.update(TESTING=True, PROPAGATE_EXCEPTIONS=False, RATELIMIT_ENABLED=False)
app.config['UPLOAD_FOLDER'] = str(UPLOADS)

PASSWORD = 'membership-password'
FREE = 'free.member@test.local'
PREMIUM = 'premium.member@test.local'
REJECT = 'reject.member@test.local'
ADMIN = 'admin.membership@test.local'


def _account(email, name, role='student', member=True):
    user = User(email=email, role=role, is_approved=True)
    user.set_password(PASSWORD)
    db.session.add(user)
    db.session.flush()
    row = None
    if member:
        row = Member(
            user_id=user.id,
            full_name=name,
            course='Bachelor of Computer Science',
            year='Year 2',
            status='student',
            member_id_number=f'DC-2026-{user.id:04d}',
            profile_visibility='public',
            discoverable=True,
        )
        db.session.add(row)
        db.session.flush()
    return user, row


def seed():
    with app.app_context():
        db.create_all()
        SystemSettings.set_setting('premium_fee', '10000')
        SystemSettings.set_setting('premium_semester_label', 'Semester 1 · 2026/27')
        SystemSettings.set_setting('premium_semester_start', '2026-09-01')
        SystemSettings.set_setting('premium_semester_end', '2027-02-28')
        SystemSettings.set_setting('premium_mobile_money_instructions', 'Pay to 0700 000 000 (Club Treasury). Use your member number as reference.')
        _account(ADMIN, 'Admin Person', role='admin', member=False)
        _, free_member = _account(FREE, 'Free Member')
        _, premium_member = _account(PREMIUM, 'Premium Member')
        _, reject_member = _account(REJECT, 'Reject Member')
        db.session.add(
            MembershipPayment(
                member_id=premium_member.id,
                amount=10000,
                payment_date=date.today() - timedelta(days=5),
                start_date=date.today() - timedelta(days=5),
                end_date=date.today() + timedelta(days=30),
                payment_method='mobile_money',
                recorded_by=1,
                status='verified',
                plan='premium',
                semester='Semester 1 · 2026/27',
                reference='MP-VERIFIED',
                source='admin',
            )
        )
        db.session.add(
            MembershipPayment(
                member_id=reject_member.id,
                amount=10000,
                payment_date=date.today() - timedelta(days=40),
                start_date=date.today() - timedelta(days=40),
                end_date=date.today() - timedelta(days=10),
                payment_method='manual',
                recorded_by=1,
                status='verified',
                plan='premium',
                semester='Semester 2 · 2025/26',
                reference='MP-OLD',
                source='admin',
            )
        )
        db.session.commit()
        return {'free': free_member.id, 'premium': premium_member.id, 'reject': reject_member.id}


IDS = seed()


class Base(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()
        patcher = patch('app.routes.auth._verify_turnstile', return_value=True)
        patcher.start()
        self.addCleanup(patcher.stop)
        # Tests share one database. Reset the accounts mutated by payment tests
        # while keeping the seeded verified/expired Premium records.
        with app.app_context():
            MembershipPayment.query.filter_by(member_id=IDS['free']).delete()
            MembershipPayment.query.filter(
                MembershipPayment.member_id == IDS['premium'],
                MembershipPayment.reference == 'MP-RENEW',
            ).delete()
            db.session.commit()

    def csrf(self):
        response = self.client.get('/api/v1/auth/csrf')
        self.assertEqual(response.status_code, 200)
        return response.get_json()['data']['csrf_token']

    def login(self, email):
        response = self.client.post(
            '/api/v1/auth/login',
            json={'email': email, 'password': PASSWORD, 'remember': False, 'turnstile_token': 'test-token'},
            headers={'X-CSRF-Token': self.csrf()},
        )
        self.assertEqual(response.status_code, 200, response.get_data(as_text=True))

    def get(self, path, status=200):
        response = self.client.get(path)
        self.assertEqual(response.status_code, status, response.get_data(as_text=True))
        return response.get_json()['data']

    def post(self, path, payload=None):
        return self.client.post(path, json=payload or {}, headers={'X-CSRF-Token': self.csrf()})


class MembershipLifecycle(Base):
    def test_free_member_gets_free_plan_and_price(self):
        self.login(FREE)
        data = self.get('/api/v1/member/membership')
        self.assertEqual(data['state'], 'none')
        self.assertEqual(data['plan']['tier'], 'free')
        self.assertEqual(data['config']['plan']['price'], 10000)
        self.assertEqual(data['config']['semester']['label'], 'Semester 1 · 2026/27')
        self.assertEqual(data['payments'], [])

    def test_submission_is_pending_and_grants_nothing(self):
        self.login(FREE)
        response = self.post(
            '/api/v1/member/membership/payments',
            {'method': 'mobile_money', 'reference': 'MP-12345', 'confirmed': True},
        )
        self.assertEqual(response.status_code, 201, response.get_data(as_text=True))
        data = response.get_json()['data']
        self.assertEqual(data['pending_payment']['status'], 'pending')
        self.assertEqual(data['pending_payment']['amount'], 10000)
        self.assertEqual(data['plan']['tier'], 'free')
        self.assertEqual(data['state'], 'none')

        again = self.get('/api/v1/member/membership')
        self.assertEqual(again['state'], 'none')
        self.assertEqual(again['pending_payment']['reference'], 'MP-12345')
        self.assertEqual(len(again['payments']), 1)

    def test_unconfirmed_submission_is_422(self):
        self.login(FREE)
        response = self.post(
            '/api/v1/member/membership/payments',
            {'method': 'manual', 'reference': 'RC-999', 'confirmed': False},
        )
        self.assertEqual(response.status_code, 422)
        self.assertIn('confirmed', response.get_json()['error']['details'])

    def test_admin_approval_activates_premium_and_duplicate_is_rejected(self):
        self.login(FREE)
        self.post('/api/v1/member/membership/payments', {'method': 'manual', 'reference': 'RC-2001', 'confirmed': True})
        with app.app_context():
            payment_id = MembershipPayment.query.filter_by(reference='RC-2001').one().id

        self.client.get('/api/v1/auth/logout')
        self.login(ADMIN)
        pending = self.get('/api/v1/admin/membership/payments?status=pending')
        self.assertTrue(any(row['id'] == payment_id for row in pending))
        approve = self.post(f'/api/v1/admin/membership/payments/{payment_id}/verify', {'action': 'approve'})
        self.assertEqual(approve.status_code, 200, approve.get_data(as_text=True))
        self.assertEqual(approve.get_json()['data']['status'], 'verified')
        duplicate = self.post(f'/api/v1/admin/membership/payments/{payment_id}/verify', {'action': 'approve'})
        self.assertEqual(duplicate.status_code, 409)

        self.client.get('/api/v1/auth/logout')
        self.login(FREE)
        data = self.get('/api/v1/member/membership')
        self.assertEqual(data['state'], 'valid')
        self.assertEqual(data['plan']['tier'], 'premium')
        self.assertIsNone(data['pending_payment'])
        self.assertEqual(data['latest_payment']['reference'], 'RC-2001')
        self.assertEqual(data['latest_payment']['status'], 'verified')

    def test_rejection_leaves_member_free(self):
        self.login(FREE)
        self.post('/api/v1/member/membership/payments', {'method': 'mobile_money', 'reference': 'MP-REJECT', 'confirmed': True})
        with app.app_context():
            payment_id = MembershipPayment.query.filter_by(reference='MP-REJECT').one().id
        self.client.get('/api/v1/auth/logout')
        self.login(ADMIN)
        reject = self.post(
            f'/api/v1/admin/membership/payments/{payment_id}/verify',
            {'action': 'reject', 'reason': 'No matching mobile money receipt.'},
        )
        self.assertEqual(reject.status_code, 200, reject.get_data(as_text=True))
        self.assertEqual(reject.get_json()['data']['status'], 'rejected')
        self.client.get('/api/v1/auth/logout')
        self.login(FREE)
        data = self.get('/api/v1/member/membership')
        self.assertEqual(data['state'], 'none')
        self.assertEqual(data['plan']['tier'], 'free')
        self.assertEqual(data['payments'][0]['rejection_reason'], 'No matching mobile money receipt.')

    def test_expired_premium_returns_to_free(self):
        self.login(REJECT)
        data = self.get('/api/v1/member/membership')
        self.assertEqual(data['state'], 'expired')
        self.assertEqual(data['plan']['tier'], 'free')
        self.assertEqual(data['days_expired'], 10)

    def test_member_cannot_verify_payments(self):
        self.login(FREE)
        response = self.post('/api/v1/admin/membership/payments/1/verify', {'action': 'approve'})
        self.assertEqual(response.status_code, 403)

    def test_verified_premium_still_allows_renewal_submission(self):
        self.login(PREMIUM)
        response = self.post(
            '/api/v1/member/membership/payments',
            {'method': 'mobile_money', 'reference': 'MP-RENEW', 'confirmed': True},
        )
        self.assertEqual(response.status_code, 201, response.get_data(as_text=True))
        data = response.get_json()['data']
        self.assertEqual(data['state'], 'valid')
        self.assertEqual(data['plan']['tier'], 'premium')
        self.assertEqual(data['pending_payment']['status'], 'pending')

    def test_proof_upload_is_stored_and_shown_to_admin(self):
        self.login(FREE)
        response = self.client.post(
            '/api/v1/member/membership/payments',
            data={
                'method': 'manual',
                'reference': 'RC-PROOF',
                'confirmed': 'true',
                'proof': (io.BytesIO(b'\x89PNG\r\n\x1a\nproof'), 'receipt.png'),
            },
            headers={'X-CSRF-Token': self.csrf()},
            content_type='multipart/form-data',
        )
        self.assertEqual(response.status_code, 201, response.get_data(as_text=True))
        data = response.get_json()['data']
        self.assertTrue(data['pending_payment']['proof_uploaded'])
        self.assertTrue(any(UPLOADS.joinpath('membership_proofs').iterdir()))


if __name__ == '__main__':
    unittest.main(verbosity=2)
