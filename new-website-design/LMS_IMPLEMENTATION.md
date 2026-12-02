# Learning Hub LMS — implementation notes

This document records the Phase 0 audit findings and what the LMS phases delivered in this
frontend. It is the handover reference for the LMS work; the product brief is
`KIUT_Digital_Club_LMS_Phased_Implementation_Plan.md`.

## Existing system (Phase 0 audit)

- **Frontend**: React 18, Vite, TypeScript, React Router. `src/App.tsx` owns the route table and
  reuses the same `memberRoutes` / `adminRoutes` arrays for the authenticated dashboard and the
  public `/preview/*` copies, so a page added once exists in both.
- **Learning Hub before this work**: a 54-line page with two tabs (existing warmup quizzes and the
  session timetable). No course, curriculum, assessment, practical, certificate or achievement
  domain existed in the frontend.
- **Demo plumbing**: `src/lib/previewData.ts` answers `/api/v1` paths locally for preview routes;
  `src/lib/api.ts` routes preview reads there and refuses preview writes. The preview needs no
  backend.
- **Backend** (`current-website/DIgital-Club`): Flask + SQLAlchemy with users, members, membership
  payments, rewards/points (`RewardTransaction`), trophies, quizzes (`Quiz`, `QuizQuestion`,
  `QuizAttempt`), competitions, events and sessions. There are **no** course, curriculum,
  certificate or practical-assessment models, and no `/api/v1` endpoints for them.
- **Entitlement**: Premium is decided server-side from verified membership records. The frontend
  never grants access.
- **Git**: no unrelated user changes were present when the LMS work started; only the demo-panel
  cleanup commit from the previous task.

## What was built (phases 1–9, frontend demo scope)

A single LMS domain under `src/features/lms/`:

| File | Responsibility |
| --- | --- |
| `types.ts` | Course, module, lesson, assessment, question, practical, submission, certificate, achievement, ledger, path, member, session, warmup, audit types |
| `seed.ts` | The one demo seed source — courses and curriculum, question banks, practical tasks, 20 demo learners with progress, certificates, achievements, ledger, paths, sessions, warmups, notifications |
| `store.ts` | Local state, `localStorage` persistence (`kiut-lms-demo-v2`), selectors (progress, locks, eligibility, points, ranking) and every mutation with idempotent awards, audit entries and reset |
| `components.tsx` | Access badges, lesson kind metadata, demo tags, LMS section navigation, course card, learner hook |

### Demo dataset (seeded)

12 published courses across 6 categories, 4 learning paths, 48 modules / 144 lessons with written
notes, knowledge checks and resources, 84 authored questions across 24 assessments, 10 practical
tasks, 26 practical submissions, 24 achievement definitions, 20 demo learners, 32 certificates
(1 revoked), 198 ledger entries, 20 notifications, 8 sessions, 20 warmups.

Demo learners have consistent records: a completed course has completed lessons and passed
attempts; a certificate refers to the course version the learner completed; a profile total equals
the sum of its ledger; the leaderboard uses those same totals. Premium never changes points or
grading.

### Learner routes (also available under `/preview/member/...`)

- `/member/learning` — overview: points, rank, certificates, streak, continue learning, next work,
  achievements, leaderboard, demo reset and demo-learner switch.
- `/member/learning/courses` — searchable catalogue with category, level, access and enrollment
  filters.
- `/member/learning/courses/:courseId` — description, outcomes, prerequisites, curriculum with
  lock explanations, assessments, practical work and submission form, certificate requirements.
- `/member/learning/courses/:courseId/lessons/:lessonId` — lesson reader, resources, knowledge
  check, mark complete, course outline.
- `/member/learning/courses/:courseId/assessments/:assessmentId` — assessment runner, grading,
  per-question feedback, attempt history and attempt limits.
- `/member/learning/my-learning`, `.../paths`, `.../certificates`, `.../certificates/:id`,
  `.../achievements`.
- Public `/verify-certificate` and `/verify-certificate/:certificateId`.

### Administrator routes (also under `/preview/admin/...`)

- `/admin/learning` — metrics, per-course performance, assessment averages, recent audit,
  enrollments and progress.
- `/admin/learning/courses` and `/admin/learning/courses/:courseId` — create drafts, publish,
  archive, add modules and lessons, change access, add module checks, inspect delivery.
- `/admin/learning/practicals` — review queue, rubric scoring, pass / request changes / fail with
  required feedback.
- `/admin/learning/certificates` — issued records, verification links, revocation with a required
  reason.
- `/admin/learning/achievements` — achievement definitions, the unified point ledger, audited
  manual adjustments, leaderboard and audit log.

## Demo behaviour

- State lives in this browser only under `kiut-lms-demo-v2`; nothing is sent to the API.
- Every demo control lives in one place: the header `Demo` popover holds the member and admin
  previews, the Learning Hub demo learner switch, the learning-data reset, the full demo reset and
  exit preview. The standalone "Demo state" card was removed from the Learning Hub overview.
- Certificates and practical records carry a short “Demo record” label; certificate pages are
  watermarked **DEMO — NOT A REAL CERTIFICATE**, including the verification page.
- A “Reset demo learning data” action, with confirmation, restores the seed.
- No action awards points twice: awards key off a `sourceId` and achievements unlock once.
- Revocation and adjustments append records; nothing is deleted or rewritten.

## Verification performed

- `npx tsc -b --noEmit` and `vite build` pass.
- Browser checks in the preview: overview, catalogue filtering, course detail, lesson completion
  (progress persisted), free-learner Premium lock, practical grading (score, ledger, achievement,
  notification, audit), certificate detail and public verification, admin dashboard, admin
  achievements, mobile 390px layout without horizontal overflow.
- Demo reset and learner switching exercised.

## Known limitations (honest gaps)

- **The real Flask backend is not implemented for this domain.** The brief requires
  server-authoritative courses, grading, certificates and points; this delivery implements the
  specified offline demo prototype on the frontend only. `current-website/DIgital-Club` still has
  no LMS models, migrations or `/api/v1` endpoints, so a production deployment must not treat these
  browser records as real.
- Certificate download calls the browser print dialog instead of generating a PDF, and the QR code
  is a labelled decorative placeholder rather than an encoded image.
- Practical “file upload” records a file name only; no bytes are stored.
- Assessment timers are displayed but not enforced (attempt limits and availability are).
- Course editing covers metadata, modules, lessons and module-check creation; full question editing,
  rubric editing and course-version promotion are not exposed in the console.
- Demo learners are fictional (`@example.org`); no real student data is used.

## Remediation update (2026-12-02)

Changed in the AI-slop remediation pass, without altering any product rule:

- **Learning Hub overview** — "Your courses" and "Achievements" are divided lists; the three side
  cards became one panel with ruled sections. The demo-state card is gone (controls moved to the
  header popover).
- **Course detail** — about, curriculum, assessments and practical work are sections separated by
  rules; progress, access and certificate share one side panel.
- **Achievements** — a single divided summary strip, a "Group" select in place of eleven chips, and
  a divided achievement list instead of a card grid.
- **Course catalogue** — three chip rows replaced by labelled category, level and access selects.
- **Icons** — every LMS page now draws its icons from `components/ui/icons.tsx` (Iconify/Phosphor);
  no page imports `lucide-react`.

Feature states after this pass: the LMS is **Demo-only**, and every backend item in
`AI_SLOP_REMEDIATION_REGISTER.md` (L-01 … L-06) remains **Blocked** on Flask models, endpoints and
file storage. Nothing in this pass should be read as production LMS readiness.
