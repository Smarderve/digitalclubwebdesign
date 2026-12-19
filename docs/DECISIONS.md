# DECISIONS — KIUT Digital Club

Durable choices that every agent must respect. Do not silently reverse one.
If a decision needs to change, discuss it with the owner, record a new decision,
and update the affected documents.

Dates are recorded only where they are known from Git or from the project owner.
No historical decision is invented.

---

## D-001 — Adopt KIUT Green, Digital Club Blue and white as the palette

- **Decision:** The only approved interface colours are `#06AC6A`, `#13A9E3`
  and `#FFFFFF`. Photographs keep natural colour.
- **Reason:** Owner-defined brand identity. The earlier green/neutral system and
  the legacy terracotta/gold system are no longer approved.
- **Date:** 2026-12-10 (commit `51df88a`, "Switch the brand palette to KIUT Green
  and Digital Club Blue"; confirmed by the owner during documentation setup).
- **Areas:** `index.css`, `tailwind.config.ts`, every page/component, theme
  previews.
- **Status:** Permanent.

## D-002 — The public navbar is a floating pill, not a full-width bar

- **Decision:** Keep the public navigation as an independently positioned,
  rounded floating element. Restore the original rather than inventing a new
  navbar.
- **Reason:** Explicit owner requirement; a full-width rectangular block is
  rejected.
- **Date:** Pill introduced 2026-11-26 in `0107a57`. Owner requirement recorded
  2026-12-10.
- **Areas:** `SiteHeader.tsx`, `glass-nav` styles.
- **Status:** Permanent in principle. **The exact reference is subject to
  confirmation** — the current pill is `sticky` and still occupies layout space;
  the owner may mean a `fixed` overlay. Confirm before changing geometry.

## D-003 — Inter is the only typeface

- **Decision:** Use Inter Variable for all interface text; no second display
  family.
- **Reason:** Established editorial system; avoids generic decorative type.
- **Date:** In place at least since the `0107a57` design-system refactor
  (2026-11-26); documented in `VISUAL_AUDIT.md` (2026-12-02).
- **Areas:** Typography scale, all pages.
- **Status:** Permanent unless the owner approves a change.

## D-004 — Identity comes from the server session only

- **Decision:** `GET /api/v1/me` is the only source of signed-in identity. No
  demo account, no role inferred from email, no session in `localStorage`.
- **Reason:** Security and predictable access control. Route guards are
  presentation-only; the API enforces the same rules.
- **Date:** Implemented before this register; documented in
  `AuthContext.tsx` and `lib/api.ts`.
- **Areas:** `AuthContext`, `lib/api.ts`, route guards, all API endpoints.
- **Status:** Permanent.

## D-005 — The Leadership roster is exactly the supplied leaders

- **Decision:** Record only the supplied names, positions, departments and
  verified academic details. Do not invent biographies, qualifications or
  responsibilities.
- **Reason:** Accuracy about real people.
- **Date:** Roster work committed 2026-12-09 (`861fc02`, `67160d9`, `2238cf8`).
  Updated to 16 leaders on 2026-12-12 after the owner's personnel changes:
  Radhia Abdallah became Deputy Secretary, Clerius Clerius moved to Event
  Planning Officers, Shamim Abdallah joined Coordination Officers and Abubakar
  Sharifu joined Communication & Branding.
- **Areas:** `data/leadership.ts`, `LeadershipProfile.tsx`, `Leadership.tsx`.
- **Status:** Permanent.

## D-006 — Temporary portraits must be labelled as samples

- **Decision:** While official photographs are unavailable, sample portraits stay
  flagged (`samplePortrait: true`), alt text states they are not the member, and
  the page shows a placeholder note. Never present a stock or generated face as a
  real leader.
- **Reason:** Honesty; avoids fabricated identity.
- **Date:** 2026-12-09 (commit `67160d9`, "Add temporary sample portraits for
  every leadership profile").
- **Areas:** `data/leadership.ts`, `LeadershipProfile.tsx`, `Leadership.tsx`,
  `public/images/leadership/`.
- **Status:** Permanent until real photographs replace them.

## D-007 — The Leadership hero uses an authentic club photograph

- **Decision:** Lead the page with a real KIUT Digital Club event photograph, not
  an AI-generated group image.
- **Reason:** Owner requirement; authenticity.
- **Date:** 2026-12-10 (commits `4606a3e`, `72874e0`, `eba6487`).
- **Areas:** `LeadershipHero.tsx`, `public/images/club/`.
- **Status:** Permanent.

## D-008 — One shared reveal system, with reduced motion respected

- **Decision:** All pages use the shared `useScrollReveal` hook. Content is never
  hidden unless the hook has run; reduced motion disables hiding and motion.
- **Reason:** Consistency, performance, accessibility.
- **Date:** 2026-12-10 (commit `c48434c`, "Extend scroll reveals to every page
  through one shared hook").
- **Areas:** `lib/scrollReveal.ts`, `index.css`, all pages.
- **Status:** Permanent.

## D-009 — Infinite SVG motion pauses off-screen

- **Decision:** Continuous SVG loops freeze when their element leaves the
  viewport and never start under reduced motion.
- **Reason:** Performance and accessibility.
- **Date:** Recorded and implemented 2026-12-10 (`MOTION-001`).
- **Areas:** `lib/svgMotion.ts`, `ornaments.tsx`, every ornament host.
- **Status:** Implemented and verified (computed `data-paused`, reduced-motion `none`).

## D-010 — Editorial photography over decorative illustration

- **Decision:** Prefer real club photography, strong typography and purposeful
  geometry. Avoid blobs, generic illustrations, floating icons and decorative
  badges.
- **Reason:** The owner rejects generic AI-generated design.
- **Date:** Established through the anti-slop remediation work (register started
  2026-12-02); reaffirmed 2026-12-10.
- **Areas:** All public pages and components.
- **Status:** Permanent.

## D-011 — Code is authoritative for state; approved design docs for intent

- **Decision:** When documentation and code disagree, inspect and reconcile. The
  implementation describes what exists; `docs/DESIGN_SYSTEM.md` describes what is
  required. Record the gap; do not silently choose one.
- **Reason:** Prevents stale or aspirational documentation.
- **Date:** 2026-12-10 (documentation system setup).
- **Areas:** `docs/*`, all agent work.
- **Status:** Permanent.

## D-012 — No push or deployment without explicit owner permission

- **Decision:** Agents may commit verified work locally but must not push,
  deploy or alter remotes without authorisation.
- **Reason:** Owner control of the shared history.
- **Date:** 2026-12-10 (documentation system setup).
- **Areas:** Git workflow.
- **Status:** Permanent.

## D-013 — One decorative SVG module, driven by one controller

- **Decision:** Decorative SVG for the interface is composed from
  `components/site/ornaments.tsx`. Every ornament host attaches `useSvgMotion`
  and uses `data-draw`, `data-flow` or `motion-spin` with `pathLength="1"` as
  appropriate. Do not add ad-hoc SVG motion in pages or a second ornament
  library.
- **Reason:** Keeps one geometric language, one motion model and one viewport
  behaviour (D-009), so pages cannot drift into duplicated or conflicting
  animations.
- **Date:** 2026-12-10 (`MOTION-001`), consolidating `ornaments.tsx` and
  `svgMotion.ts` as the shared implementation.
- **Areas:** `components/site/ornaments.tsx`, `lib/svgMotion.ts`, every page or
  component that hosts decorative SVG.
- **Status:** Permanent. The legacy one-shot classes may coexist until
  `MOTION-002`, but new work must use this module.

## D-014 — The Leadership panel is inline in the grid, with no close mode

- **Decision:** The selected leader's facts panel is a grid item placed directly
  after that portrait. There is no separate profile column, no modal, drawer or
  flip, and no `Close profile` control. Choosing another portrait moves the
  panel.
- **Reason:** The owner rejected the separate open/close profile area and asked
  for the original Option 6 adjacent panel, kept inside the continuous grid.
- **Date:** 2026-12-12 (`LEAD-005`).
- **Areas:** `LeadershipProfile.tsx`, `docs/DESIGN_SYSTEM.md`.
- **Status:** Superseded by D-015, after the owner asked for the reference
  layout: a permanent profile column on the left and the grid on the right.

## D-015 — Leadership keeps a permanent left profile beside the right grid

- **Decision:** The Leadership directory uses two areas. The left area is a
  permanent profile column: portrait, name, position and the supplied facts for
  the selected leader. It shows the Chairperson on load and changes when another
  portrait is chosen. It is sticky beside the grid on wide screens, sits above
  the grid on phones, and has no close, collapse or hide control. The right area
  is one continuous portrait grid in roster order, so each role level reads left
  to right, then down.
- **Reason:** The owner supplied a reference and asked for the details on the
  left, always visible, and the leaders in a role-ordered grid on the right. This
  replaces the inline panel of D-014.
- **Date:** 2026-12-12 (`DESIGN-007`).
- **Areas:** `LeadershipProfile.tsx`, `docs/DESIGN_SYSTEM.md`.
- **Status:** Current. Change only with the owner's approval.

## D-016 — The Leadership hero shelf is small, layered and brand-blue only

- **Decision:** The hero keeps the full-viewport photograph. Its blue shelf fills
  no more than about a third of the viewport. The front edge is one ridge that
  stands high at the left and settles into the shelf top about two thirds across.
  A second, deeper blue shelf sits one step above it. The surface runs from
  `#13A9E3` to `#0D8DBE` only. A KIUT Green line and one green node follow the
  front edge. Panel type stays dark ink.
- **Reason:** The owner said the previous blue block was too large, its shape was
  weak and its blue did not read as the approved palette.
- **Date:** 2026-12-12 (`LEAD-007`).
- **Areas:** `LeadershipHero.tsx`, `docs/DESIGN_SYSTEM.md`.
- **Status:** Superseded by D-020. The shelf gradient, `#0D8DBE` and
  "no saturated blue" rule are rejected by the owner's 2026-12-19 correction.

## D-017 — Hero SVG is lines and individual objects, never a filled block

- **Decision:** Every public hero carries a composition of lines and individual
  objects from `components/site/heroArt.tsx`. Large filled SVG shapes and
  full-section decorative fields are not used. Lower sections may use small
  line groups (`SectionLines`), rails and existing ornaments.
- **Reason:** The owner rejected the previous large blocks and incomplete
  coverage, and asked for integrated lines and objects in every public hero.
- **Date:** 2026-12-12 (`SVG-001`).
- **Areas:** `heroArt.tsx`, every public hero, `docs/DESIGN_SYSTEM.md`.
- **Status:** Superseded by D-020. Filled, layered SVG compositions are now
  required; faint line-only decoration is rejected.

## D-018 — Phones and tablets get a separate SVG composition

- **Decision:** Below `lg` (1024px), every public hero renders `MobileHeroArt`
  instead of the desktop composition. Mobile art is a small corner object in the
  empty strip above the copy plus a thin rail in the left margin. Both keep their
  proportions and stay outside the text column. Desktop drawings remain for
  `lg` and up. `SectionLines` shows a short phone motif below `sm`.
- **Reason:** The owner rejected the squeezed desktop art: shapes were distorted,
  oversized and crossing text. A separate, simpler layout is cleaner on phones
  and keeps the brand identity.
- **Date:** 2026-12-14 (`MOBILE-001`).
- **Areas:** `heroArt.tsx`, `mastheads.tsx`, `HomeHero.tsx`, `LeadershipHero.tsx`,
  record pages, `docs/DESIGN_SYSTEM.md`.
- **Status:** Still current for the separate mobile layout. D-020 adds a solid
  SVG field to the mobile corner object so it reads as layered form rather than
  a faint line.

## D-019 — Only the three approved colours, including full-width brand fields

- **Decision:** Every designed interface colour is KIUT Green `#06AC6A`,
  Digital Club Blue `#13A9E3`, White `#FFFFFF`, or a white-mixed tint of one of
  the two brand colours. There is no neutral grey/ink ramp, no black or
  near-black panel, no night/dark theme and no legacy palette. Genuine
  photographs keep their natural colours. `.band-green` and `.band-blue` are
  full-width, saturated fields of the exact brand colour; text, hairlines and
  controls inside them switch to white with the partner brand colour as the
  detail. White panels inside a band use `.card-on-band`, which restores the
  light-surface token context. The three reachable themes (`clean`, `fresh`,
  `ocean`) differ only in which approved colour leads controls and whether the
  page ground is white or a pale white-mix of green or blue. All three colours
  must have meaningful presence across pages and sections; white is not the
  automatic background for everything.
- **Reason:** The owner's 2026-12-19 correction supersedes the earlier neutral
  typography ramp, night theme and "brand as accent only" direction.
- **Date:** 2026-12-19 (`DESIGN-009`).
- **Areas:** `index.css`, `tailwind.config.ts`, `preferences.ts`,
  `AppearancePanel.tsx`, `AppShell.tsx`, `AuthLayout.tsx`, every page and shared
  component.
- **Status:** Current. Permanent unless the owner changes the brand direction.

## D-020 — Page-specific solid SVG compositions and the rebuilt Leadership hero

- **Decision:** Decorative SVG is part of the layout on every page and major
  section, built from solid brand-colour fills, layered geometry, clip paths,
  connecting paths and large art-directed fields, with green, blue and white
  all present. One shared controller (`useSvgMotion`) drives both scroll-driven
  progress (`--p`, reversible `data-draw`, objects and reveals) and continuous
  loops (`data-flow`, `motion-spin`, `art-float`), pausing off screen and
  completing under reduced motion. The Leadership hero is one coherent
  composition over the genuine club group photograph: a solid Digital Club Blue
  architectural slab in the upper right, a solid KIUT Green anchor lower left,
  white/green/blue flowing contours, layered rings and a spinning dial, with the
  headline and sentence on a solid KIUT Green field at the bottom. The black
  panel, the shelf gradient and `#0D8DBE` are removed. The original floating
  rounded navigation pill is restored with its geometry intact and only
  recoloured.
- **Reason:** The owner's 2026-12-19 correction rejected tiny/faint repeated SVG
  decoration, generic AI patterns and the previous Leadership shelf.
- **Date:** 2026-12-19 (`DESIGN-009`).
- **Areas:** `components/site/{heroArt,ornaments,LeadershipHero,LeadershipArt,mastheads,primitives}.tsx`,
  `index.css`, public pages, `SiteHeader.tsx`.
- **Status:** Current. Change only with the owner's approval.

## D-021 — The Digital Club website lists KIUT Cyber Competition and links to the CTF app

- **Decision:** Keep the official Digital Club website as the only public
  discovery site. A single configurable competition record appears in public
  Events, member Events and member dashboard Next up. Its Register action links
  directly to the configured CTF application registration route. The CTF
  application owns account creation, login, dashboard and competition play.
  The CTF URL and event details come from Vite environment variables, not page
  constants.
- **Reason:** Approved product architecture: two connected applications with one
  public website, no duplicate CTF marketing homepage and no CTF event selector.
- **Date:** 2026-12-19 (`CTF-001`).
- **Areas:** `new-website-design/src/lib/ctfCompetition.ts`,
  `pages/public/Events.tsx`, `pages/member/Events.tsx`, `pages/member/Dashboard.tsx`.
- **Status:** Current.
