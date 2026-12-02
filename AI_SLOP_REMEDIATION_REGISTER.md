# AI Slop Remediation Register

**Repository:** `Smarderve/digitalclubwebdesign`
**Frontend:** `new-website-design/`
**Register started:** 2026-12-02
**Audit baseline referenced by the plan:** `4c0d8170c78d9d92ac9f686724f5a2715e4ebf58`

This register tracks every finding from Section 3 of
`KIUT_Digital_Club_AI_Slop_Remediation_Phased_Plan.md`. Each finding has a
current, evidence-based status. Statuses are re-checked before each phase.

Status vocabulary: **Confirmed**, **Already fixed**, **Partially fixed**,
**Not reproducible**, **Blocked**.

---

## Phase 0 — safety baseline

Read-only Git inspection, taken before any change:

| Check | Result |
| --- | --- |
| `git rev-parse --show-toplevel` | `C:/Users/Smarderve/Desktop/Projects/Digital Club` |
| Remote | `origin https://github.com/Smarderve/digitalclubwebdesign.git` → confirmed |
| `git branch --show-current` | `main` |
| `git log -1 --oneline` | `4c0d817 refactor: replace decorative badges and eyebrow labels with plain typography` |
| `git status --short` | clean (temporary verification screenshots removed in the previous task) |

Baseline checks, run from `new-website-design/` before changes:

| Command | Result |
| --- | --- |
| `npx tsc -b --noEmit` | exit 0 |
| `npx vite build` | exit 0 (`307 modules transformed`, 13.16 s) |

Notes:

- The Flask backend lives inside this repository at
  `current-website/DIgital-Club/`; it is not running for this task and no
  hosted API base URL is configured. Every finding that needs a live request
  is therefore reported as **Blocked** rather than "verified".
- The only build diagnostics are pre-existing: a PostCSS `from` option
  warning and a Rollup chunk-size warning (1.53 MB entry chunk).
- There is no ESLint configuration, unit-test runner or Playwright suite in
  `new-website-design/`; `package.json` exposes `dev`, `build`, `preview` and
  `typecheck` only. These checks cannot be run and are not claimed.

---

## 3.1 Visual and interaction quality

| ID | Status | Evidence |
| --- | --- | --- |
| V-01 Excessive card containers | **Partially fixed** | The member dashboard consolidated its points/rank summary into one card and removed repeated KPI tiles. The LMS Learning Hub (`pages/lms/LearningHome.tsx`) and Achievements still box most sections; addressed in Phase 9. |
| V-02 Badge and pill overuse | **Already fixed** | Commit `4c0d817` replaced decorative pills with `StatusText` (`components/ui/badge.tsx`), rewrote `StatusBadge` on top of it, and converted plan/access/submission badges to plain text. Remaining uses of `Badge` are counts, alerts and document labels. |
| V-03 Filter-chip overload | **Confirmed** | `pages/lms/CourseCatalogue.tsx` renders three rows of chips (category, difficulty, access) beside a segmented control; `pages/lms/Achievements.tsx` renders an eleven-option chip row; `FilterChips` in `pages/admin/_shared.tsx` is the shared chip primitive. Fixed for the catalogue in Phase 9. |
| V-04 Repetitive admin composition | **Partially fixed** | `AdminTable`, `AdminToolbar`, `StatStrip` and `SmallStat` are shared primitives, but most console pages still follow the same header → stat strip → search/table template. Finance, media and editorial workflows have not yet been given their own information architecture. |
| V-05 Icon library inconsistency | **Confirmed** | 112 source files import `lucide-react`; only 5 import `@iconify/react`, although `@iconify/react` and `@iconify-json/ph` are installed dependencies. Addressed in scoped groups in Phase 10. |
| V-06 LMS "Demo state" card | **Confirmed** | `pages/lms/LearningHome.tsx` renders a standalone "Demo state" card with a learner selector and reset action. Not yet mirrored in the global header popover. Fixed in Phase 2. |
| V-07 Demo notices suppressed while sample data remains | **Confirmed** | `components/app/DemoBadge.tsx` returns `null`; `DemoNotice` in `pages/admin/_shared.tsx` returns `null`. Nineteen admin pages still render fixtures from `src/data/demo.ts` without any in-page marker. Addressed in Phases 2 and 6. |

## 3.2 Data integrity and backend integration

| ID | Status | Evidence |
| --- | --- | --- |
| D-01 Admin pages rely on sample data | **Confirmed (partially blocked)** | `admin/Dashboard.tsx`, `admin/Members.tsx` and admin member detail read `adminApi` and therefore honour `previewData` in preview and real endpoints in production. Nineteen other console pages import fixtures directly from `src/data/demo.ts`: Blogs, Competitions, Elections, Events, Finance, Gallery, MemberIds, Messages, News, Newsletter, Payments, Projects, Quizzes, Rewards, Rsvps, Sessions, Settings, Teams, Technologies. `API_DOCUMENTATION.md` records admin writes and uploads as not implemented, so real write integration is **Blocked**. |
| D-02 Social uses localStorage | **Already fixed (one residual)** | `features/social/FollowButton.tsx`, `pages/member/ProfileSocial.tsx` and `pages/public/MemberProfile.tsx` use `memberApi` social endpoints (`/member/follows/*`, `/member/blocks`), which exist in `API_DOCUMENTATION.md` §17. The legacy local store (`features/social/store.ts`, key `kiut-social-v1`) now backs only `pages/admin/Reports.tsx` moderation views, which are demo-only and have no backend moderation endpoints. |
| D-03 Static global search | **Already fixed** | `components/app/GlobalSearch.tsx` calls `publicApi.search` (`GET /public/search`), debounces 220 ms and guards stale responses with a request id. Local results are the app's own destinations and settings, which no backend owns. LMS content is not searchable because no LMS endpoint exists. |
| D-04 LMS data is local-only | **Confirmed (by design, blocked)** | `features/lms/store.ts` persists one seeded state under `kiut-lms-demo-v2`; nothing in the module calls the network. `LMS_IMPLEMENTATION.md` documents the limitation. No LMS models or endpoints exist in the Flask app. |
| D-05 Premium preview price inconsistent | **Confirmed** | `lib/previewData.ts` uses `amount: 20000` and `config.plan.price: 20000`; `src/data/demo.ts` uses 20,000 in the member record, five payment rows, the settings fee and audit text. Corrected to TSh 10,000 in Phase 3. |
| D-06 Demo records mistaken for real | **Partially fixed** | Preview mode refuses every mutation (`servePreview` returns `blocked`) and the member/admin previews answer from fixed constants. Non-preview admin fixture pages had no marker; addressed in Phase 2/6. |

## 3.3 LMS completeness

| ID | Status | Evidence |
| --- | --- | --- |
| L-01 Certificate uses browser print, not a PDF | **Blocked** | `pages/lms/CertificateDetail.tsx` offers the browser print dialog. A server-generated PDF needs certificate storage and an endpoint; neither exists in the Flask app. |
| L-02 Certificate QR is decorative | **Blocked** | The certificate renders a static QR-style mark. A scannable code needs a stable public verification URL and server-side identifier lookup. |
| L-03 Practical upload stores only a filename | **Blocked** | `features/lms/store.ts` records a filename string in localStorage; the Flask app has no LMS upload storage or authorised grader download route. |
| L-04 Assessment timer not enforced | **Blocked** | The countdown lives in `pages/lms/AssessmentRunner.tsx`; there is no server-side attempt record, deadline or submission validation to enforce it. |
| L-05 Course version promotion not exposed | **Blocked** | `features/lms/types.ts` has no version lifecycle; admin course pages edit the single local course record. |
| L-06 LMS backend incomplete | **Blocked** | No course, lesson, enrollment, attempt, submission, certificate, achievement or point models exist in `current-website/DIgital-Club/app/models.py`. The demo remains explicitly demo-only. |

## 3.4 Documentation

| ID | Status | Evidence |
| --- | --- | --- |
| DOC-01 `VISUAL_AUDIT.md` describes removed art | **Confirmed** | The document still describes `ArtBackdrop` and art modules that no longer exist in `src/components/site/`. Updated in Phase 11. |

## 3.5 Strengths that must not regress

- `components/site/HomeHero.tsx` photographic collage with independent motion — present, untouched.
- Differentiated public mastheads — present.
- Single-column `pages/auth/AuthLayout.tsx` — present.
- LMS demo dataset with related entities, ledger and reset — present.
- Reduced-motion support — present in `index.css` / `preferences`.
- The `4c0d817` badge/eyebrow cleanup must not be undone.

---

## Phase log

| Phase | Status | Commit | What was done |
| --- | --- | --- | --- |
| 0 Revalidation and baseline | Complete | baseline `4c0d817` | Read-only Git inspection, baseline `tsc -b --noEmit` (exit 0) and `vite build` (exit 0), register created. |
| 1 Design-system usage rules | Complete | docs commit | `DESIGN_SYSTEM_USAGE_GUIDELINES.md` written: when a card is justified, tables, status text, filters, icon module, typography, primitives and data-honesty rules. |
| 2 Demo/production separation | Complete (UI) / Blocked (backend) | `0401a54` | All demo controls moved into one popover in `AppShell.tsx` (member/admin preview, LMS learner switch, learning reset, demo reset, exit preview). The standalone "Demo state" card left `LearningHome.tsx`. `DemoBadge` and `DemoNotice` now render a sample-data note instead of returning `null`. |
| 3 Membership price consistency | Complete | `0401a54` | Premium is 10,000 TSh per semester everywhere: `lib/previewData.ts`, `src/data/demo.ts`, `pages/member/Payments.tsx`, `pages/member/Settings.tsx`. Renewal stays manual and a pending payment grants nothing. |
| 4 Social backend | Already fixed, no change | — | `FollowButton`, `ProfileSocial` and public `MemberProfile` already call `memberApi`; no localStorage remains outside the demo-only moderation view. |
| 5 Global search | Already fixed, no change | — | `GlobalSearch` already calls `publicApi.search` with debounce and stale-response guards. |
| 6 Admin CRUD | Blocked | `ADMIN_INTEGRATION_MATRIX.md` | Matrix of 21 console workflows with their API routes and status. Only Dashboard, Members and role change are **Connected**; the rest have no backend route. No endpoints invented. |
| 7 LMS backend | Blocked | docs | No LMS models or endpoints exist in the Flask app. Demo store documented as demo-only. |
| 8 Certificates and uploads | Blocked | docs | Needs certificate storage, a verification URL and upload storage — none exist server-side. |
| 9 Visual remediation | Complete | `8f695ec` | Course catalogue chips → three labelled selects; course detail cards → rule-separated sections plus one side panel; achievements chips/grid → select, divided strip and divided list. |
| 10 Iconify standardization | Complete | `cba9a9a` | 111 files rewritten to import from `components/ui/icons.tsx`, which maps Lucide-compatible names onto Iconify Phosphor glyphs. All 127 used names verified exported; no `lucide-react` import remains in `src/`. |
| 11 Documentation | Complete | docs commit | `VISUAL_AUDIT.md` rewritten to current state, `ADMIN_INTEGRATION_MATRIX.md` added, `LMS_IMPLEMENTATION.md` status updated, addenda §12 and §21 appended to the handover/progress documents. |
| 12 Regression gate | Complete (frontend) | `2b767e9` | Member dashboard 8 cards → one summary plus two ruled panels; uppercase micro-labels removed in ~24 files, with the documented exceptions kept. |

---

## Verification actually run

| Check | Command | Result |
| --- | --- | --- |
| Type check | `npx tsc -b --noEmit` (in `new-website-design/`) | exit 0 |
| Production build | `npx vite build` | exit 0; only the pre-existing PostCSS `from` warning and the 1.53 MB chunk-size warning |
| Learning Hub | `/preview/member/learning` | 31 rendered SVGs, none empty; cards replaced by divided lists |
| Achievements | `/preview/member/learning/achievements` | one group select, 24 rows, no uppercase labels, no horizontal overflow at 390 px |
| Catalogue | `/preview/member/learning/courses` | three labelled selects in place of chip rows |
| Course detail | `/preview/member/learning/courses/web-foundations` | section headings plus a single side panel |
| Member dashboard | `/preview/member` | one summary panel and two ruled panels |
| Admin sample data | `/preview/admin/news` | sample-data note visible |

Checks **not** run, and not claimed:

- No ESLint run — `new-website-design/` has no ESLint configuration.
- No unit or end-to-end tests — `package.json` exposes `dev`, `build`, `preview` and `typecheck` only, and no Playwright suite exists.
- No backend tests — the Flask app is not running and has no hosted origin.
- No mobile, tablet or large-screen sweep; the 390 px check covered one route only.
- No click-through of every button and form; the checks above are representative.

---

## Open follow-ups

1. `lucide-react` is still listed in `package.json`. Removing it requires a lockfile change that cannot be verified while its transitive tree is unknown, so it was left in place. It is now unused by `src/`.
2. Phases 4, 5, 6, 7 and 8 need the Flask backend reachable at a real origin; `ADMIN_INTEGRATION_MATRIX.md` lists exactly which routes are missing.
3. The admin fixture pages listed under D-01 still read `src/data/demo.ts` until their endpoints exist.

Nothing has been pushed; all commits are local on `main`.
