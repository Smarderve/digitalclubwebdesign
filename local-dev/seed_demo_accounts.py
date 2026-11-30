#!/usr/bin/env python
"""Seed the three local demo accounts for dashboard verification.

This script is intentionally development-only:

* It always writes to ``local-dev/.demo_accounts.sqlite``. It never reads or
  writes ``DATABASE_URL`` from the shell, so it cannot be pointed at production.
* It refuses to run when ``FLASK_ENV=production``.
* Re-running it updates the same three accounts and replaces only their demo
  membership/payment rows; it does not create duplicate users.

Usage (from the repository root):

    current-website/DIgital-Club/.venv/Scripts/python.exe local-dev/seed_demo_accounts.py
    current-website/DIgital-Club/.venv/Scripts/python.exe local-dev/seed_demo_accounts.py --reset

Then start the backend with the printed command. Credentials are in
``local-dev/DEMO_ACCOUNTS.md``.
"""

from __future__ import annotations

import argparse
import os
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT.parent / 'current-website' / 'DIgital-Club'
DB_PATH = ROOT / '.demo_accounts.sqlite'
UPLOADS = ROOT / '.demo_uploads'

PASSWORD_FREE = 'DemoFree!2026'
PASSWORD_PREMIUM = 'DemoPremium!2026'
PASSWORD_ADMIN = 'DemoAdmin!2026'

FREE_EMAIL = 'demo.free@kiut.ac.tz'
PREMIUM_EMAIL = 'demo.premium@kiut.ac.tz'
ADMIN_EMAIL = 'demo.admin@kiut.ac.tz'


def current_demo_semester():
    """A semester that is active whenever this seed is run.

    The production semester is administrator-configured. A disposable demo
    should not expire because it was created months earlier, so use the current
    academic half-year and label it as a normal club semester.
    """
    today = date.today()
    if today.month >= 7:
        start = date(today.year, 7, 1)
        end = date(today.year, 12, 31)
        label = f'Semester 1 · {today.year}/{str(today.year + 1)[-2:]}'
    else:
        start = date(today.year, 1, 1)
        end = date(today.year, 6, 30)
        label = f'Semester 2 · {today.year - 1}/{str(today.year)[-2:]}'
    return label, start, end


def ensure_account(*, email, password, role, profile):
    from app import db
    from app.models import Member, User

    user = User.query.filter_by(email=email).first()
    if user is None:
        user = User(email=email, role=role)
        db.session.add(user)
        db.session.flush()
    else:
        user.role = role

    user.is_approved = True
    user.is_active_account = True
    user.set_password(password)

    member = Member.query.filter_by(user_id=user.id).first()
    if member is None:
        member = Member(user_id=user.id, full_name=profile['full_name'])
        db.session.add(member)
        db.session.flush()
    for field, value in profile.items():
        setattr(member, field, value)
    if not member.member_id_number:
        member.generate_member_id()
    db.session.flush()
    return user, member


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        '--reset',
        action='store_true',
        help='delete the disposable demo database before seeding',
    )
    args = parser.parse_args()

    if os.environ.get('FLASK_ENV', '').lower() == 'production':
        raise SystemExit('Refusing to seed demo accounts with FLASK_ENV=production.')

    if args.reset and DB_PATH.exists():
        DB_PATH.unlink()

    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    UPLOADS.mkdir(parents=True, exist_ok=True)

    os.environ.update(
        {
            'FLASK_ENV': 'development',
            'SECRET_KEY': 'local-demo-accounts-secret-only',
            'DATABASE_URL': 'sqlite:///' + DB_PATH.as_posix(),
            'QUIZ_REMINDER_RUN_ON_REQUEST': '0',
            'RATELIMIT_ENABLED': '0',
            'SESSION_COOKIE_SECURE': '0',
            'REMEMBER_COOKIE_SECURE': '0',
        }
    )

    sys.path.insert(0, str(BACKEND))
    os.chdir(BACKEND)

    import app.models  # noqa: E402,F401
    from app import create_app, db  # noqa: E402
    from app.models import MembershipPayment, SystemSettings  # noqa: E402
    from app.time_utils import utc_now  # noqa: E402

    application = create_app()
    # Keep generated digital IDs and any demo uploads out of the repository's
    # tracked static assets.
    application.config['UPLOAD_FOLDER'] = str(UPLOADS)
    os.makedirs(os.path.join(UPLOADS, 'digital_ids'), exist_ok=True)

    with application.app_context():
        db.create_all()

        semester_label, semester_start, semester_end = current_demo_semester()
        SystemSettings.set_setting('premium_fee', '10000', 'Digital Club Premium price per semester')
        SystemSettings.set_setting('premium_semester_label', semester_label, 'Demo Premium semester label')
        SystemSettings.set_setting('premium_semester_start', semester_start.isoformat(), 'Demo Premium semester start')
        SystemSettings.set_setting('premium_semester_end', semester_end.isoformat(), 'Demo Premium semester end')
        SystemSettings.set_setting(
            'premium_mobile_money_instructions',
            'Demo environment: no live mobile-money provider is connected. Contact the Digital Club office for the current payment details.',
            'Demo mobile-money instructions',
        )
        SystemSettings.set_setting(
            'premium_manual_instructions',
            'Demo environment: pay at the Digital Club office during office hours and keep the receipt.',
            'Demo manual-payment instructions',
        )
        SystemSettings.set_setting('premium_proof_required', '0', 'Proof is optional in the demo seed')

        admin, admin_member = ensure_account(
            email=ADMIN_EMAIL,
            password=PASSWORD_ADMIN,
            role='admin',
            profile={
                'full_name': 'Neema Mushi',
                'title': 'Club Administrator',
                'bio': 'Demo administrator account. This profile exists so the admin can also review the member dashboard.',
                'phone': '+255 700 000 003',
                'course': 'Bachelor of Information Technology',
                'year': 'Year 4',
                'status': 'student',
                'profile_visibility': 'private',
                'discoverable': False,
            },
        )
        _free_user, free_member = ensure_account(
            email=FREE_EMAIL,
            password=PASSWORD_FREE,
            role='student',
            profile={
                'full_name': 'Amina Juma',
                'title': 'Frontend Developer',
                'bio': 'Second-year computer science student interested in web interfaces, design systems and community projects.',
                'phone': '+255 700 000 001',
                'course': 'Bachelor of Computer Science',
                'year': 'Year 2',
                'status': 'student',
                'areas_of_interest': 'Web development, UI design, Open source',
                'github': 'https://github.com/demo-amina',
                'profile_visibility': 'public',
                'discoverable': True,
            },
        )
        _premium_user, premium_member = ensure_account(
            email=PREMIUM_EMAIL,
            password=PASSWORD_PREMIUM,
            role='student',
            profile={
                'full_name': 'Baraka Mwita',
                'title': 'Backend Developer',
                'bio': 'Third-year software engineering student building APIs and learning cloud infrastructure.',
                'phone': '+255 700 000 002',
                'course': 'Bachelor of Software Engineering',
                'year': 'Year 3',
                'status': 'student',
                'areas_of_interest': 'Python, APIs, Cloud computing',
                'github': 'https://github.com/demo-baraka',
                'profile_visibility': 'public',
                'discoverable': True,
            },
        )

        # Replace only the demo accounts' payment history. Re-running the seed
        # must not accumulate duplicate Premium records.
        MembershipPayment.query.filter(
            MembershipPayment.member_id.in_([free_member.id, premium_member.id, admin_member.id])
        ).delete(synchronize_session=False)

        premium_payment = MembershipPayment(
            member_id=premium_member.id,
            amount=10000,
            payment_date=date.today() - timedelta(days=5),
            start_date=semester_start,
            end_date=semester_end,
            payment_method='mobile_money',
            notes='Demo seed: verified Digital Club Premium membership.',
            recorded_by=admin.id,
            status='verified',
            plan='premium',
            semester=semester_label,
            reference='DEMO-PREMIUM-0001',
            source='admin',
            verified_by=admin.id,
            verified_at=utc_now(),
        )
        db.session.add(premium_payment)
        db.session.commit()

        print('')
        print('Demo accounts seeded into a disposable development database.')
        print(f'Database: {DB_PATH}')
        print('')
        print('Free member')
        print(f'  Email:    {FREE_EMAIL}')
        print(f'  Password: {PASSWORD_FREE}')
        print('')
        print('Premium member')
        print(f'  Email:    {PREMIUM_EMAIL}')
        print(f'  Password: {PASSWORD_PREMIUM}')
        print(f'  Semester: {semester_label} ({semester_start.isoformat()} to {semester_end.isoformat()})')
        print('')
        print('Administrator')
        print(f'  Email:    {ADMIN_EMAIL}')
        print(f'  Password: {PASSWORD_ADMIN}')
        print('')
        print('Start the backend against this database from the repository root:')
        print('  current-website/DIgital-Club/.venv/Scripts/python.exe local-dev/run_demo_server.py')
        print('')
        print('These credentials are for local development only. Never enable them in production.')


if __name__ == '__main__':
    main()
