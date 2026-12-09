"""Configure Premium price/providers in the disposable demo database only."""

from __future__ import annotations

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT.parent / 'current-website' / 'DIgital-Club'
DB_PATH = ROOT / '.demo_accounts.sqlite'

if not DB_PATH.exists():
    raise SystemExit('Demo database not found. Run local-dev/seed_demo_accounts.py first.')

os.environ.update(
    {
        'FLASK_ENV': 'development',
        'SECRET_KEY': 'local-demo-accounts-secret-only',
        'DATABASE_URL': 'sqlite:///' + DB_PATH.as_posix(),
        'RATELIMIT_ENABLED': '0',
    }
)

sys.path.insert(0, str(BACKEND))
os.chdir(BACKEND)

from app import create_app, db  # noqa: E402
from app.models import SystemSettings  # noqa: E402

application = create_app()
with application.app_context():
    SystemSettings.set_setting('premium_fee', '10000')
    SystemSettings.set_setting('premium_providers', 'mixx,mpesa')
    SystemSettings.set_setting('premium_lipa_number', '123456')
    db.session.commit()
    print('premium_fee =', SystemSettings.get_setting('premium_fee'))
    print('premium_providers =', SystemSettings.get_setting('premium_providers'))
