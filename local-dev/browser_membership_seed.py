"""Disposable browser database for membership verification.

Creates local-dev/.browser_membership.sqlite from scratch with a Free member,
a Premium member and the approved Premium configuration. No real member or
payment record is read or written.
"""

from __future__ import annotations

import os
import sys
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT.parent / 'current-website' / 'DIgital-Club'
DB_PATH = ROOT / '.browser_membership.sqlite'
UPLOADS = ROOT / '.browser_uploads'
if DB_PATH.exists():
    DB_PATH.unlink()
UPLOADS.mkdir(exist_ok=True)

os.environ.update(
    {
        'FLASK_ENV': 'development',
        'SECRET_KEY': 'browser-membership-secret',
        'DATABASE_URL': 'sqlite:///' + DB_PATH.as_posix(),
        'QUIZ_REMINDER_RUN_ON_REQUEST': '0',
        'RATELIMIT_ENABLED': '0',
        'SESSION_COOKIE_SECURE': '0',
    }
)

sys.path.insert(0, str(BACKEND))
os.chdir(BACKEND)

from app import create_app, db  # noqa: E402
from app.models import Member, MembershipPayment, SystemSettings, User  # noqa: E402

app = create_app()
app.config['UPLOAD_FOLDER'] = str(UPLOADS)

PASSWORD = 'TestPass123!'


def account(email, name, role='student'):
    user = User(email=email, role=role, is_approved=True)
    user.set_password(PASSWORD)
    db.session.add(user)
    db.session.flush()
    member = Member(
        user_id=user.id,
        full_name=name,
        course='Bachelor of Computer Science',
        year='Year 2',
        status='student',
        phone='+255700000100',
        bio='Testing the member dashboard.',
        member_id_number=f'DC-2026-{user.id:04d}',
        profile_visibility='public',
        discoverable=True,
    )
    db.session.add(member)
    db.session.flush()
    return user, member


with app.app_context():
    db.create_all()
    SystemSettings.set_setting('premium_fee', '10000')
    SystemSettings.set_setting('premium_semester_label', 'Semester 1 · 2026/27')
    SystemSettings.set_setting('premium_semester_start', '2026-09-01')
    SystemSettings.set_setting('premium_semester_end', '2027-02-28')
    SystemSettings.set_setting(
        'premium_mobile_money_instructions',
        'Mobile money: 0700 000 000 (KIUT Digital Club). Use your member number as the reference.',
    )
    SystemSettings.set_setting(
        'premium_manual_instructions',
        'Pay at the Digital Club office, Block B, Monday to Friday 10:00–16:00. Keep the receipt.',
    )
    user_free, member_free = account('free.member@kiut.ac.tz', 'Amina Free')
    user_premium, member_premium = account('premium.member@kiut.ac.tz', 'Baraka Premium')
    db.session.add(
        MembershipPayment(
            member_id=member_premium.id,
            amount=10000,
            payment_date=date.today() - timedelta(days=10),
            start_date=date.today() - timedelta(days=10),
            end_date=date.today() + timedelta(days=80),
            payment_method='mobile_money',
            notes='Verified Premium payment.',
            recorded_by=user_premium.id,
            status='verified',
            plan='premium',
            semester='Semester 1 · 2026/27',
            reference='MM-2026-0042',
            source='admin',
            verified_by=user_premium.id,
        )
    )
    db.session.commit()
    print('free.member@kiut.ac.tz /', PASSWORD)
    print('premium.member@kiut.ac.tz /', PASSWORD)
    print('FREE_MEMBER_ID', member_free.id)
    print('PREMIUM_MEMBER_ID', member_premium.id)
    print('DB', DB_PATH)
