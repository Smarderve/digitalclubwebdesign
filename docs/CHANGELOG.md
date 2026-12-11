# CHANGELOG — KIUT Digital Club

Significant, verified changes to the repository.

**Format:** date · agent · task · summary · files · verification · commit.

Do not invent entries, dates, agents or verification. If a change was made by an
unknown agent, say so.

---

## Entries

### 2026-12-11 · Freebuff · DESIGN-006 — Leadership portrait grid and adjacent information panel

- **Summary:** The Leadership page now uses one continuous, rank-ordered
  portrait grid. The Executive Committee and per-department sections, their
  headings and the 3D flip cards are removed. Every portrait keeps its full
  name and official title underneath. Selecting a portrait opens the approved
  adjacent information panel: the selected portrait at a larger size with the
  name, position, programme and session beside it, plus a factual line drawn
  from the roster and the sample-portrait notice. The panel is part of the
  layout, not a modal or drawer. It is sticky on wide screens, updates on a new
  selection, closes with its own button, a second press or Escape, and returns
  focus to the portrait. No biography or responsibility was invented.
- **Files changed:**
  - `new-website-design/src/components/site/LeadershipProfile.tsx`
    (directory, adjacent panel, portrait; `LeadershipCard` and `LeadershipGrid`
    removed)
  - `new-website-design/src/pages/public/Leadership.tsx`
  - `new-website-design/src/components/site/LeadershipArt.tsx` (unused
    Executive Committee and per-team compositions removed)
  - Documentation: `docs/DESIGN_SYSTEM.md`, `docs/PROJECT_STATE.md`,
    `docs/WORK_QUEUE.md`, `docs/CHANGELOG.md`
- **Verification:** `npm run typecheck` and `npm run build` pass. Rendered
  `/leadership` at 1440, 768 and 390 px in light and night themes: one grid
  ordered by `displayOrder`, 13 names and titles visible, panel beside the
  selected portrait (40 px gap from the grid at 1440), panel portrait larger
  than the grid portraits, no horizontal overflow, panel update on a new
  selection, Escape close and focus return, reduced-motion render without
  overflow.
- **Not verified:** the local API on `127.0.0.1:5051` is down (pre-existing), so
  API-backed pages could not load.

---

### 2026-12-11 · Freebuff · DESIGN-005 — Floating navbar and brand-colour SVG compositions

- **Summary:** On the Leadership page the header is now fixed and the hero
  photograph starts at the very top, so the glass pill floats over the photo.
  Other public pages keep the sticky pill. A stronger glass surface over the
  hero keeps the green and blue wordmark readable. The Executive Committee,
  Operational Teams, Leadership Structure and Community CTA sections now carry
  layered SVG compositions: filled green and blue fields, clipped contour
  groups, an arch per department, a ring pair, and drawn paths on the shared
  `useSvgMotion` scroll controller. The structure nodes take brand tints with
  rounded corners. The CTA is a designed section, not a flat band.
- **Files changed:**
  - New: `new-website-design/src/components/site/LeadershipArt.tsx`
  - Modified: `new-website-design/src/components/site/SiteHeader.tsx`,
    `new-website-design/src/components/site/LeadershipStructure.tsx`,
    `new-website-design/src/pages/public/Leadership.tsx`,
    `new-website-design/src/index.css`
  - Documentation: `docs/DESIGN_SYSTEM.md`, `docs/PROJECT_STATE.md`,
    `docs/WORK_QUEUE.md`, `docs/CHANGELOG.md`
- **Verification:** `npm run typecheck` and `npm run build` pass. Rendered
  `/leadership` at 1440, 768 and 390 px in light and night themes: no horizontal
  overflow, hero at document top, pill floating, all four compositions visible,
  text readable. Reduced-motion render shows every finished state.
- **Not verified:** the API-backed pages remain unloaded because the local API
  on `127.0.0.1:5051` is down (pre-existing).

---

### 2026-12-10 · OpenCode · MOTION-001 — Complete the ornament and palette work

- **Summary:** Reviewed the pre-existing uncommitted ornament/palette change,
  corrected its incomplete and conflicting parts, and committed it as one
  verified unit.
- **Files changed:**
  - New (previously untracked):
    `new-website-design/src/components/site/ornaments.tsx`,
    `new-website-design/src/lib/svgMotion.ts`
  - Modified: `new-website-design/src/components/app/primitives.tsx`,
    `new-website-design/src/components/site/LeadershipHero.tsx`,
    `new-website-design/src/components/site/mastheads.tsx`,
    `new-website-design/src/features/settings/preferences.ts`,
    `new-website-design/src/index.css`,
    `new-website-design/src/pages/auth/AuthLayout.tsx`,
    `new-website-design/src/pages/member/CompetitionHub.tsx`,
    `new-website-design/src/pages/public/Home.tsx`,
    `new-website-design/src/pages/public/Leadership.tsx`
  - Documentation: `docs/PROJECT_STATE.md`, `docs/WORK_QUEUE.md`,
    `docs/DECISIONS.md`, `docs/CHANGELOG.md`
- **Corrections made during review:**
  - Home's `FlowRule` now sits in a positioned strip, so it fills its row.
  - The mobile Leadership hero SVG received its own `useSvgMotion` ref; the
    desktop SVG already had one.
  - `CommitteeArc` and `TeamsBridge` received controllers so their travelling
    dashes pause off screen.
  - The legacy `.lead-scroll-draw` rules now exclude `[data-flow]`, so the
    one-shot draw no longer overrides the continuous dash on the same path.
  - The `AuthLayout` doc comment now matches the added orbit.
- **Verification:** `npm run typecheck` clean; `npm run build` exit 0 with only
  the pre-existing `colors.lime` warning; computed
  `animation-name: motion-flow` on the Leadership flow paths; `data-paused`
  toggles off screen and clears when visible; reduced motion computes
  `animation: none`; `scrollWidth === clientWidth` at emulated 390 px and
  1440 px; Leadership, Home, Auth login and the competitions preview visually
  reviewed.
- **Not fixed (recorded):** the cyan-graded Leadership hero asset (`LEAD-003`)
  and the pre-existing `colors.lime` / `fetchPriority` warnings.
- **Commit:** the commit that completes `MOTION-001` (see
  `git log -- new-website-design/src/lib/svgMotion.ts`).

### 2026-12-10 · OpenCode · DOC-001 — Shared agent memory system

- **Summary:** Established the shared instruction and documentation system for
  Freebuff, OpenAI Codex, Claude Code and OpenCode. Added a canonical `AGENTS.md`,
  thin adapters, and the project-state, architecture, design-system, work-queue,
  decisions and changelog documents based on a read-only repository
  investigation.
- **Files created:**
  - `AGENTS.md`
  - `CLAUDE.md`
  - `FREEBUFF.md`
  - `docs/PROJECT_STATE.md`
  - `docs/ARCHITECTURE.md`
  - `docs/DESIGN_SYSTEM.md`
  - `docs/WORK_QUEUE.md`
  - `docs/DECISIONS.md`
  - `docs/CHANGELOG.md`
- **Files not touched:** all application source, `docs/05-signup-redesign-audit.md`
  and every pre-existing root document.
- **Verification:** Read-only Git inspection before writing; repository root and
  branch confirmed; all documents checked for existence and relative-path
  validity; `git status` after creation shows only the intended documentation
  files, with the pre-existing modified/untracked work preserved.
- **Commit:** the documentation commit that introduces these files (see
  `git log -- docs/`).

---

## Recorded Git history (reference only)

These commits are real and were present before this documentation task. The
agent or author is **not recorded** here, and no verification evidence was
captured for them in this register. They are listed so agents can orient in the
recent history without assuming this document created them.

| Date | Commit | Subject |
|---|---|---|
| 2026-12-10 | `eba6487` | Lead the leadership hero with a real club photograph and one quiet cut |
| 2026-12-10 | `72874e0` | Rebuild the leadership hero as a photographic survey composition |
| 2026-12-10 | `51df88a` | Switch the brand palette to KIUT Green and Digital Club Blue |
| 2026-12-10 | `c48434c` | Extend scroll reveals to every page through one shared hook |
| 2026-12-10 | `997eaeb` | Give the leadership page a photographic hero and distinct sections |
| 2026-12-10 | `4606a3e` | Rebuild the leadership hero around one graded group photograph |
| 2026-12-09 | `5920f53` | Add leadership screenshots and remaining local changes |
| 2026-12-09 | `861fc02` | Turn leadership portraits over to show their verified details |
| 2026-12-09 | `67160d9` | Add temporary sample portraits for every leadership profile |
| 2026-12-09 | `38b2f49` | Refine the leadership page with centred headings and an animated structure chart |
| 2026-12-09 | `2238cf8` | Rebuild the leadership page as an editorial portrait directory |
| 2026-12-04 | `05cad2c` | Finish removing the Blogs and Technologies sections from the club site |

### Uncommitted work at the documentation baseline

The following were present in the working tree and were **preserved, not
committed** by DOC-001:

- Modified: `components/app/primitives.tsx`, `components/site/LeadershipHero.tsx`,
  `components/site/mastheads.tsx`, `features/settings/preferences.ts`,
  `index.css`, `pages/auth/AuthLayout.tsx`, `pages/member/CompetitionHub.tsx`,
  `pages/public/Home.tsx`, `pages/public/Leadership.tsx`,
  `tsconfig.tsbuildinfo`.
- Untracked: `components/site/ornaments.tsx`, `lib/svgMotion.ts`, `.vite/`.

They belong to task `MOTION-001` in `docs/WORK_QUEUE.md`.
