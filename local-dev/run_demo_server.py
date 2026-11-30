"""Run the Flask API against the disposable demo-account database.

Start this after ``seed_demo_accounts.py``. It deliberately overrides the
database URL and upload folder so demo logins do not touch the repository's
tracked upload assets or any normal development database.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT.parent / 'current-website' / 'DIgital-Club'
DB_PATH = ROOT / '.demo_accounts.sqlite'
UPLOADS = ROOT / '.demo_uploads'

if not DB_PATH.exists():
    raise SystemExit(
        'Demo database not found. Run local-dev/seed_demo_accounts.py first.'
    )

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

from app import create_app  # noqa: E402

application = create_app()
application.config['UPLOAD_FOLDER'] = str(UPLOADS)
os.makedirs(os.path.join(UPLOADS, 'digital_ids'), exist_ok=True)

if __name__ == '__main__':
    port = int(os.environ.get('DEMO_PORT', '5051'))
    application.run(host='127.0.0.1', port=port, debug=False)
