# Payments, Reconciliation and Leadership Permissions

**Scope:** the existing Flask backend in `current-website/DIgital-Club/` and the
React console in `new-website-design/`. Nothing was replaced: Premium plans,
semester configuration, `MembershipPayment` claims, `api_role_required` and
`CompetitionJudge` are extended.

## 1. What changed

### Backend

| Area | File | Purpose |
| --- | --- | --- |
| Positions and permissions | `app/leadership.py` | Eight club positions, a granular permission set per position, `permissions_for()`, `api_permission_required()` and append-only audit helper. |
| Data model | `app/models.py` | New `LeadershipAppointment`, `ReceivedTransaction`, `PaymentDispute`, `JudgeInvitation`, `AuditEvent`; claim columns on `MembershipPayment`. |
| Reconciliation | `app/services/reconciliation.py` | Reference normalisation, duplicate rules, atomic transaction consumption, Premium activation, rejection and reversal. |
| Configuration | `app/services/subscriptions.py` | Lipa Number, recipient name, enabled providers and provider labels, added to `payment_config()`. |
| Finance API | `app/api/finance.py` | Overview, transaction register, claims, evidence, approve/reject, match, reverse. |
| Leadership API | `app/api/leadership.py` | Appointment list/create/end and the caller's effective permissions. |
| Judging API | `app/api/judging.py` | Invite a leader, revoke, list own invitations and assignments, accept/decline. |
| Member claim | `app/api/member.py` | Provider, claim type and private evidence upload routed through the reconciliation service. |
| Admin review | `app/api/admin.py` | Existing verify endpoint now delegates provider claims to the reconciliation service. |
| Migration | `migrations/versions/g20261202120000_payments_leadership.py` | Additive tables and columns. |
| Tests | `tests/test_reconciliation.py` | 13 tests: reconciliation rules and API permission enforcement. |

### Frontend

| File | Purpose |
| --- | --- |
| `src/lib/financeApi.ts` | Finance API client. |
| `src/pages/admin/FinanceDesk.tsx` | Transaction register, record-payment form, claim review and rejection reason. |
| `src/pages/member/Membership.tsx` | Official Lipa Number, channel selection and screenshot/receipt choice. |

## 2. Payment lifecycle

```
member pays Lipa Number
        │
        ├── submits reference ──────────────► MembershipPayment(status=pending,
        │                                       claim_type=transaction_id)
        │                                          │
        │                                          ├── matching received payment exists?
        │                                          │       ├── yes → consume + verify + activate
        │                                          │       └── no  → awaiting reconciliation
        │
        └── uploads screenshot/receipt ─────► MembershipPayment(status=pending,
                                                claim_type=screenshot|receipt,
                                                evidence_path=private file)

Treasurer records received payment
        │
        ├── reference already claimed by exactly one member → consume + activate
        ├── no claim → stays available
        └── more than one claim → transaction marked disputed, manual review
```

A claim never activates Premium. A received transaction can fund exactly one
payment: enforced by a conditional status update and unique constraints on
`received_transaction.consumed_payment_id` and
`membership_payment.received_transaction_id`.

Validation on approval: provider equality, amount equal to the configured
Premium price, currency TZS, and a transaction that is still available.

## 3. Leadership permissions

| Position | Key capabilities | Explicitly denied |
| --- | --- | --- |
| Chairperson / Vice Chairperson | All modules; appointments; financial corrections | — |
| Treasurer | Finance and membership, transaction register, approvals, disputes, corrections, member management | Courses, quizzes, competitions, leadership appointments |
| Project Manager | Courses, quizzes, competitions, projects, judge invitations, results | Finance, payment evidence, financial settings |
| Secretary | Read-only views of members, finance, learning, competitions, reports | Every create/update/approve/delete |
| Communication and Branding | Gallery, announcements, news, event communications | Finance, courses, judging |
| Coordination Officer | Member view, project view, competition view, accepted judging | Finance, course administration |
| Event Planner | Event coordination and member view | Finance, courses, projects, competitions |

`GET /api/v1/me/permissions` returns the effective permissions. Every finance
route resolves a permission, not a role string.

**Bootstrap rule:** an existing `admin` account with no active appointment keeps
full access so the running site is not locked out before the first appointment.
Once an appointment exists, that account's permissions come from the position —
appointing an admin as Treasurer removes their course access. Documented in
`app/leadership.py`.

## 4. API summary

| Method | Route | Permission |
| --- | --- | --- |
| GET | `/api/v1/admin/finance/overview` | `finance.view` |
| GET/POST | `/api/v1/admin/finance/transactions` | `finance.transactions.view` / `.create` |
| GET | `/api/v1/admin/finance/transactions/<id>` | `finance.transactions.view` |
| POST | `/api/v1/admin/finance/transactions/<id>/match` | `finance.transactions.create` |
| POST | `/api/v1/admin/finance/transactions/<id>/reverse` | `finance.transactions.correct` |
| GET | `/api/v1/admin/finance/claims` | `finance.payments.review` |
| GET | `/api/v1/admin/finance/claims/<id>` | `finance.payments.review` |
| GET | `/api/v1/admin/finance/claims/<id>/evidence` | `finance.payments.review` |
| POST | `/api/v1/admin/finance/claims/<id>/approve` | `finance.payments.approve` |
| POST | `/api/v1/admin/finance/claims/<id>/reject` | `finance.payments.reject` |
| GET/POST | `/api/v1/admin/leadership` | `admin.accounts.view` / `admin.roles.manage` |
| POST | `/api/v1/admin/leadership/<id>/end` | `admin.roles.manage` |
| GET | `/api/v1/me/permissions` | signed in |
| GET/POST | `/api/v1/admin/competitions/<id>/judge-invitations` | `competitions.assign_judges` |
| POST | `/api/v1/admin/judge-invitations/<id>/revoke` | `competitions.assign_judges` |
| GET | `/api/v1/member/judging` | signed in |
| POST | `/api/v1/member/judging/invitations/<id>/accept` or `/decline` | signed in, invitee |

## 5. Configuration

System settings (`SystemSettings`), editable by finance settings holders:

| Key | Meaning |
| --- | --- |
| `premium_fee` | Premium price, default 10000 |
| `premium_lipa_number` | Official Lipa Number shown to members |
| `premium_lipa_name` | Registered recipient name |
| `premium_providers` | Comma separated enabled channels, e.g. `mixx,mpesa` |
| `premium_mobile_money_instructions` / `premium_manual_instructions` | Instructions shown before paying |
| `premium_semester_label` / `_start` / `_end` | Semester period |

No provider API is called. Reconciliation is manual: the Treasurer records
what the club actually received. A future provider integration can submit
verified transactions through the same service, but no endpoint or credential
for that exists yet.

Evidence files are stored under `instance/payment_evidence/`, outside the
publicly served `static/` tree, and are served only to `finance.payments.review`
holders.

## 6. Tests and checks run

| Check | Result |
| --- | --- |
| `.venv/Scripts/python.exe -m unittest tests.test_reconciliation` | 13 tests, OK (includes 401/403/200 checks on the finance API) |
| App import and `db.create_all()` on SQLite | 67 tables, 384 routes |
| `flask db upgrade f20261130120000:g20261202120000 --sql` (PostgreSQL dialect) | Renders all tables, columns and constraints |
| Frontend `npx tsc -b --noEmit` | exit 0 |

**Not validated:** the full Alembic chain cannot be replayed from an empty
database because the first migration (`b033ca5044ab`) expects an existing
schema; this predates the change. The migration was rendered for PostgreSQL but
not applied to a live PostgreSQL instance. No browser test of the new console
page was possible because the Flask app is not running in this environment.

## 7. Known limitations

- The legacy demo `Payments` page (`/admin/payments`) still renders sample
  records; the new workspace is `/admin/finance-desk`.
- Navigation is not yet filtered by effective permissions; direct API access is
  denied by the backend regardless.
- Dispute/correction submission from the member UI and the full dispute
  resolution screen are not built; the model and audit fields exist.
- Judge evaluation screens reuse the existing competition scoring pages; the new
  invitation list is available through the API only.
- No email or SMS notification is sent; the existing notification service was
  not modified.
