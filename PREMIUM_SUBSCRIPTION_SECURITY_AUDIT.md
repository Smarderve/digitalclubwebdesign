# Digital Club Premium — Subscription Security & Data-Integrity Audit

**Audited commit:** `54fe745` — `feat: integrate membership plans and improve dashboard settings`  
**Repository:** `C:\Users\Smarderve\Desktop\Projects\Digital Club`  
**Audit date:** 30 November 2026  
**Audit type:** Read-only technical, security and data-integrity review. No application code, schema, records, history, staging or commits were changed. The only file written is this report.

---

## Executive verdict

**PASS WITH CONDITIONS — the architecture is sound, but the feature is not production-ready until the five High findings are fixed.**

The implementation correctly reuses Flask-Login, the existing `/api/v1` architecture, CSRFProtect, the origin gate and the process-local rate limiter. Membership identity is derived from the session, member payment records cannot be addressed by another member's ID, and every administrative endpoint is role-guarded. Pending and rejected payments genuinely do not grant Premium.

However, the review found:

- Uploaded payment proofs are written beneath the Flask static directory and are therefore reachable without authentication.
- The member UI presents a hardcoded TSh 10,000 price instead of the server-configured price.
- Transaction references have no uniqueness or duplicate detection, allowing the same receipt to be claimed more than once.
- The verification endpoint exists, but the administrative UI does not use it; the primary React Payments screen is still demo data.
- Verification history can be changed or deleted through legacy admin routes without an immutable audit trail, including a GET-based deletion endpoint.

No **Critical** finding was confirmed under the current exposure assumptions, because proof filenames are not directory-listed and require knowledge or guessing of the URL. **H1 should still be treated as release-blocking:** if any proof URL is discovered, shared or indexed, the exposure of financial documents becomes direct and unauthenticated.

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 5 |
| Medium | 9 |
| Low | 5 |

**Conditions for approval:** fix H1–H5 before any production use, and address M1–M4 before accepting real payments. The existing auth/CSRF/role model does not need to be replaced.

---

## 1. Scope and method

Reviewed:

- The full commit diff and all 16 changed files.
- `app/models.py`, `app/services/subscriptions.py`, `app/services/members.py`.
- Member payment endpoints in `app/api/member.py`.
- Admin payment endpoints in `app/api/admin.py`.
- Premium settings in `app/routes/admin.py` and `app/templates/admin/settings.html`.
- Flask configuration, CSRF, origin enforcement, static-file mapping and upload directories.
- React membership page, plans data, API client, dashboard, navigation and admin Payments screen.
- Migration `f20261130120000_premium_subscriptions.py`.
- Focused tests and the Phase 8 member test harness.

Git state at audit time:

- `HEAD` is `54fe745b906ca7cbec3e5f1a36dd29aa558b8640`.
- `git show 54fe745 --check` reported no whitespace errors.
- No tracked files are modified.
- Untracked files are the pre-existing audit documents, local tooling and the focused membership tests. They were preserved.
- `flask db heads` reports `f20261130120000 (head)`.

No request was made against production data, and no payment record was read or changed.

---

## 2. Findings

### Critical

None confirmed.

> **Caveat:** H1 is a confidentiality issue on financial evidence. It should be re-classified as Critical if a proof URL can be obtained from logs, browser history, a shared link, a referrer header, or a directory listing on the deployment host.

---

### High

#### H1 — Payment proofs are publicly served from the Flask static directory

**Evidence**

- `app/__init__.py:387` sets `UPLOAD_FOLDER` to `app/static/uploads`.
- `app/api/member.py:639–643` stores proofs as `membership_proofs/member-<member_id>-<unix_seconds>.<ext>` beneath that folder.
- Flask therefore serves these files at `/static/uploads/membership_proofs/<filename>` through its normal static route, with no login check.
- `app/api/admin.py:443–457` correctly protects `/api/v1/admin/membership/payments/<id>/proof`, but that control is bypassed by the public static URL.
- Filenames are predictable: member ID is sequential, and the timestamp is the submission second. They are not random.

**Impact**

An unauthenticated attacker who guesses or obtains a path can download a member's receipt or payment screenshot. Such files commonly contain names, phone numbers, transaction references, balances or bank details. There is no member consent flow for public receipt publication, and no expiry or cleanup.

**Recommendation**

1. Store proofs outside `app/static`, e.g. `instance/private/membership_proofs` or a configured private directory.
2. Generate names with `secrets.token_urlsafe(24)`; never encode member ID or time in the public name.
3. Serve exclusively through the authenticated admin endpoint with `send_file(..., as_attachment=True)`.
4. Add cleanup/retention for rejected, deleted and old files.
5. Until fixed, deny `/static/uploads/membership_proofs/` at the reverse proxy and confirm no existing files are publicly reachable.

---

#### H2 — Displayed Premium price is hardcoded and can diverge from the server price

**Evidence**

- `new-website-design/src/features/membership/plans.ts:9–10` hardcodes `PREMIUM_PRICE = 10000` and `PREMIUM_PRICE_LABEL = 'TSh 10,000'`.
- The label is rendered at `Membership.tsx:309`, `:333`, `:419`, `:447`, `:477` and `:569`.
- The server returns the authoritative price in `config.plan.price` (`app/services/subscriptions.py:101–109`) and records that price in `app/api/member.py:679`.
- `config.plan.price` is never rendered by the React page. The `PREMIUM_PRICE` constant is also unused.
- Administrators can change `premium_fee` at `app/routes/admin.py:2493–2516`.

**Impact**

If the club changes the configured fee, the member sees TSh 10,000 in the plan card, checkout dialog, confirmation checkbox and payment instructions, while the server records the new amount. The member can pay an amount different from the one the UI promised. This is a financial-presentation integrity failure and undermines the “server-authoritative” claim.

**Recommendation**

- Format and render `config.plan.price` everywhere, including the card, dialog, confirmation and instructions.
- Remove or clearly mark the constants as presentation fallbacks only.
- Add a test that changes `premium_fee` and asserts the rendered/returned UI price follows it.
- If TSh 10,000 is a fixed product rule, remove `premium_fee` editability instead of maintaining two sources of truth.

---

#### H3 — Transaction references are not unique or checked for reuse

**Evidence**

- `MembershipPayment.reference` is a plain `String(80)` with no unique constraint (`app/models.py:708`).
- Submission validates only a minimum length of four characters and trims the string (`app/api/member.py:664–666`).
- Before insert, the code checks only for an existing **pending** payment for the same member (`:653–658`). It does not query whether the reference already exists for any member or semester.
- The admin queue displays the reference but provides no duplicate warning (`app/api/admin.py:363–405`).

**Impact**

The same mobile-money or bank reference can be submitted by multiple accounts, or by one account in multiple semesters. A receipt can be claimed twice and approved twice if the administrator does not manually reconcile every reference. This is a direct payment-fraud path.

**Recommendation**

- Normalize references (trim, collapse whitespace, uppercase where appropriate).
- Add a database uniqueness rule scoped to what the provider guarantees. At minimum, reject an exact normalized reference already present for another member or another non-rejected payment.
- If providers allow reuse over time, use a unique key on `(reference, semester)` and show a duplicate warning, not only a hard rejection.
- Add tests for cross-member reuse and repeat submission.
- Consider requiring the payer name or last four digits for manual verification.

---

#### H4 — Admin verification is implemented only as an API; the admin UI is still demo data

**Evidence**

- The real endpoints are `GET /api/v1/admin/membership/payments`, `POST /api/v1/admin/membership/payments/<id>/verify` and the proof route (`app/api/admin.py:390–457`).
- The React admin Payments page imports `demoPayments` and initializes rows from it (`new-website-design/src/pages/admin/Payments.tsx:3,14`), with a visible `<DemoNotice />` at `:128`.
- It has no pending-verification queue, no approve/reject actions, no proof viewer and no calls to the admin API.
- The legacy Jinja admin payments page lists every payment but derives its badge only from dates (`app/templates/admin/payments.html:199–207`); a pending member submission can appear as “Future” or “Expired” and has no verification action.

**Impact**

The normal administrative interface cannot review or activate a member's payment. The only path is direct API use or a custom client. This makes the feature operationally incomplete and increases the chance that staff use the legacy edit/delete screens instead, which bypasses the verification model.

**Recommendation**

- Add a real “Pending verification” queue to the React admin Payments page or a dedicated page: member, amount, semester, reference, submitted time, proof preview, Approve, Reject with reason.
- Show payment lifecycle status (`pending`, `verified`, `rejected`) separately from date state (`active`, `future`, `expired`).
- Never render demo payment rows as if they were real records.
- Add reviewer identity to the admin payload and UI.
- Add an integration test that drives the queue from pending to approved.

---

#### H5 — Legacy admin edit/delete routes can alter entitlement and erase verification history without audit

**Evidence**

- `app/routes/admin.py:2357–2377` allows an administrator to edit amount, payment date, start date, end date and method on any payment, including a verified one. It does not update `verified_by`, `verified_at`, `status` or `source`, and writes no audit event.
- `app/routes/admin.py:2380–2392` deletes any payment record through a **GET** route. Flask-WTF CSRF protection applies to unsafe methods only, so this deletion is not CSRF-protected.
- `app/templates/admin/payments.html` links directly to that GET deletion URL.
- No audit-log table or append-only event stream exists. The only evidence is the mutable `MembershipPayment` row, `verified_by` and `verified_at`.
- The admin API itself records reviewer and timestamp (`app/api/admin.py:428–438`), but that record can be changed or removed by the legacy routes.

**Impact**

- Changing `start_date`/`end_date` can grant or revoke Premium without a verification decision.
- Deleting a verified payment immediately returns the member to Free and destroys the financial/audit record.
- A cross-site top-level link can trigger the GET deletion while an administrator is signed in (SameSite Lax permits cookies on top-level navigation). The attacker needs the admin to click a link, but no token is required.
- Rejection reasons and proof references are lost if the row is deleted.

**Recommendation**

- Remove GET deletion; require `POST`/`DELETE` with CSRF and an explicit confirmation payload.
- Do not allow deletion of verified or pending records. Use a reversible `voided`/`revoked` state with actor, timestamp and reason.
- Add an immutable `membership_payment_event` audit table for submit, approve, reject, void, edit and delete.
- Treat `start_date`/`end_date` changes as a privileged action that records before/after values and the actor.
- Do not expose legacy edit/delete actions for member-submitted payments.

---

### Medium

#### M1 — The ORM and database default for new payments is `verified` (fail-open)

**Evidence:** `app/models.py:701–703` sets `default='verified', server_default='verified'`. The migration also installs that server default (`migrations/versions/f20261130120000_premium_subscriptions.py:19–22`).

The backfill is correct for legacy rows, but leaving the default permanently means any future code path that omits `status` silently creates an entitled payment. The safe invariant is “new records are pending unless an explicit administrative action marks them verified.”

**Recommendation:** after the backfill, change the model default to `pending`; set `verified` only in the explicit admin-recorded payment path. Drop the permanent server default or replace it with `pending`.

---

#### M2 — Entitlement and expiry use UTC dates while semester configuration uses application-local dates

**Evidence**

- `app/services/subscriptions.py:70` uses `app_now_naive().date()` (Africa/Nairobi, UTC+3 by default).
- `app/models.py:207`, `:730`, `:735` and `:740` use `datetime.utcnow().date()`.
- The project's own `app/time_utils.py` warns that schedule/window values must use application-local time and that mixing the two families is a three-hour error at every boundary.

**Impact:** for the first three hours of a local day, `has_valid_membership`, `is_active`, `is_expired`, `days_remaining` and `get_days_since_expiration` use the previous UTC date. A membership can remain active for up to three hours after local expiry, and activation can be delayed by up to three hours at the semester start. The API can disagree with the semester label it displays.

**Recommendation:** use one clock helper for all membership date comparisons. Pass `app_now_naive().date()` (or a helper) into model methods rather than calling `datetime.utcnow()` directly.

---

#### M3 — Concurrent submissions and approvals have no database-level protection

**Evidence**

- Submission checks `get_pending_payment()` at `app/api/member.py:653` and inserts at `:693–694`. There is no unique constraint on one pending row per member.
- Approval checks `status != 'pending'` at `app/api/admin.py:417` and commits at `:439`. There is no `SELECT ... FOR UPDATE`, conditional update or version column.
- Two simultaneous submissions can both pass the check and create two pending rows. Two simultaneous admin decisions can both pass the status check; the last commit wins, and an approve/reject race can end either way.

**Impact:** duplicate pending records, two verified rows for one claim, or a rejection/approval outcome that does not match the response an administrator saw. The entitlement is boolean so this does not double money, but history and audit become inconsistent.

**Recommendation:** add a partial unique index for pending rows per member (where supported), or serialize with a row lock/conditional update (`UPDATE ... WHERE status='pending'` and check `rowcount`). Return `409` on lost races and test concurrent requests.

---

#### M4 — “Latest payment” can be a future renewal, and stale-semester approvals can activate an already-expired period

**Evidence**

- `get_latest_payment()` orders verified rows by `end_date DESC` only (`app/models.py:231–235`). It does not prefer the payment covering today.
- The member page renders the latest verified row as current plan detail (`Membership.tsx:220–232`), including reference, activation and expiry.
- Submission stores the configured semester dates at submission time (`app/api/member.py:676–682`). Approval does not check that those dates still cover today (`app/api/admin.py:428–432`).
- If a member renews early and the renewal is verified while the current payment is still active, `latest` is the future payment; the card can show a future “Valid from” date and future expiry while claiming current Premium access.
- If a payment is approved after its semester end, it is verified but immediately expired, and the member gains nothing.

**Impact:** misleading account information and support disputes. A future renewal can also make `get_days_since_expiration()` return zero because it subtracts from a future end date.

**Recommendation:** select the covering payment first (verified, `start_date <= today <= end_date`), then the most recent expired one, then the next future one; expose them separately (`current_payment`, `latest_payment`, `next_payment`). On approval, reject or flag a payment whose period has already ended, and notify the member.

---

#### M5 — Fallback semester dates are presented as if they were club-configured dates

**Evidence**

- `current_semester()` falls back to calendar half-years when the label or dates are missing/invalid (`app/services/subscriptions.py:74–88`) and returns `configured: false`.
- The React page never reads `config.semester.configured`; it only checks method configuration (`Membership.tsx:100–101,458,522`). The fallback label and dates are therefore shown as normal semester information.

**Impact:** a member can be asked to pay for a guessed semester while the club has not published an official period. That is a misleading payment instruction.

**Recommendation:** when `configured` is false, show a clear “semester not yet published” state and disable submission, or require explicit administrator confirmation. Do not silently treat fallback dates as official.

---

#### M6 — Proof validation checks only the filename extension; files are served inline

**Evidence:** `app/api/member.py:628–641` accepts extensions `png`, `jpg`, `jpeg`, `webp`, `pdf`; it does not inspect MIME type, magic bytes or content. The admin route serves with `send_file(path, as_attachment=False)` (`app/api/admin.py:456`), so a PDF is rendered inline.

**Impact:** a non-image payload renamed `.png` is stored; a PDF with active content is opened in the browser's PDF context. The extension allowlist prevents `.html`/`.svg` direct rendering, but content validation and a forced download disposition are still missing. Combined with H1, this is a stored-content risk.

**Recommendation:** validate magic bytes and decode images server-side; use a PDF parser/AV scan where available; serve with an explicit safe `Content-Type` and `Content-Disposition: attachment`; keep `X-Content-Type-Options: nosniff` on the response.

---

#### M7 — Upload resource limits are per-request only; rejected files are never cleaned up

**Evidence:** the 5 MB check happens after the request is parsed (`app/api/member.py:632–638`); Flask's global limit is 16 MB (`app/__init__.py:388`). `member_write` allows 60 requests/minute (`app/__init__.py:427`), so a member can attempt roughly 300 MB of uploads per minute per worker. `_save_payment_proof` writes the file before the database commit (`:674,693–694`), so a failed commit leaves an orphan. Rejection never deletes the proof.

**Impact:** disk exhaustion and long-lived retention of rejected/sensitive files. Rate limiting is process-local, so multiple workers multiply the effective limit.

**Recommendation:** reject oversize bodies before saving, add per-member storage quotas, randomize names, clean orphans on failed commits, and delete or retain proofs under an explicit retention policy. Use a shared rate-limit store before scaling workers.

---

#### M8 — Admin verification list is capped and omits the reviewer identity

**Evidence:** `app/api/admin.py:402` hard-limits results to 200 with no pagination; `_membership_payment_admin_payload` (`:363–387`) returns `verified_at` but not `verified_by` or verifier name. There is no filter for unassigned/old pending records.

**Impact:** once more than 200 member submissions exist, older pending payments are unreachable through the default queue. Auditors cannot tell from the API which administrator approved a payment without querying the database.

**Recommendation:** add pagination and an explicit pending count; return verifier identity (or a stable reviewer label) and support search by member/reference.

---

#### M9 — Legacy Jinja pages misstate pending/rejected records and “Total Paid”

**Evidence**

- `app/routes/member.py:596–603` passes every payment row to `member/membership.html`.
- That template computes `payments|sum(attribute='amount')` for “Total Paid” and labels rows by `payment.is_active()`/`is_expired()` only (`templates/member/membership.html:105–118`). Pending and rejected amounts are included in the total and displayed as “Future”/“Expired”.
- The admin payment list has the same date-only status logic (`templates/admin/payments.html:199–207`), so pending claims are not visually distinguished.

**Impact:** if the legacy pages remain reachable, members and administrators see pending money counted as paid and cannot identify unverified claims. This conflicts with the React page's accurate status badges.

**Recommendation:** either retire the legacy membership/payment pages or update them to show lifecycle status, exclude pending/rejected from “Total Paid”, and link to the verification queue.

---

#### M10 — Premium settings accept unvalidated price and date values

**Evidence:** `app/routes/admin.py:2493–2527` stores `premium_fee`, semester label/start/end and instructions without numeric/date/order validation. `premium_price()` silently falls back on invalid values (`app/services/subscriptions.py:54–60`); `current_semester()` silently falls back if dates are reversed (`:71–83`).

**Impact:** an administrator can believe they set a price or semester while the public UI uses a different fallback. A `0` or negative fee is clamped to zero rather than rejected.

**Recommendation:** validate the fee as a positive integer, validate both dates and require `end > start`, show validation errors in the settings page, and expose `configured` visibly in the member UI.

---

### Low

#### L1 — No database CHECK constraints for lifecycle values

`status`, `plan` and `source` are free-form strings (`app/models.py:701–712`). Only application code writes the expected values; a direct SQL/import mistake can create an unknown status that entitlement code treats as non-verified but admin code may display without explanation. Add `CHECK` constraints or enums.

#### L2 — Verifier foreign key has no deletion policy or identity snapshot

`verified_by` is a nullable FK to `user` (`app/models.py:713,721`) with no `ON DELETE`. Deleting an administrator who has verified payments can fail in PostgreSQL, and the row does not preserve the verifier's name if the account is later renamed or removed. Store a reviewer label or use a restricted deletion policy.

#### L3 — `recorded_by` has two meanings

A member submission stores the member's own user ID in `recorded_by` (`app/api/member.py:685`), while the field is documented as the administrator who recorded the payment (`app/models.py:696`). `source` disambiguates it, but exports and reports may describe it as “recorded by” and mislead staff. Use separate `submitted_by` and `recorded_by` fields or document the semantics in every consumer.

#### L4 — Rate limiting is process-local

The limiter stores counters in memory (`app/api/ratelimit.py:36–84`); multiple Gunicorn workers each enforce their own budget. This is already documented as R19, but it matters more for upload endpoints and administrative verification. Move to Redis or another shared store before scaling beyond one worker.

#### L5 — Tests are untracked, time-dependent and do not exercise the migration

`local-dev/test_membership_subscription.py` is untracked, uses `db.create_all()` rather than Alembic, and the approval test depends on the configured semester (`2026-09-01`–`2027-02-28`) still containing `date.today()`. It will fail after 28 February 2027. The suite also shares one database across tests, requiring manual reset logic. Commit the tests, build the schema with migrations in a dedicated test, and freeze the clock or derive the semester dynamically.

---

## 3. Database migration safety

**File:** `migrations/versions/f20261130120000_premium_subscriptions.py`  
**Revision:** `f20261130120000`, down revision `e20261127130000`. `flask db heads` confirms this is the current head.

### Upgrade behaviour

- Adds ten columns to `membership_payment`: `status`, `plan`, `semester`, `reference`, `proof_path`, `source`, `verified_by`, `verified_at`, `rejection_reason`.
- `status` is `NOT NULL` with server default `'verified'`; `plan` is `NOT NULL` with `'premium'`; `source` is `NOT NULL` with `'admin'`.
- Adds a foreign key `verified_by -> user.id` and an index on `(status, source)`.
- No existing column is dropped or rewritten. No row is deleted.

### Is defaulting existing rows to verified safe?

**Yes for this repository's history, with a caveat.**

Before this commit, the only application path that created a `MembershipPayment` was the admin add-payment form (`app/routes/admin.py:2308`), and `Member.has_valid_membership()` counted any payment covering today. There was no member-submission concept and no pending state. Treating every legacy row as verified preserves exactly the entitlement those rows already had; it does not newly activate a previously inactive member.

The caveat is that the migration cannot distinguish a legitimate historical admin record from a manually inserted/test record. If production contains imported or experimental payment rows, they will all become verified Premium entitlements. Before running in production:

1. Count and review existing `membership_payment` rows.
2. Identify zero/negative amounts, future-only periods, duplicates and test member numbers.
3. Back up the table and the payment proof directory.
4. Run the migration in a staging copy and compare `has_valid_membership` before/after for every member.

Legacy rows receive `verified_by = NULL` and `verified_at = NULL`; the UI falls back to `created_at`, but the audit trail cannot identify who verified them. That is expected but should be documented.

### Reversibility

The `downgrade()` drops all ten columns, including `status`, `reference`, `proof_path`, `verified_by`, `verified_at` and `rejection_reason`. It is structurally reversible but **not data-preserving**: every verification decision, rejection reason and proof reference is lost. A downgrade after real submissions would destroy the subscription audit trail and orphan proof files. Treat downgrade as a pre-launch-only operation and require a database backup.

### Compatibility

- Additive nullable columns and server defaults are compatible with PostgreSQL and SQLite. `batch_alter_table` handles SQLite table rebuilds.
- The named foreign key is safe for PostgreSQL; SQLite batch mode supports it.
- The `(status, source)` index helps the admin queue but not the hot member lookup by `member_id/status`; add a composite index if the payment table grows.
- No CHECK constraint prevents invalid statuses.
- No unique constraint prevents duplicate references or multiple pending rows.
- No `ON DELETE` policy exists for `verified_by`, which can complicate administrator deletion.
- The permanent `server_default='verified'` is a fail-open default for future inserts (M1).

### Verdict

**Upgrade safe for current data; backfill semantics correct; downgrade destructive; production pre-checks required.** The migration should also be amended (in a later implementation phase) to remove the permanent verified default and add reference/status constraints.

---

## 4. Payment security assessment

### Controls that work

- **Authentication:** `member_submit_membership_payment` is guarded by `@api_login_required` (`app/api/member.py:646–650`) and resolves the member from `current_user`, not from request input.
- **CSRF:** global `CSRFProtect` with `WTF_CSRF_HEADERS = ['X-CSRF-Token']` (`app/__init__.py:460–467`); the React client sends the session-bound token for non-GET requests (`new-website-design/src/lib/api.ts:63–72`). The multipart submission path uses the same header.
- **Origin gate:** state-changing requests with a foreign `Origin`/`Referer` are rejected (`app/__init__.py:476–494`), unless the request has no origin (non-browser clients), in which case CSRF still applies.
- **Rate limiting:** `member_write` is 60 requests/minute (`app/__init__.py:427`), and the endpoint is decorated at `app/api/member.py:648`.
- **Server-owned amount:** the client cannot submit an amount; the server records `premium_price()` (`app/api/member.py:679`).
- **Server-owned entitlement:** pending/rejected rows are excluded from `has_valid_membership` (`app/models.py:201–214`).
- **Member isolation:** the membership read and submission endpoints have no member ID parameter and query only `current_user.member` (`app/api/member.py:587–597,652`). A member cannot list another member's payments.
- **Admin proof endpoint:** guarded by `api_role_required('admin')`, applies `basename()` before joining the path, and is `no-store` (`app/api/admin.py:443–457`).

### Controls that do not work adequately

- **Proof confidentiality:** public static storage bypasses the admin-only route (H1).
- **Proof authenticity:** extension-only validation, no magic bytes/content inspection, inline PDF serving (M6).
- **Reference integrity:** no uniqueness or duplicate lookup (H3).
- **Upload abuse:** 5 MB per file, but no per-user quota, no cleanup, and a process-local rate limiter (M7, L4).
- **Price presentation:** client hardcode can disagree with the server amount (H2).

### IDOR and privilege escalation

No member-side IDOR was found in the subscription surface: the session member is the only subject, and payments are filtered by that member. The admin proof route accepts a payment ID, but the admin role check is applied before the lookup and the path is based on the stored record, not on a user-supplied filename. The public static route is the material bypass (H1).

Role escalation through the payment endpoints is not possible: no endpoint accepts a role or user ID, and `ADMIN_ONLY` derives the role from `current_user`.

### Secrets

No credentials, API keys or provider secrets were introduced in commit `54fe745`. The only test/mobile-money instructions are in the untracked local test seed, not in application code or the commit. The provider is not integrated, so there is no secret to leak yet.

---

## 5. Administrator verification assessment

### Strengths

- All three routes are guarded by `ADMIN_ONLY = api_role_required('admin')` (`app/api/admin.py:41,390–446`). Anonymous requests receive 401; non-admin roles receive 403 before any database mutation.
- Approval/rejection is server-side and does not accept a status from the client; the action is restricted to `approve`/`reject` (`:423–426`).
- Already-reviewed records return `409 PAYMENT_ALREADY_REVIEWED` (`:417–422`).
- Rejection requires a reason (`get_string(payload, 'reason', max_length=500)`) and stores it (`:433–438`).
- Approval stores `verified_by`, `verified_at` and clears `rejection_reason` (`:428–432`).
- The admin list is restricted to `source == 'member'` and validates the status filter (`:395–401`).
- Responses are `no-store`; API responses carry `X-Content-Type-Options: nosniff` (`app/__init__.py:510–517`).

### Gaps

- **No UI:** the React admin Payments page is demo-only (H4). The operational queue does not exist in the primary admin interface.
- **No immutable audit trail:** verification is only mutable row state. The legacy edit/delete routes can change or remove it (H5).
- **No concurrency protection:** two administrators can review the same pending row simultaneously; the last commit wins (M3).
- **No reviewer identity in the API payload:** `verified_at` is returned, `verified_by` is not (M8).
- **No pagination:** 200-row hard cap (M8).
- **No duplicate-reference warning:** the queue cannot detect a reused receipt (H3).
- **No source check on approval:** an admin could approve any row with `status='pending'`, including a future/admin-created row, although no current code creates such a row.
- **No notification:** approval/rejection does not notify the member; they discover it on refresh.

### Audit record preservation

The row preserves the decision, verifier ID and timestamp while it exists. Rejection reasons are preserved on the row. However, there is no append-only history, no before/after capture for edits, no proof-deletion record, and the GET delete route removes the entire record. This is not sufficient for financial audit.

---

## 6. Subscription lifecycle assessment

### Correct behaviour

- New members with no verified payment derive `free` (`app/services/subscriptions.py:126–136`).
- A pending submission stores `status='pending'` and does not satisfy `has_valid_membership` (`app/api/member.py:677–692`; `app/models.py:201–214`).
- A rejected submission remains in history and does not grant Premium (`app/api/admin.py:433–438`; `app/models.py:201–214`).
- Only a verified row covering today grants Premium.
- Expiry is evaluated at read time; an expired verified payment returns `state='expired'` and plan `free` (`app/models.py:216–229`; `app/services/subscriptions.py:126–136`).
- Manual renewal is possible while a verified membership exists; the UI disables a new submission only while a pending payment exists (`Membership.tsx:167–175,324–335`).
- Payment history retains prior verified and rejected rows in the member API (`app/api/member.py:590–597`).

### Risks

1. **Timezone mismatch (M2):** UTC date arithmetic vs local semester dates.
2. **Future renewal ambiguity (M4):** latest-by-end-date can show a future period as current; `get_days_since_expiration` can return 0 against a future payment.
3. **Stale-semester approval (M4):** verifying after semester end creates an already-expired entitlement.
4. **No same-semester duplicate guard:** a Premium member can submit another payment for the same configured semester; approval creates overlapping verified rows. No test covers this.
5. **Concurrency (M3):** duplicate pending rows or conflicting decisions under simultaneous requests.
6. **Fallback semester (M5):** unconfigured dates are silently treated as a real period.
7. **No grace/notification:** expiry is silent and depends on the next page load.
8. **No automatic renewal or provider callback:** manual renewal only, as intended; not a defect, but the operational process must be documented.

### Boundary semantics

`has_valid_membership` uses `start_date <= today <= end_date`, so the end date is inclusive. `is_expired` uses `today > end_date`. This is internally consistent for a date-only subscription, but the UTC/local mismatch shifts the effective boundary by three hours.

---

## 7. Frontend/backend consistency

| Item | Source of truth | Frontend behaviour | Assessment |
|---|---|---|---|
| Plan/tier | Server `plan_for_member` | Dashboard/nav use server plan; cards use server `state` | Correct |
| Price | Server `config.plan.price` | Hardcoded `TSh 10,000` in card, dialog, checkbox, instructions | **H2 — inconsistent** |
| Semester | Server `current_semester` | Uses `semester.label`; ignores `semester.configured` | Partly correct; M5 |
| Payment methods | Server `payment_config.methods` | Renders server methods/instructions; disables submit when unconfigured | Correct |
| Proof requirement | Server `proof_required` | Uses server flag for required/optional copy | Correct |
| Payment history | Server `payments[]` | Shows amount, method, reference, status, semester | Correct on React page |
| Current plan details | Server `latest_payment` | Renders latest verified row as current | **M4 — future renewal ambiguity** |
| Admin payments | Real API vs demo data | Demo rows, no verification actions | **H4 — not integrated** |
| Legacy member page | All rows | Sums pending/rejected into “Total Paid”, date-only status | M9 |
| Legacy admin page | All rows | Date-only status, no lifecycle state, edit/delete | H5/M9 |
| Notifications | No subscription notification | User sees result on next load | Outstanding |

Other observations:

- `PREMIUM_PRICE` in `plans.ts` is unused; the label is the only consumer. A single `formatCurrency(config.plan.price)` helper should replace both.
- The React payment dialog description and confirmation text repeat the hardcoded label, so a price change would require a rebuild.
- The admin React Settings screen is also demo data (`new-website-design/src/pages/admin/Settings.tsx`), while the real Premium configuration lives in the Jinja settings page. This should be documented for staff or unified.
- The membership page correctly labels pending and rejected states in the React payment history; this is the strongest presentation surface.

---

## 8. Architecture and security review

### Reuse of existing architecture

The implementation correctly extends the existing stack:

- Flask + SQLAlchemy + Alembic; one database; no second backend.
- Existing `api_bp` `/api/v1` routing and response envelope.
- Existing Flask-Login session; no JWTs or browser-stored identity.
- Existing `api_login_required` / `api_role_required`; no parallel auth system.
- Existing CSRFProtect, origin gate, rate limiter, `json_endpoint`, `no_store`.
- Existing `SystemSettings` for configuration.

### Positive security properties

- Server derives the member and the amount.
- Admin role is read from the session, not the request.
- Pending/rejected payments are not entitlement.
- Admin proof route prevents path traversal with `basename`.
- CSRF and origin checks cover state-changing API requests.
- Sensitive responses use `no-store`.

### Risks and architectural debt

- Sensitive uploads share the public static tree (H1).
- No provider abstraction or webhook verification boundary exists; adding a provider later must not be allowed to write `verified` directly without signature verification and replay protection.
- The legacy Jinja admin CRUD surface bypasses the new lifecycle (H5).
- The primary admin UI is demo-only (H4).
- No audit/event table.
- No idempotency key on submission or verification.
- No database constraints for status or reference.
- The app's process-local rate limit is insufficient for multi-worker deployment (L4).

---

## 9. Testing review

### The nine focused tests

`local-dev/test_membership_subscription.py` contains nine tests covering:

1. Free member gets Free plan and price.
2. Pending submission grants nothing.
3. Unconfirmed submission returns 422.
4. Admin approval activates Premium; duplicate approval returns 409.
5. Rejection leaves member Free and preserves the reason.
6. Expired Premium returns to Free.
7. Member cannot call admin verification (403).
8. Verified Premium can submit a renewal.
9. Proof upload is stored and visible to admin.

These are useful and passed 9/9 at implementation time. They correctly use an isolated SQLite database and do not touch `instance/dev_local.db`.

### Missing tests

- Migration upgrade/backfill/downgrade against a realistic legacy schema.
- CSRF rejection and foreign-origin rejection for submission and verification.
- Proof upload with a spoofed extension, wrong MIME, empty file, over-5 MB and over-16 MB.
- Anonymous and non-admin access to the admin proof endpoint.
- A member attempting to read another member's payment history (currently no route, but test the negative).
- Duplicate reference across members and across semesters.
- Duplicate pending submissions under concurrency; concurrent approve/reject race.
- Rejection then resubmission; approval after semester end; approval of a future semester.
- Exact start/end boundary and UTC/local boundary (freeze time).
- Same-semester renewal and overlapping verified payments.
- `get_latest_payment` when an early renewal exists.
- Admin list pagination beyond 200 and status filtering.
- Reviewer identity and immutable audit events.
- Rate-limit behavior for uploads.
- Admin UI verification queue (none exists).
- Frontend price rendering after `premium_fee` changes.
- `semester.configured == false` behavior.

### Phase 8 result: 48/49 — genuinely unrelated

The single failure is in `local-dev/test_phase8_member.py:383–392`. The route-sweep test replaces placeholders for `event_id`, `quiz_id`, `competition_id`, `election_id`, `team_id`, `notification_id`, `project_id` and `attempt_id`, but **not** `<int:member_id>`. The social route `/api/v1/member/follows/<int:member_id>/status` is therefore requested with the literal template angle brackets, Flask returns 404 before authentication runs, and the assertion expecting 401 fails.

This is a test-harness bug, not an application regression, and it is unrelated to the subscription changes. Adding `.replace('<int:member_id>', '1')` should resolve it. The test does not cover payment submission or verification.

---

## 10. Outstanding implementation work

1. **Private proof storage and serving** (H1).
2. **Server-authoritative price rendering** (H2).
3. **Reference normalization/uniqueness and duplicate detection** (H3).
4. **Real admin verification queue** (H4).
5. **Immutable payment audit trail and removal of legacy destructive routes** (H5).
6. **Safe payment defaults and DB constraints** (M1, M3, L1).
7. **Single membership clock** (M2).
8. **Current/next/expired payment semantics** (M4).
9. **Configured-semester gating** (M5).
10. **Proof content validation, retention and quotas** (M6, M7).
11. **Admin pagination and reviewer identity** (M8).
12. **Legacy Jinja page consistency** (M9).
13. **Settings validation** (M10).
14. **Provider abstraction and webhook verification** — still blocked on provider selection and credentials; no provider should be simulated.
15. **Member notifications for approval/rejection/expiry** — not implemented.
16. **Commit the focused tests and add migration/security cases** (L5).

---

## 11. Recommended fixes, ordered by priority

### P0 — before any production payment is accepted

1. Move payment proofs out of `app/static`; randomize filenames; serve only through an authenticated, `attachment` admin response; block the old static path at the proxy; inventory and remove/relocate existing files.
2. Render `config.plan.price` on every member surface; add a price-change test.
3. Normalize and enforce reference uniqueness; reject duplicates across members/semesters; add admin duplicate warnings.
4. Build the admin pending-verification queue and proof viewer; stop showing demo rows as real data.
5. Remove the GET delete route; require CSRF-protected POST/DELETE; disallow hard deletion of verified/pending records; add an append-only audit event table and record before/after values.

### P1 — before real volume or multi-worker deployment

6. Change the model/server default to `pending`; set `verified` only in the admin path.
7. Use `app_now_naive()` for every membership date comparison.
8. Add a partial unique index or conditional update for one pending submission per member; serialize approvals with a conditional update and return 409 on races.
9. Separate current, latest expired and next future payments; reject or flag approvals whose semester has already ended.
10. Disable/flag submissions when `semester.configured` is false.
11. Validate proof content and size before storage; force attachment serving; add per-member quota and cleanup.
12. Add pagination, pending counts and reviewer identity to the admin API/UI.

### P2 — hardening and completeness

13. Add CHECK constraints for `status`/`plan`/`source`; add a composite `(member_id, status)` index.
14. Define `verified_by` deletion behavior or store a reviewer snapshot.
15. Split `submitted_by` from `recorded_by`.
16. Update or retire the legacy Jinja membership/payment pages.
17. Validate Premium settings (positive integer fee, valid ordered dates).
18. Move rate limiting to a shared store before multi-worker deployment.
19. Commit the focused tests; add migration, security, concurrency, timezone and boundary coverage.
20. Design the provider adapter and webhook signature/replay model before integrating M-Pesa, Airtel Money or Mixx by Yas.

---

## 12. Final assessment by area

| Area | Result |
|---|---|
| Database migration | **Conditional pass** — additive and correct backfill for current history; destructive downgrade; fail-open default; no reference/status constraints. |
| Payment security | **Conditional fail** — strong auth/CSRF/role model and server amount; public proofs, hardcoded price and duplicate references block production. |
| Admin verification | **Conditional pass** — endpoints correctly role-guarded and state-checked; no UI, no immutable audit, concurrency race and legacy destructive routes. |
| Subscription lifecycle | **Conditional pass** — pending/rejected correctly excluded and expiry derived; timezone, future-renewal and stale-approval issues. |
| Frontend consistency | **Partial** — plan/state, semester, methods and status largely server-driven; price is not; admin UI is demo. |
| Testing | **Partial** — nine useful lifecycle tests; migration, security, concurrency, timezone, proof and admin-UI gaps. |
| Architecture | **Pass** — reuses Flask/SQLAlchemy/Flask-Login/API/CSRF; no duplicate backend or auth system; no secrets introduced. |

**Bottom line:** do not treat this as a completed, production-ready subscription system yet. The entitlement model is fundamentally correct, but the proof exposure, price inconsistency, reference replay and unaudited administrative mutation must be fixed before the club accepts real money through it. No application fixes were applied during this audit.
