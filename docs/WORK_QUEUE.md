# WORK QUEUE — KIUT Digital Club

**Updated:** 2026-12-11
**Owner convention:** see §2.

Statuses: `Backlog` · `Ready` · `In progress` · `Blocked` · `Review` · `Completed`

Do not mark a task `Completed` without implementation **and** verification
evidence recorded in `docs/CHANGELOG.md`.

---

## 1. Task table

| ID | Description | Priority | Status | Assigned | Files / areas | Depends on | Verification |
|---|---|---|---|---|---|---|---|
| DOC-001 | Establish shared agent memory system (`AGENTS.md`, `docs/*`, adapters) | P0 | Completed | OpenCode | `AGENTS.md`, `CLAUDE.md`, `FREEBUFF.md`, `docs/*.md` | — | Files exist, paths correct, `git status` shows only docs changed |
| BRAND-002 | Freebuff | Completed | `src/index.css`, `docs/DESIGN_SYSTEM.md`, `docs/PROJECT_STATE.md` | 2026-12-10 | Split interface colours from typography; neutral foreground ramp restored; brand bands unchanged. |
| MOTION-001 | Site-wide SVG ornament system + brand palette extension | P0 | Completed | OpenCode | `ornaments.tsx`, `svgMotion.ts`, `index.css`, `mastheads.tsx`, `LeadershipHero.tsx`, `Leadership.tsx`, `Home.tsx`, `AuthLayout.tsx`, `CompetitionHub.tsx`, `components/app/primitives.tsx`, `preferences.ts` | — | Reviewed and completed: typecheck, build, computed `motion-flow`, viewport pause, reduced motion, 390/1440 overflow check, visual review |
| NAV-001 | Confirm floating-navbar reference; fix only the positioning/geometry gap | P0 | Completed | Freebuff | `SiteHeader.tsx`, `index.css` (`glass-nav`) | — | Fixed overlay over the Leadership hero; sticky pill elsewhere; no full-width block |
| BRAND-001 | Enforce three-colour system through tokens; remove all unapproved colours | P0 | Ready | — | `tailwind.config.ts`, `index.css`, `preferences.ts`, `AppearancePanel.tsx`, `Teams.tsx`, `Finance.tsx`, `CertificateDetail.tsx` | `MOTION-001` (complete) | Grep finds no legacy hex; palette audit; contrast check |
| BRAND-002 | Rebalance page backgrounds so green and blue both carry surfaces | P1 | Ready | — | Public pages, `index.css`, `mastheads.tsx` | BRAND-001 | Visual QA 3 widths; no white-default page |
| MOTION-002 | Consolidate one-shot vs scroll-progress drawing into one model | P1 | Ready | — | `index.css`, `ornaments.tsx`, `LeadershipHero.tsx`, `Leadership.tsx` | `MOTION-001` (complete) | Reversible draw on scroll back; reduced motion; no duplicated keyframes |
| MOTION-003 | Extend SVG compositions to major sections of every public page | P1 | Backlog | — | `components/site/*`, all `pages/public/*` | MOTION-002, BRAND-002 | Ornament coverage checklist per page; viewport pause; 3 widths |
| LEAD-004 | Leadership portrait grid and adjacent information panel (approved Option 6) | P0 | Completed | Freebuff | `LeadershipProfile.tsx`, `Leadership.tsx`, `LeadershipArt.tsx`, `docs/*` | — | Superseded by LEAD-005, which removed the close mode and moved the panel inside the grid |
| LEAD-005 | Full-screen Leadership hero, Option 6 inline panel, 16-person roster, section SVG compositions | P0 | Completed | Freebuff | `LeadershipHero.tsx`, `LeadershipProfile.tsx`, `compositions.tsx`, `data/leadership.ts`, `index.css`, six public pages, hero photo | LEAD-004 | Typecheck and build pass; 1440/768/390; hero = viewport; blue panel; panel beside portrait with no close control; 16 names in directory and chart; reduced motion; see `docs/CHANGELOG.md`. The directory panel part is superseded by LEAD-006 |
| LEAD-006 | Leadership reference layout: permanent left profile, role-ordered grid on the right | P0 | Completed | Freebuff | `LeadershipProfile.tsx`, `docs/*` | LEAD-005 | Typecheck and build pass; profile shows Chairperson on load; selection changes it; no close or collapse control; grid reads in roster order; 1440/768/390; see `docs/CHANGELOG.md` |
| LEAD-007 | Smaller layered brand-blue shelf on the Leadership hero | P0 | Completed | Freebuff | `LeadershipHero.tsx`, `docs/*` | LEAD-005 | Typecheck and build pass; blue area about 27% of the viewport; edge ridge and two brand blues; 1600/1440/390; see `docs/CHANGELOG.md` |
| SVG-001 | Hero line art on every public page; remove oversized filled section fields | P0 | Completed | Freebuff | `heroArt.tsx`, `mastheads.tsx`, `HomeHero.tsx`, `LeadershipHero.tsx`, 10 public pages, `index.css`, `docs/*` | MOTION-001 | Typecheck and build pass; 16 public routes at 1440 and 390; no overflow; hero art present on every route; record pages not visually verified while the API is down; see `docs/CHANGELOG.md` |
| MOBILE-001 | Give phones and tablets their own SVG composition; stop squeezing desktop art | P0 | Completed | Freebuff | `heroArt.tsx`, `mastheads.tsx`, `HomeHero.tsx`, `LeadershipHero.tsx`, 7 page files, `docs/*` | SVG-001 | Typecheck and build pass; all 16 routes at 360, 390 and 430; no overflow; corner object and margin rail clear of text; desktop unchanged above `lg`; night theme and populated record pages not viewed; see `docs/CHANGELOG.md` |
| LEAD-008 | Leadership profile as an open section: portrait left, details right, no card | P0 | Completed | Freebuff | `LeadershipProfile.tsx`, `docs/*` | LEAD-006 | Typecheck and build pass; 1440/390; portrait left of details; no panel background; selection changes the profile; see `docs/CHANGELOG.md` |
| LEAD-001 | Replace 16 sample or missing portraits with official photographs | P0 | Backlog | — | `public/images/leadership/`, `data/leadership.ts`, `LeadershipProfile.tsx`, `Leadership.tsx` | Owner supplies photos | No `samplePortrait` flags; alt text truthful; page note removed when done |
| LEAD-002 | Redesign the Leadership hero SVG composition (previous rejected) | P1 | Ready | — | `LeadershipHero.tsx`, related CSS | MOTION-002 | Visual review; scroll + continuous behaviour; mobile/desktop |
| LEAD-003 | Replace the Leadership hero photograph with the owner's ungraded original | P1 | Backlog | — | `public/images/club/devfest-group-wide-*.jpg`, `LeadershipHero.tsx` | Owner supplies the ungraded original | LEAD-005 applied a mild white-balance correction; the owner's original still decides the final colour |
| UI-001 | Remove dead `eyebrow` props from call sites or delete the prop | P2 | Backlog | — | `components/site/primitives.tsx`, `pages/public/*` | — | Typecheck; no visual change |
| THEME-001 | Retire or rebrand non-brand theme ramps | P1 | Backlog | — | `index.css`, `preferences.ts`, `AppearancePanel.tsx` | BRAND-001 | Every reachable theme uses only green/blue/white-derived tokens |
| DATA-001 | Migrate remaining admin demo modules to real APIs | P2 | Backlog | — | `pages/admin/*`, `lib/adminApi.ts`, `data/demo.ts` | Backend endpoints | Typecheck; API smoke tests; empty-state behaviour |
| DATA-002 | Replace static public content with API data where appropriate | P2 | Backlog | — | `pages/public/{Home,About,Topics,Learn,Contact,Leadership}.tsx` | Backend endpoints | Page QA; loading/error states |
| BUILD-001 | Stop tracking `tsconfig.tsbuildinfo` or handle it deliberately | P2 | Backlog | — | `new-website-design/tsconfig.tsbuildinfo`, `.gitignore` | — | `git status` stays clean after build |
| DOC-002 | Reconcile stale root documents with current state | P2 | Backlog | — | `DESIGN_SYSTEM_USAGE_GUIDELINES.md`, `PROJECT_ARCHITECTURE.md`, `LOCAL_DEVELOPMENT.md` | — | No contradictions with `docs/` |

---

## 2. Ownership and handoff convention

This table is the lock. No external service.

### Before editing
1. Find your task in §1.
2. If its status is `In progress` under another agent, **stop**. Do not edit the
   listed files.
3. If it is `Ready` or `Backlog`, set it to `In progress`, put your agent name in
   `Assigned`, and list the exact files you will touch.
4. Add a row to §3.

### While working
- Keep the file list accurate. If scope grows, update the row before touching
  more files.
- If you discover another agent's uncommitted work in your files, stop and record
  the conflict rather than overwriting it.
- Do not mark another agent's task complete.

### After finishing
1. Verify (see `AGENTS.md` §7).
2. Set status to `Review` (awaiting owner) or `Completed` (verified and
   committed).
3. Record verification evidence in `docs/CHANGELOG.md`.
4. Clear `Assigned` or hand it to the next agent, and note unfinished work.
5. Remove or update the §3 row.

### Handoff note template
```
Task:
Agent:
Status: In progress | Review | Blocked | Handed over
Files touched:
Done:
Remaining:
Blockers:
Verification run:
```

---

## 3. Active ownership record

| Task | Agent | Status | Files claimed | Started | Notes |
|---|---|---|---|---|---|
| MOTION-001 | OpenCode | Completed | `ornaments.tsx`, `svgMotion.ts`, `index.css`, `mastheads.tsx`, `LeadershipHero.tsx`, `Leadership.tsx`, `Home.tsx`, `AuthLayout.tsx`, `CompetitionHub.tsx`, `components/app/primitives.tsx`, `preferences.ts` | 2026-12-10 | Reviewed the pre-existing work, added the missing viewport controllers, fixed the `lead-scroll-draw` / `data-flow` override, and verified. See `docs/CHANGELOG.md`. |
| DOC-001 | OpenCode | Completed | `AGENTS.md`, `CLAUDE.md`, `FREEBUFF.md`, `docs/*` | 2026-12-10 | Documentation only; no application code touched. |

---

## 4. Notes on task selection

- `MOTION-001` is complete, so `index.css`, `Leadership*`, `mastheads` and
  `ornaments` are free for `BRAND-001` and `MOTION-002`. Read the `MOTION-001`
  commit before editing so the ornament system is extended rather than forked.
- `NAV-001` is small but depends on an owner decision, not code investigation.
- `LEAD-001` depends on receiving the official photographs; do not substitute
  stock or generated faces.
- `LEAD-003` depends on the ungraded original of the DevFest photograph; do not
  re-grade the existing cyan file to fake natural colour.
- Do not start two tasks that edit the same files concurrently.
| BRAND-003 | Freebuff | Completed | `SiteHeader.tsx`, `LeadershipHero.tsx`, `Leadership.tsx`, `LeadershipProfile.tsx`, `data/leadership.ts` | 2026-12-11 | Restored the original floating navbar, replaced the AI-style hero with an editorial split on a real photograph, removed sample portraits. |
| DESIGN-004 | Freebuff | Completed | `LeadershipHero.tsx`, `Leadership.tsx`, `LeadershipProfile.tsx`, `SiteFooter.tsx`, `SiteHeader.tsx`, `AppShell.tsx`, `public/brand/*`, `index.html` | 2026-12-11 | Removed flat colour blocks from Leadership, rebuilt the hero shelf and white footer, rolled out the new logo and giraffe favicon. Structure chart still needs a text-size pass. |
| BRAND-004 | Freebuff | Completed | `index.css`, `preferences.ts`, `AppShell.tsx`, `AuthLayout.tsx` | 2026-12-11 | Bands are accents, night theme restored for public pages, auth page neutral. |
| DESIGN-005 | Freebuff | Completed | `SiteHeader.tsx`, `index.css`, `Leadership.tsx`, `LeadershipStructure.tsx`, new `LeadershipArt.tsx` | 2026-12-11 | Header floats over the Leadership hero; Executive, Teams, Structure and CTA carry layered green/blue SVG compositions; verified at 390/768/1440 in both themes. |
