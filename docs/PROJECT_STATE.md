# PROJECT STATE — KIUT Digital Club

**Last verified:** 2026-12-10
**Verified by:** OpenCode (documentation baseline)
**Baseline code commit:** `eba6487` — "Lead the leadership hero with a real club photograph and one quiet cut"
**Branch:** `main`

This is the authoritative record of the current implementation. Code is
authoritative for technical state; `docs/DESIGN_SYSTEM.md` is authoritative for
intended design. Where they conflict, the gap is recorded below rather than
silently resolved.

---

## 1. Repository snapshot

| Check | Result |
|---|---|
| Repository root | `C:/Users/Smarderve/Desktop/Projects/Digital Club` |
| Remote | `Smarderve/digitalclubwebdesign` |
| Branch | `main` |
| HEAD at verification | `eba6487` |
| Divergence | Local is **6 commits ahead** of `origin/main`; 0 behind |
| Nested repositories | None. `current-website/DIgital-Club` has no `.git` and is tracked as ordinary files (mode `100644`) |
| Submodules | None (`git submodule status` empty, no `.gitmodules`) |
| Staged files | None |
| Modified tracked | 10 |
| Untracked | 3 entries |
| Ignored | `node_modules/`, `dist/`, `*.log`, `.DS_Store`, `.freebuff/project-id` |

### Modified tracked files

```
new-website-design/src/components/app/primitives.tsx
new-website-design/src/components/site/LeadershipHero.tsx
new-website-design/src/components/site/mastheads.tsx
new-website-design/src/features/settings/preferences.ts
new-website-design/src/index.css
new-website-design/src/pages/auth/AuthLayout.tsx
new-website-design/src/pages/member/CompetitionHub.tsx
new-website-design/src/pages/public/Home.tsx
new-website-design/src/pages/public/Leadership.tsx
new-website-design/tsconfig.tsbuildinfo
```

### Untracked

```
.vite/                                        (root build cache; do not commit)
new-website-design/src/components/site/ornaments.tsx
new-website-design/src/lib/svgMotion.ts
```

The two source files are **not disposable**: they are the in-progress site-wide
SVG system. Preserve them.

---

## 2. Current architecture

Two applications in one repository:

- **React SPA** — `new-website-design/` (primary frontend).
- **Flask backend** — `current-website/DIgital-Club/`, API under `/api/v1`, plus
  the legacy Jinja site.

The SPA talks to the API same-origin; in development Vite proxies `/api`,
`/healthz` and `/static/uploads` to `127.0.0.1:5051`. Identity is a Flask-Login
session, never `localStorage`.

Full detail: [`docs/ARCHITECTURE.md`](ARCHITECTURE.md).

---

## 3. Implemented features

### Shell and routing
- Single route table in `src/App.tsx` with public, auth, member, admin and
  preview layouts.
- `PublicLayout`: `SiteHeader` + `SiteFooter` + shared scroll reveals.
- `AuthLayout`: centred single-column authentication shell.
- `MemberLayout` / `AdminLayout`: `AppShell` with rail navigation.
- Route-aware scroll restoration.
- 404 fallback.

### Public site (24 paths)
Home, About, Leadership, Projects, Topics, Learn, Members/Students/Alumni,
member profiles, Elections + detail, News + detail, Events + detail + RSVP,
Gallery, Contact, ID verification, certificate verification.

### Authentication
- Login, registration, forgot password, reset password.
- Server-session identity via `GET /api/v1/me`.
- CSRF token flow through `/api/v1/auth/csrf`.
- Role guards (`RequireRole`) are presentational; API decorators enforce rules.

### Member dashboard (~46 routes)
Dashboard, LMS learning hub, activities, profile/edit/password, projects,
digital ID, rewards, membership, teams, competitions, rankings, notifications,
events, sessions, quizzes/warmups, elections.

### Admin dashboard (~47 routes)
Overview, members, admins, member IDs, scan ID, reports, payments, finance,
rewards, news, gallery, events and check-in, RSVPs, sessions, elections,
competitions, quizzes, learning administration, projects, teams, messages,
newsletter, settings, profile.

### Preview dashboards
`/preview/member` and `/preview/admin` mount the same route tables with local
sample data and no session.

### Themes and motion
- Eight theme palettes driven by CSS custom properties; public toggle uses
  `fresh` (day) and `midnight` (night).
- Shared reveal hook (`useScrollReveal`) on all public pages.
- Shared SVG controller (`useSvgMotion`) with scroll progress, viewport pausing
  and reduced-motion handling.
- Ornament library (`ornaments.tsx`): `FlowRule`, `ContourField`, `NodeArc`,
  `PathChain`, `BracketTrail`, `BrandOrbit`, `Seam`.

---

## 4. Partially implemented features

| Area | State |
|---|---|
| Public data | Most public pages read the API; Home, About, Topics, Learn, Contact and Leadership still mix static content |
| Admin data | Dashboard/Members/Admins/Events/EventGallery/Finance use API modules; many modules still import `data/demo.ts` (Competitions, Elections, Payments, Projects, Quizzes, Rewards, RSVPs, Sessions, Settings, Teams, Messages, Newsletter, News, Gallery, MemberIds) |
| LMS | Feature store is local; member learning routes are wired but not fully server-backed |
| Leadership portraits | 13 temporary sample photographs, all flagged `samplePortrait: true`; page shows a placeholder notice |
| Admin notifications | `AdminLayout` passes a hardcoded `unread={4}` |
| Theme system | Non-brand palettes (`sand`, `ocean`, `forest`, `ocean-dark`, `slate`) still exist and are reachable through appearance settings |
| SVG distribution | Ornaments are concentrated in mastheads, Home, Leadership, Auth and one member hub; most member/admin sections and many public bodies have none |

---

## 5. Work in progress (uncommitted)

The uncommitted diff is a single mid-task unit: extending the palette and the
SVG ornament system across the site.

Observed in the uncommitted diff:

- `ornaments.tsx` and `svgMotion.ts` added (untracked).
- Ornaments wired into every masthead in `mastheads.tsx`.
- `FlowRule` added in `components/app/primitives.tsx`.
- `BrandOrbit` added to `AuthLayout`.
- `PathChain` added to `CompetitionHub`.
- `Seam`, `CommitteeArc` and `TeamsBridge` work on `Leadership`.
- `Home` adds `ContourField`/`FlowRule`.
- `index.css` palette conversion of `sand`, `ocean`, `ocean-dark`, `slate` from
  terracotta/navy/copper toward green/blue; motion CSS added.
- `preferences.ts` theme preview tokens adjusted.

This work has **no owner recorded**. See `docs/WORK_QUEUE.md` task `MOTION-001`.
Do not overwrite it; review and finish it first.

---

## 6. Known issues and verified gaps

1. **White/neutral dominance.** Public section backgrounds measured as
   `bg-surface` ×39, `bg-canvas/60` ×19, `bg-canvas` ×4; green is mostly an
   accent. This contradicts the approved three-colour direction.
2. **Blue absent from surfaces.** Digital Club Blue appears in tokens, the
   leadership org chart and SVG ornaments only. It has no meaningful presence in
   page backgrounds or typography.
3. **Residual unapproved colours.**
   - `tailwind.config.ts`: `gold: '#DC8A16'`
   - `pages/member/Teams.tsx`: `#D9A441`
   - `pages/admin/Finance.tsx`: `#D9A441`, `#8C6A3F`
   - `pages/lms/CertificateDetail.tsx`: `#1f2937`
   - `components/app/AppearancePanel.tsx`: conic gradient with `#6C55C8`, `#B07818`
   - Non-brand theme ramps in `index.css` / `preferences.ts`
4. **Sample leadership portraits.** All 13 are placeholders. The alt text says
   "not a photograph of the member"; the note is displayed on the page. They must
   be replaced with official photographs.
5. **Duplicated drawing systems.** One-shot entrance drawing
   (`.reveal-draw`, `.lead-scroll-draw`, `.lead-draw`) coexists with reversible
   scroll drawing (`.motion [data-draw]`). Leadership uses both.
6. **Dead `eyebrow` props.** `PageIntro`, `SectionHead` and `JoinBand` accept
   `eyebrow` but never render it; many call sites still pass values. Visual
   effect is nil, but it is misleading API debt.
7. **Stale documentation conflicts.**
   - `DESIGN_SYSTEM_USAGE_GUIDELINES.md` still says light backgrounds are the
     default and forbids full-page dark-green surfaces. The approved three-colour
     direction supersedes it.
   - `LOCAL_DEVELOPMENT.md` §10 says the backend is a nested repository recorded
     as a gitlink. It is not: there is no nested `.git` and no submodule.
   - `PROJECT_ARCHITECTURE.md` (2026-11-28) predates the redesign's current state.
8. **Tracked build artifact.** `tsconfig.tsbuildinfo` is tracked even though
   `new-website-design/.gitignore` lists `*.tsbuildinfo`. Running a build dirties
   the tree.
9. **Unpushed history.** Six local commits are ahead of `origin/main`. Do not
   push without explicit permission.
10. **Line endings.** Git reports LF→CRLF normalisation warnings on several
    modified files. Cosmetic but noisy in diffs.

---

## 7. Current design state

- Typography: Inter Variable only, sentence case, display scale
  `display-xl → micro`.
- Tokens: green ramp (`brand-*`, exact `#06AC6A`), blue set
  (`blue.DEFAULT/hover/soft/ink`, exact `#13A9E3`), neutral canvas/surface/ink.
- Layout: `container-editorial`, editorial mastheads per page, border-based
  sections, minimal cards on public pages.
- Navbar: floating glass pill (see §9).
- Public pages remain visually white-dominant; the design system target is not
  yet met.

---

## 8. Current animation and SVG state

- No animation libraries. CSS keyframes + two hooks.
- `useScrollReveal`: one IntersectionObserver for `[data-reveal]`, stagger
  groups, MutationObserver for late content, content stays visible without JS.
- `useSvgMotion`: writes `--p`, pauses loops off-screen, respects reduced motion.
- Continuous: flowing dashes (`data-flow`), slow rotation (`motion-spin`),
  hero drift (`hero-drift`).
- Coverage: reveals across public pages and several dashboard/LMS screens;
  ornaments on mastheads, Home, Leadership, Auth, `CompetitionHub`, and
  `components/app/primitives`.
- Main limitation: two drawing models, and sparse SVG presence in body sections.

Full requirements: [`docs/DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md).

---

## 9. Navbar state

- Implementation: `sticky top-0 z-40 px-3 pt-3` → `container-editorial` →
  `glass-nav ... rounded-full h-14/16`.
- It is visually a detached pill with glass treatment, but it is `sticky` and
  occupies layout space, not a `fixed` overlay.
- Git history: `glass-nav` introduced in `0107a57`. The previous form
  (`fd53830`) was a `rounded-xl` bordered bar. No commit since has replaced the
  pill with a full-width block.
- The last content change to `SiteHeader.tsx` was adding the Leadership link in
  `2238cf8`.
- **Uncertain:** whether the owner's "original floating navbar" means the current
  sticky pill, the pre-`0107a57` bar, or a fixed-position overlay. Confirm before
  changing geometry.

---

## 10. Brand colour implementation

| Requirement | Current state |
|---|---|
| KIUT Green `#06AC6A` | Tokenised and used for primary actions, links, focus, many accents |
| Digital Club Blue `#13A9E3` | Tokenised; used in org chart and ornaments; absent from surfaces |
| White `#FFFFFF` | Dominant surface colour across public pages |
| No other interface colours | Not met: gold token, four hardcoded hex values, two appearance-gradient hues, non-brand theme ramps |
| Natural photo colour | Met: images are not tinted |
| Green and blue both visible | Partially met: green yes, blue only in linework |

---

## 11. Key files

| Concern | Path |
|---|---|
| Route table and layouts | `new-website-design/src/App.tsx` |
| Global tokens, themes, motion CSS | `new-website-design/src/index.css` |
| Tailwind token mapping | `new-website-design/tailwind.config.ts` |
| Public navbar | `new-website-design/src/components/site/SiteHeader.tsx` |
| Footer | `new-website-design/src/components/site/SiteFooter.tsx` |
| Reveal system | `new-website-design/src/lib/scrollReveal.ts` |
| SVG scroll controller | `new-website-design/src/lib/svgMotion.ts` *(untracked)* |
| SVG ornament library | `new-website-design/src/components/site/ornaments.tsx` *(untracked)* |
| Leadership page | `new-website-design/src/pages/public/Leadership.tsx` |
| Leadership components | `LeadershipHero.tsx`, `LeadershipProfile.tsx`, `LeadershipStructure.tsx` |
| Leadership data | `new-website-design/src/data/leadership.ts` |
| Public API client | `new-website-design/src/lib/publicApi.ts` |
| Session/API core | `new-website-design/src/lib/api.ts` |
| Auth context | `new-website-design/src/context/AuthContext.tsx` |
| Theme preferences | `new-website-design/src/features/settings/preferences.ts` |
| Backend app factory | `current-website/DIgital-Club/app/__init__.py` |
| Backend public API | `current-website/DIgital-Club/app/api/public.py` |
| Local runbook | `LOCAL_DEVELOPMENT.md` |

---

## 12. Next recommended task

**First:** review and finish the uncommitted `MOTION-001` work, then commit it as
one reviewed unit. It is the foundation for the SVG and palette phases.

**Then, in order:**

1. `NAV-001` — confirm the floating-navbar reference and fix only the positioning
   gap (small, high-sensitivity).
2. `BRAND-001` — enforce the three-colour system through tokens, including
   removing residual hex values and retiring non-brand themes.
3. `MOTION-002` — consolidate the drawing models and extend SVG compositions to
   major sections of every public page.
4. `LEAD-001` — replace the 13 sample portraits and remove the placeholder note.

See `docs/WORK_QUEUE.md` for full task records.

---

## 13. Verified vs assumed

### Verified in this repository
- Repository root, branch, HEAD, divergence, file status, absence of nested
  repositories and submodules.
- Route table, page inventory, data-source split (API vs demo).
- Session/auth flow and API envelope.
- Theme tokens, motion hooks, ornament sources.
- Leadership roster of 13, sample-portrait flags, displayed note.
- Navbar structure and its Git history.
- Residual colour values listed in §6.

### Assumed or unverified
- Whether the 13 sample portraits are AI-generated. They are verified as
  placeholder imagery (flagged in data and alt text); generation method cannot
  be proven from the files. Two viewed samples are stylistically inconsistent
  (studio vs street), so they are definitely not a single authentic club shoot.
- Whether the owner's "original navbar" predates commit `0107a57`.
- Rendered visual behaviour was not re-captured for every page in the
  documentation pass; screenshots available in the repository were produced
  earlier.
- Freebuff reads `AGENTS.md` natively. Its documented convention could not be
  fetched in this environment, so `FREEBUFF.md` exists as an explicit pointer in
  addition to the canonical file.

---

## 14. Documentation conflict policy

| Document | Status |
|---|---|
| `AGENTS.md` | Canonical agent instructions |
| `docs/PROJECT_STATE.md` | Canonical current state |
| `docs/ARCHITECTURE.md` | Canonical technical description |
| `docs/DESIGN_SYSTEM.md` | Canonical approved design requirements |
| `DESIGN_SYSTEM_USAGE_GUIDELINES.md` | Superseded on background policy; keep for history |
| `PROJECT_ARCHITECTURE.md` | Historical audit; superseded by `docs/ARCHITECTURE.md` |
| `VISUAL_AUDIT.md`, `AI_SLOP_REMEDIATION_REGISTER.md` | Historical; useful context only |
| `LOCAL_DEVELOPMENT.md` | Current for running locally; §10 nested-repo sentence is stale |
