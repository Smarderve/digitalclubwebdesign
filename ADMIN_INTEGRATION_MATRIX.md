# Admin Integration Matrix

**Scope:** `new-website-design/src/pages/admin/**` and `pages/quizmaster/*`
**Backend:** Flask API in `current-website/DIgital-Club/` (`/api/v1`)
**Last revalidation:** 2026-12-02, against the repository at `4c0d817` plus the
AI-slop remediation work on `main`.

This matrix is the Phase 6 deliverable. It records, per administrative
workflow, what the page actually reads and writes today, which backend routes
exist, and therefore whether the workflow can be called production-ready.

Status vocabulary (Section 4.5 of the remediation plan):

- **Connected** — reads and writes go through the Flask API and authorization is
  server-side.
- **Partially connected** — some reads are real, writes or other views fall back
  to fixture records.
- **Demo-only** — the page renders fixtures from `src/data/demo.ts` and keeps
  changes in React state. Every such page now renders a `DemoNotice` footnote.
- **Unavailable** — no backend route exists; the workflow is not offered as
  working.

## 1. Backend routes that exist today

From `API_DOCUMENTATION.md` §16 (admin portal) and §17 (member social graph):

| Route | Purpose |
| --- | --- |
| `GET /admin/dashboard` | member counts, upcoming events, subscribers, active users, open period totals, recent news and sign-ups |
| `GET /admin/members` | filterable, paginated account directory |
| `GET /admin/members/<user_id>` | one account with membership, points, privacy, counts |
| `GET /admin/approvals` | accounts awaiting approval |
| `PATCH /admin/members/<user_id>` | role or access change, with the actor's password |

The admin slice is **read-only apart from AD5.** Content CRUD, finance records,
messaging, uploads and account deletion are explicitly not implemented
(`API_DOCUMENTATION.md` §16, closing caveat).

## 2. Workflow matrix

| Workflow | Page | Data source | Available routes | Status |
| --- | --- | --- | --- | --- |
| Dashboard | `admin/Dashboard.tsx` | `adminApi.dashboard()` | AD1 | **Connected** (read) |
| Member directory and detail | `admin/Members.tsx` | `adminApi.members` / `adminApi.member` | AD2, AD3, AD4 | **Connected** (read) |
| Member role and access change | `admin/Members.tsx` | `adminApi.updateMember` | AD5 | **Connected** (write, password-confirmed) |
| News and announcements | `News.tsx`, `Blogs.tsx` | `demoAdminNews`, `demoAdminBlogs` | none | **Demo-only** |
| Events and RSVPs | `Events.tsx`, `Rsvps.tsx` | `demoAdminEvents`, `demoRsvps` | none | **Demo-only** |
| Gallery and media | `Gallery.tsx` | `demoGallery` | none | **Demo-only** |
| Projects and teams | `Projects.tsx`, `Teams.tsx` | fixture arrays | none | **Demo-only** |
| Sessions | `Sessions.tsx` | fixture arrays | none | **Demo-only** |
| Finance | `Finance.tsx` | `demoFinancial` | AD1 exposes only open-period totals | **Demo-only** |
| Membership payments | `Payments.tsx` | `demoPayments` | none (member submissions use `/member/membership/*`) | **Demo-only** |
| Messages | `Messages.tsx` | fixture arrays | none | **Demo-only** |
| Newsletter | `Newsletter.tsx` | `demoNewsletter` | none | **Demo-only** |
| Rewards and points | `Rewards.tsx` | fixture ledger | none | **Demo-only** |
| Quizzes and warmups | `Quizzes.tsx`, `quizmaster/Quizmaster.tsx` | fixture arrays | none | **Demo-only** |
| Competitions | `Competitions.tsx` | fixture arrays | none | **Demo-only** |
| Elections | `Elections.tsx` | fixture arrays | none | **Demo-only** |
| Member IDs | `MemberIds.tsx` | fixture array | member-side `MD7`/`MD8` only | **Demo-only** |
| Technologies | `Technologies.tsx` | fixture array | none | **Demo-only** |
| Settings | `Settings.tsx` | `demoSettings` | none | **Demo-only** |
| Moderation reports | `Reports.tsx` | legacy `features/social/store.ts` | read-only social routes; no moderation record | **Demo-only** |
| Leaderboards | `Leaders.tsx` | fixture array | public leaderboard routes are member-facing | **Demo-only** |

## 3. What Blocked means here

Every demo-only row above needs a Flask endpoint, validation and an
authorization rule before it can move to **Connected**. The frontend work that
can be done without those endpoints has been done:

- Fixture pages carry a visible sample-data note next to their records.
- Mutations stay in React state; nothing pretends to persist.
- No page quietly substitutes fixture records when an API request fails — the
  connected pages (`Dashboard`, `Members`) show an error with a retry action.

Adding write endpoints, migrations and server-side permission rules is backend
work that cannot be verified in this environment: the Flask application is not
running and no hosted API origin is configured. It is recorded as blocked in
`AI_SLOP_REMEDIATION_REGISTER.md` (D-01) rather than simulated.

## 4. Revalidation notes

- The admin pages no longer share a forced header/stat-strip/table template in
  every case: editorial pages, the media grid, the finance period view and the
  member directory each keep their own composition. Shared primitives
  (`AdminTable`, `AdminToolbar`, `StatStrip`) standardise behaviour only.
- Filter chips remain on console pages only for small, mutually exclusive
  status sets (four options or fewer). Long option lists are selects.
