# Local demo accounts

These accounts exist only for local development and browser verification. They are created in the disposable database `local-dev/.demo_accounts.sqlite`, never in the production database.

> **Development-only warning:** never enable, copy, or seed these credentials in production. The seed script refuses to run with `FLASK_ENV=production` and always writes to the local `local-dev` database.

## Accounts

| Experience | Email | Username | Password | Role | Membership |
|---|---|---|---|---|---|
| Free member | `demo.free@kiut.ac.tz` | `demo.free` | `DemoFree!2026` | Member (`student`) | Free |
| Premium member | `demo.premium@kiut.ac.tz` | `demo.premium` | `DemoPremium!2026` | Member (`student`) | Digital Club Premium (verified) |
| Administrator | `demo.admin@kiut.ac.tz` | `demo.admin` | `DemoAdmin!2026` | Administrator (`admin`) | Free, with a private member profile for dashboard switching |

Either the email address or the username signs in to the same account. Usernames
are the part of the demo email before `@` and are matched case-insensitively.

The Premium record is verified in the demo database and uses a semester derived from the day the seed runs. The administrator starts at `/admin` after login and can use **Switch to Member Dashboard** in the account popup.

## Seed / reset

From the repository root:

```bash
# Create or update the three accounts (idempotent)
current-website/DIgital-Club/.venv/Scripts/python.exe local-dev/seed_demo_accounts.py

# Delete the disposable demo database and recreate it from scratch
current-website/DIgital-Club/.venv/Scripts/python.exe local-dev/seed_demo_accounts.py --reset
```

The script prints the exact credentials again when it completes. It updates the three accounts by email and replaces only their demo payment records, so repeated runs do not create duplicate users.

## Run the demo backend

```bash
current-website/DIgital-Club/.venv/Scripts/python.exe local-dev/run_demo_server.py
```

This listens on `127.0.0.1:5051` and keeps demo-generated digital IDs in `local-dev/.demo_uploads`, away from tracked assets. The React development server's proxy targets `5051`, so start the frontend separately with `npm run dev` from `new-website-design`.
