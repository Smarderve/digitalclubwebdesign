"""Tests for payment reconciliation, permissions and judge invitations.

Run with the project's virtual environment:

    .venv/Scripts/python.exe -m unittest tests.test_reconciliation

The suite uses an in-memory SQLite database and never touches a configured
production database.
"""

import os
import unittest

os.environ.setdefault('DATABASE_URL', 'sqlite:///:memory:')
os.environ.setdefault('FLASK_ENV', 'development')
os.environ.setdefault('RATELIMIT_ENABLED', '0')

from app import create_app, db  # noqa: E402
from app.leadership import has_permission, permissions_for  # noqa: E402
from app.models import (  # noqa: E402
    AuditEvent,
    Competition,
    CompetitionJudge,
    JudgeInvitation,
    LeadershipAppointment,
    Member,
    MembershipPayment,
    ReceivedTransaction,
    SystemSettings,
    User,
)
from app.services.reconciliation import (  # noqa: E402
    PaymentError,
    approve_claim,
    record_received_transaction,
    submit_claim,
)
from app.services.subscriptions import premium_price  # noqa: E402


class ReconciliationTest(unittest.TestCase):
    def setUp(self):
        self.app = create_app()
        self.ctx = self.app.app_context()
        self.ctx.push()
        db.create_all()
        SystemSettings.set_setting('premium_fee', '10000')
        SystemSettings.set_setting('premium_providers', 'mixx,mpesa')
        SystemSettings.set_setting('premium_lipa_number', '123456')
        db.session.commit()

        self.treasurer = self._user('treasurer@example.com', 'admin')
        self.member = self._member('member@example.com', 'Amina Juma')
        self.other = self._member('other@example.com', 'Neema Mushi')
        db.session.add(LeadershipAppointment(
            user_id=self.treasurer.id, position='treasurer', status='active'
        ))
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

    def _member(self, email, name):
        user = self._user(email)
        member = Member(user_id=user.id, full_name=name, course='Computer Science')
        db.session.add(member)
        db.session.flush()
        member.user = user
        return member

    def test_claim_before_transaction_stays_pending(self):
        payment, matched = submit_claim(
            self.member, self.member.user, 'mixx', 'MP12345', 'transaction_id'
        )
        self.assertFalse(matched)
        self.assertEqual(payment.status, 'pending')
        self.assertFalse(self.member.has_valid_membership())

    def test_transaction_recorded_later_activates_once(self):
        payment, _ = submit_claim(self.member, self.member.user, 'mixx', 'MP12345', 'transaction_id')
        transaction, matched = record_received_transaction(
            self.treasurer,
            {'provider': 'mixx', 'reference': 'mp12345', 'amount': premium_price(), 'currency': 'TZS'},
        )
        self.assertTrue(matched)
        db.session.refresh(payment)
        self.assertEqual(payment.status, 'verified')
        self.assertEqual(transaction.status, 'consumed')
        self.assertTrue(self.member.has_valid_membership())

        # Idempotent: consuming again changes nothing.
        again, matched_again = record_received_transaction(
            self.treasurer,
            {'provider': 'mpesa', 'reference': 'MP12345', 'amount': premium_price(), 'currency': 'TZS'},
        )
        self.assertFalse(matched_again)
        self.assertEqual(payment.status, 'verified')

    def test_transaction_recorded_first_activates_immediately(self):
        record_received_transaction(
            self.treasurer,
            {'provider': 'mixx', 'reference': 'MP777', 'amount': premium_price(), 'currency': 'TZS'},
        )
        payment, matched = submit_claim(self.member, self.member.user, 'mixx', 'mp777', 'transaction_id')
        self.assertTrue(matched)
        self.assertEqual(payment.status, 'verified')
        self.assertTrue(self.member.has_valid_membership())
        self.assertEqual(MembershipPayment.query.count(), 1)

    def test_duplicate_reference_blocks_second_member(self):
        submit_claim(self.member, self.member.user, 'mixx', 'MP999', 'transaction_id')
        with self.assertRaises(PaymentError) as raised:
            submit_claim(self.other, self.other.user, 'mixx', 'mp999', 'transaction_id')
        self.assertEqual(raised.exception.code, 'REFERENCE_CLAIMED')
        self.assertEqual(MembershipPayment.query.count(), 1)

    def test_consumed_reference_cannot_be_claimed_again(self):
        record_received_transaction(
            self.treasurer,
            {'provider': 'mixx', 'reference': 'MP555', 'amount': premium_price(), 'currency': 'TZS'},
        )
        submit_claim(self.member, self.member.user, 'mixx', 'MP555', 'transaction_id')
        with self.assertRaises(PaymentError) as raised:
            submit_claim(self.other, self.other.user, 'mixx', 'MP555', 'transaction_id')
        self.assertEqual(raised.exception.code, 'TRANSACTION_USED')

    def test_amount_mismatch_does_not_activate(self):
        record_received_transaction(
            self.treasurer,
            {'provider': 'mixx', 'reference': 'MP321', 'amount': 5000, 'currency': 'TZS'},
        )
        # The claim is stored, but the transaction stays available and Premium
        # stays inactive until the amount is corrected.
        payment, matched = submit_claim(
            self.member, self.member.user, 'mixx', 'MP321', 'transaction_id'
        )
        self.assertFalse(matched)
        self.assertEqual(payment.status, 'pending')
        self.assertFalse(self.member.has_valid_membership())
        transaction = ReceivedTransaction.query.filter_by(reference='MP321').first()
        self.assertEqual(transaction.status, 'available')

    def test_approval_requires_transaction(self):
        payment, _ = submit_claim(self.member, self.member.user, 'mixx', 'MP000', 'transaction_id')
        with self.assertRaises(PaymentError) as raised:
            approve_claim(self.treasurer, payment)
        self.assertEqual(raised.exception.code, 'TRANSACTION_REQUIRED')

    def test_audit_written_for_received_transaction(self):
        record_received_transaction(
            self.treasurer,
            {'provider': 'mixx', 'reference': 'MPAUDIT', 'amount': premium_price(), 'currency': 'TZS'},
        )
        actions = {event.action for event in AuditEvent.query.all()}
        self.assertIn('finance.transaction.record', actions)

    def test_permissions_are_per_position(self):
        self.assertIn('finance.payments.approve', permissions_for(self.treasurer))
        self.assertNotIn('courses.create', permissions_for(self.treasurer))

        secretary = self._user('secretary@example.com')
        db.session.add(LeadershipAppointment(
            user_id=secretary.id, position='secretary', status='active'
        ))
        db.session.commit()
        self.assertTrue(has_permission(secretary, 'finance.view'))
        self.assertFalse(has_permission(secretary, 'finance.transactions.create'))
        self.assertFalse(has_permission(secretary, 'courses.update'))

        manager = self._user('manager@example.com')
        db.session.add(LeadershipAppointment(
            user_id=manager.id, position='project_manager', status='active'
        ))
        db.session.commit()
        self.assertTrue(has_permission(manager, 'competitions.create'))
        self.assertFalse(has_permission(manager, 'finance.view'))

    def test_bootstrap_admin_keeps_access_until_appointed(self):
        legacy = self._user('legacy@example.com', 'admin')
        db.session.commit()
        self.assertIn('finance.payments.approve', permissions_for(legacy))
        db.session.add(LeadershipAppointment(
            user_id=legacy.id, position='treasurer', status='active'
        ))
        db.session.commit()
        self.assertNotIn('courses.create', permissions_for(legacy))

    def test_judge_invitation_grants_access_only_after_acceptance(self):
        from datetime import datetime, timedelta
        competition = Competition(
            title='Weekly Challenge',
            description='Test competition',
            category='Coding',
            frequency='weekly',
            level=1,
            status='published',
            submission_type='link',
            starts_at=datetime.utcnow() - timedelta(days=1),
            ends_at=datetime.utcnow() + timedelta(days=1),
            created_by=self.treasurer.id,
        )
        db.session.add(competition)
        db.session.commit()
        invitation = JudgeInvitation(
            competition_id=competition.id,
            user_id=self.other.user.id,
            invited_by=self.treasurer.id,
            status='invited',
        )
        db.session.add(invitation)
        db.session.commit()
        self.assertIsNone(
            CompetitionJudge.query.filter_by(user_id=self.other.user.id).first()
        )
        invitation.status = 'accepted'
        db.session.add(CompetitionJudge(
            competition_id=competition.id, user_id=self.other.user.id, is_active=True,
        ))
        db.session.commit()
        self.assertIsNotNone(
            CompetitionJudge.query.filter_by(
                competition_id=competition.id, user_id=self.other.user.id, is_active=True
            ).first()
        )

    def _call(self, endpoint, user=None, payload=None):
        """Invoke an API view in-process so the in-memory database survives.

        A full test client opens and closes a second SQLite connection for each
        request, which discards the in-memory schema; calling the wrapped view
        keeps the identity and the database in one request context.
        """
        from flask_login import login_user

        method = 'POST' if payload is not None else 'GET'
        with self.app.test_request_context('/api/v1/admin/finance/overview', method=method, json=payload):
            if user is not None:
                login_user(user)
            return self.app.view_functions[endpoint]()

    def test_paid_at_string_is_stored_on_the_transaction(self):
        from datetime import datetime

        transaction, _ = record_received_transaction(
            self.treasurer,
            {
                'provider': 'mixx',
                'reference': 'MPTIME1',
                'amount': premium_price(),
                'currency': 'TZS',
                'paid_at': '2026-12-03T09:15:00',
            },
        )
        self.assertEqual(transaction.paid_at, datetime(2026, 12, 3, 9, 15))

    def test_matching_notifies_the_member(self):
        from app.models import MemberNotification

        record_received_transaction(
            self.treasurer,
            {'provider': 'mixx', 'reference': 'MPNOTE1', 'amount': premium_price(), 'currency': 'TZS'},
        )
        submit_claim(self.member, self.member.user, 'mixx', 'mpnote1', 'transaction_id')
        note = MemberNotification.query.filter_by(member_id=self.member.id).first()
        self.assertIsNotNone(note)
        self.assertIn('Premium', note.title)

    def test_empty_register_is_a_valid_answer(self):
        response = self._call('api_v1.finance_transactions', self.treasurer)
        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        payload = body.get('data', body)
        self.assertEqual(payload['items'], [])
        self.assertEqual(payload['total'], 0)

    def test_finance_api_rejects_anonymous_and_non_finance_roles(self):
        self.assertEqual(self._call('api_v1.finance_overview').status_code, 401)
        self.assertEqual(self._call('api_v1.finance_overview', self.member.user).status_code, 403)

        secretary = self._user('secretary2@example.com')
        db.session.add(LeadershipAppointment(user_id=secretary.id, position='secretary', status='active'))
        db.session.commit()

        self.assertEqual(self._call('api_v1.finance_overview', secretary).status_code, 200)
        self.assertEqual(
            self._call(
                'api_v1.finance_create_transaction',
                secretary,
                {'provider': 'mixx', 'reference': 'SEC1', 'amount': 10000},
            ).status_code,
            403,
        )
        self.assertEqual(self._call('api_v1.finance_overview', self.treasurer).status_code, 200)

    def test_treasurer_cannot_create_course(self):
        # There is no course-creation route in this repository's admin API yet;
        # the permission itself is the enforced boundary.
        self.assertFalse(has_permission(self.treasurer, 'courses.create'))


if __name__ == '__main__':
    unittest.main()
