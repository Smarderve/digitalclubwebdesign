# CHANGELOG — KIUT Digital Club

Significant, verified changes to the repository.

**Format:** date · agent · task · summary · files · verification · commit.

Do not invent entries, dates, agents or verification. If a change was made by an
unknown agent, say so.

---

## Entries

### 2026-12-19 · Freebuff · CTF-001 — Vercel SPA fallback for public Events deep links

- **Summary:** Direct loads of SPA routes such as `/events` returned Vercel's `404: NOT_FOUND` because the production deployment had no fallback rewrite. Added `vercel.json` at the repository root and in `new-website-design/` with a fallback to `/index.html` for non-API paths. This keeps same-origin `/api/*` requests intact and lets React Router handle public and member routes after refresh or direct navigation.
- **Files changed:** `vercel.json`, `new-website-design/vercel.json`, `docs/CHANGELOG.md`, `docs/WORK_QUEUE.md`
- **Verification:** Production `/events` returns `200` after deployment; same-origin `/api/*` requests remain untouched.
- **Commit:** `ff3b370` on `main`, pushed and deployed to Vercel.

### 2026-12-19 · Freebuff · CTF-001 — Events masthead contrast correction

- **Summary:** Lowered the Events desktop hero wedge so it no longer sits behind the "Jump to calendar" and "Members see more events" links. The links remain readable over the light hero field.
- **Files changed:** `new-website-design/src/components/site/heroArt.tsx`, `docs/CHANGELOG.md`
- **Verification:** Pending production deployment check of the Events masthead.
- **Commit:** this task's commit on local `main`.

### 2026-12-19 · Freebuff · CTF-001 — KIUT Cyber Competition integration in Events and dashboard

- **Summary:** The Digital Club website is the public discovery point for the KIUT Cyber Competition, while the separate CTF application owns registration and participation. A single configurable event record is merged into the public Events list, member Events list and member dashboard Next up section. Its Register action opens the CTF `/register` route directly. `VITE_CTF_APP_URL` sets the CTF application URL, and `VITE_CTF_EVENT_STARTS_AT`, `VITE_CTF_EVENT_ENDS_AT` and `VITE_CTF_EVENT_VENUE` override the event details. Existing API events with the same title or slug are de-duplicated.
- **Files changed:** `new-website-design/src/lib/ctfCompetition.ts`, `new-website-design/src/pages/public/Events.tsx`, `new-website-design/src/pages/member/Events.tsx`, `new-website-design/src/pages/member/Dashboard.tsx`, `docs/CHANGELOG.md`, `docs/DECISIONS.md`, `docs/PROJECT_STATE.md`, `docs/WORK_QUEUE.md`
- **Verification:** `npm run typecheck` and `npm run build` pass. The CTF registration link and event metadata use environment-driven defaults. Populated public/member API states and responsive screenshots were not reviewed because the local Flask backend was not running.
- **Commit:** `80d737d` on `main`, pushed and deployed to Vercel.

### 2026-12-19 · OpenCode · DESIGN-009 — Strict three-colour palette, solid SVG field system and rebuilt Leadership hero

- **Summary:** Applied the owner's latest critical design correction across the
  whole SPA while preserving routes, content and behaviour.
  - **Palette:** every designed interface colour is now KIUT Green `#06AC6A`,
    Digital Club Blue `#13A9E3`, White `#FFFFFF` or a white-mixed tint of the two
    brand colours. Removed the `night` dark theme, neutral/legacy token ramps,
    custom accent picker, night CSS selectors, `#0D8DBE` shelf gradient, gold
    and amber values, and the last default Tailwind colour utilities in
    `admin/Finance.tsx`. Aligned `brand-300/400/500` to exact white mixes of green.
  - **Fields:** `.band-green` and `.band-blue` are full-width saturated brand
    fields with white typography, hairlines, badges and controls; the partner
    colour carries details. `.card-on-band` restores the light token context on
    white panels inside bands. Public pages alternate white with solid green and
    blue sections instead of defaulting to an all-white template.
  - **Navbar:** the original floating rounded glass pill is preserved and
    recoloured only; no full-width block. Verified geometry 390 px → x=32, w=326,
    h=56; 768 px → x=40, w=688, h=64; 1440 px → x=122, w=1196, h=64; radius
    9999 px; sticky in flow, fixed over the Leadership hero.
  - **SVG system:** rewrote `ornaments.tsx` and rebuilt `heroArt.tsx` around
    solid brand-colour slabs, clip paths, layered geometry, connecting paths
    and separator strips (`SectionLines`, `StageTrack`, `WaveLines`,
    `HeroFieldMotif`, `HERO_FIELDS`, `MobileHeroArt` with solid `MobileField`,
    and a bounded in-flow `IntroArt`). `JoinBand`, footer, auth shell,
    Leadership sections and `AppShell` (`DashboardMotif`) carry solid SVG
    compositions. All use the single `useSvgMotion` controller combining
    reversible scroll progress (`--p`, `data-draw`) with continuous loops
    (`data-flow`, `motion-spin`, `art-float`), off-screen pausing and
    reduced-motion completion. Scroll-driven paths never hide content.
  - **Leadership hero:** rebuilt `LeadershipHero.tsx` and `LeadershipArt.tsx` as
    one art-directed composition over the genuine club group photograph — solid
    blue architectural slab, solid green anchor with blue facet, white/green/blue
    flowing contours, ringed photo window, spinning dial and travelling points,
    with headline and sentence on a solid green field. Removed the black panel,
    shelf gradient and `#0D8DBE`.
  - **Generic decoration removed:** inert decorative eyebrow labels no longer
    render; numbered step/portrait badges, floating icon tiles, repeated card
    grids, standalone link/button underlines and repeated captions were removed
    from public pages. `LinkArrow` and `button` link variant no longer underline
    statically.
  - **Defects fixed:** clipped the auth decoration wrapper to remove an 85 px
    mobile horizontal overflow on login/register/forgot-password; guarded the
    admin projects date formatter against the non-date year string
    `"Published on homepage"` that crashed `/preview/admin/projects` with
    `RangeError: Invalid time value`.
- **Files changed:**
  - Design tokens/config: `new-website-design/src/index.css`,
    `new-website-design/tailwind.config.ts`
  - Shell and settings: `new-website-design/src/App.tsx`,
    `src/features/settings/preferences.ts`,
    `src/components/app/AppShell.tsx`, `src/components/app/AppearancePanel.tsx`
  - Site SVG and shared UI: `src/components/site/{LeadershipArt,LeadershipHero,ThemeToggle,cards,heroArt,mastheads,ornaments,primitives}.tsx`,
    `src/components/ui/{badge,button,misc}.tsx`, `src/lib/avatar.ts`
  - Pages: `src/pages/auth/AuthLayout.tsx`,
    `src/pages/admin/{Finance,Projects}.tsx`,
    `src/pages/member/CompetitionHub.tsx`,
    `src/pages/public/{About,Contact,Elections,Events,Gallery,Home,Leadership,Learn,Members,News,Projects,Topics}.tsx`
  - Documentation: `docs/CHANGELOG.md`, `docs/DECISIONS.md` (D-019, D-020;
    D-016/D-017 marked superseded), `docs/DESIGN_SYSTEM.md`,
    `docs/PROJECT_STATE.md`, `docs/WORK_QUEUE.md`
- **Verification:**
  - `npx tsc --noEmit -p tsconfig.json` passed (exit 0).
  - `npm run build` finished successfully (`✓ built in 17.10s`; only the
    existing chunk-size warning).
  - Playwright-core + Chrome audit of 207 route/viewport combinations
    (69 routes × 390/768/1440) covering all public, auth, record, preview
    member/admin routes: no horizontal overflow, no console/page errors after
    the two fixes, and computed-style inspection found only the three approved
    colours and exact white-mixed tints (SVG `<title>`/root defaults excluded
    as non-painted).
  - Scroll/reverse/pause/reduced-motion checks on `/` and `/leadership`: `--p`
    moved 1 → 0.53 → 0.45 → 0.53 → 1 on scroll forward and back; off-screen
    ornaments set `data-paused`; under `prefers-reduced-motion: reduce` all 18
    home and 20 Leadership reveals had opacity 1, `stroke-dashoffset: 0px`, and
    `animation-name: none` for flows/spins.
  - Navbar geometry measured at 390/768/1440; floating pill margins, radius and
    sticky/fixed behaviour confirmed.
  - Screenshots reviewed at desktop/tablet/mobile for Home, About, Leadership,
    Events, Projects, Contact, Members, Topics, Learn, Gallery, News,
    Elections, login, preview member/admin and admin projects.
- **Not verified:** The Flask backend was unavailable during verification
  (`ECONNREFUSED 127.0.0.1:5051`), so API-backed public/member/admin routes
  were checked in loading/empty/error states only; preview routes used local
  demo data. Populated live-data states, non-Chromium browsers and real
  mobile devices were not verified. Strict green/blue text on white has lower
  contrast than neutral text by design of the owner's palette.
- **Commit:** the `DESIGN-009` commit on local `main` (see
  `git log --grep DESIGN-009`). Not pushed or deployed.

### 2026-12-14 · Freebuff · MOBILE-001 — Phone and tablet SVG has its own composition

- **Summary:** The desktop hero drawings were being squeezed into the phone
  viewport with `preserveAspectRatio="none"`. Rings became tall ellipses, curves
  crossed headings and paragraphs, and some shapes ran past the right edge.
  Phones and tablets below `lg` now get `MobileHeroArt`, a separate composition:
  one small corner object in the empty strip above the copy, and one thin rail in
  the left margin. Both keep their proportions and stay out of the text column.
  The desktop compositions are unchanged above `lg`. `SectionLines` also gains a
  short phone motif instead of the compressed wide line group.
- **Page coverage (360, 390 and 430):**
  - Home: corner weave with a ring; curve rail.
  - About: rising arc and node; curve rail.
  - Leadership: bracket and ring on the photograph, below the navbar; no rail.
  - Projects: measured line and ticks; measured rail.
  - Topics: branch corner; branch rail.
  - Learn: page arcs; curve rail.
  - Members, Students, Alumni: constellation and directory ticks; branch or
    measured rail.
  - Events: date ticks and node; stepped rail.
  - News: bulletin rules; measured rail.
  - Gallery: offset frame pair; stepped rail.
  - Contact: signal ticks and ring; signal rail.
  - Elections: ballot steps and check; stepped rail.
  - Verify ID, Verify certificate, record pages: compass arc and node; signal
    rail.
- **Files changed:**
  - `new-website-design/src/components/site/heroArt.tsx` (`MobileHeroArt`,
    `MobileMark`, `MobileCorner`, `MobileRail`, phone `SectionLines`)
  - `new-website-design/src/components/site/mastheads.tsx`,
    `HomeHero.tsx`, `LeadershipHero.tsx`
  - `new-website-design/src/pages/public/{VerifyId,News,Elections,EventRsvp,EventDetail,MemberProfile}.tsx`,
    `new-website-design/src/pages/lms/VerifyCertificate.tsx`
  - Documentation: `docs/CHANGELOG.md`, `docs/DECISIONS.md` (D-018),
    `docs/DESIGN_SYSTEM.md`, `docs/PROJECT_STATE.md`, `docs/WORK_QUEUE.md`
- **Verification:** `npm run typecheck` and `npm run build` pass. Every public
  route was rendered at 360×844, 390×844 and 430×844: no horizontal overflow,
  the corner object sits 56–64px wide inside the top strip, the rail stays in the
  left 20px margin, and no shape crosses the text column. Screenshots reviewed
  for all 16 routes including the empty record states.
- **Not verified:** The night theme was not viewed on mobile. Record routes with
  no API data show their empty state; their mobile art was checked on the empty
  page, not over populated records.

---

### 2026-12-12 · Freebuff · DESIGN-008 — Leadership profile is an open section with the portrait on the left

- **Summary:** The left profile was a card: tinted panel, green rule and padding,
  with the portrait above the details. It is now one open section. The portrait
  holds the left edge, and the name, role, department, session, programme, year
  and factual line read beside it on the right at every width. The panel has no
  background, border or padding box. The profile takes five of twelve columns and
  the portrait grid takes seven.
- **Files changed:**
  - `new-website-design/src/components/site/LeadershipProfile.tsx`
  - Documentation: `docs/CHANGELOG.md`, `docs/DESIGN_SYSTEM.md`,
    `docs/PROJECT_STATE.md`, `docs/WORK_QUEUE.md`
- **Verification:** `npm run typecheck` and `npm run build` pass. Rendered
  `/leadership` at 1440×1000 and 390×844: the portrait sits left of the details,
  there is no card background or padding, no horizontal overflow, the profile
  stays beside the grid on load, and choosing Paul Francis Wasira changes the
  profile name and facts in place.
- **Not verified:** The night theme was not viewed for this section.

---

### 2026-12-12 · Freebuff · SVG-001 — Line-and-object hero art on every public page

- **Summary:** The previous section SVG used large filled fields. Those fields
  are removed. Each public hero now has its own composition of flowing curves,
  guides, brackets, nodes, rings and ticks, built from
  `components/site/heroArt.tsx` on the shared `useSvgMotion` controller. The art
  sits around the hero content, not behind a filled shape. Lower sections use
  small `SectionLines` groups, plus the existing rails and ornaments.
- **Public pages found:** `/`, `/about`, `/leadership`, `/projects`, `/topics`,
  `/learn`, `/members`, `/students`, `/alumni`, `/elections`, `/news`, `/events`,
  `/gallery`, `/contact`, `/verify-id`, `/verify-certificate`, plus record routes
  `/members/:username`, `/elections/:id`, `/news/:id`, `/events/:id`,
  `/events/:id/rsvp`, `/verify-id/:memberId`, `/verify-certificate/:id`, and
  `/auth/*`.
- **Hero art added:** Home (weave of green and blue curves, ring pair, brackets),
  About (origin arc, step ticks, rings), Leadership (haloed arc and orbit over
  the photograph), Projects (blueprint brackets, measured guide), Topics (branch
  tree with terminal nodes), Learn (open-page arcs, ruled lines, ring), Members
  (constellation and connectors), Students/Alumni/Members hub (roster rail and
  orbit), Events (date orbit, day ticks, calendar outline), News (bulletin rules,
  marker, broadcast arcs), Gallery (frame trail and rail), Contact (signal line,
  ring pair, measured ticks), Elections (ballot path and check box). Record pages
  use `IntroArt` (wave or compass) with a header rule, node and ring.
- **Animation:** every composition carries several `data-draw` paths, at least
  one `data-flow` travelling line at its own speed, one `art-float` group, and
  `motion-spin` where a ring is the subject. Off-screen loops pause and reduced
  motion shows the finished state.
- **Cropping and positioning:** all art is placed inside the hero box and sized
  to it. Oversized rings and orbits are hidden below `sm` so they cannot distort
  into large ellipses. No page has horizontal overflow. The old negative offsets
  (`-right-32`, `-left-40`, and similar) are gone.
- **Files changed:**
  - New: `new-website-design/src/components/site/heroArt.tsx`
  - Removed: `new-website-design/src/components/site/compositions.tsx`
  - `new-website-design/src/components/site/{mastheads,HomeHero,LeadershipHero}.tsx`
  - `new-website-design/src/pages/public/{Home,About,Topics,Events,Projects,News,EventDetail,EventRsvp,Elections,MemberProfile,VerifyId}.tsx`
  - `new-website-design/src/pages/lms/VerifyCertificate.tsx`
  - `new-website-design/src/index.css`
  - Documentation: `docs/CHANGELOG.md`, `docs/DECISIONS.md` (D-017),
    `docs/DESIGN_SYSTEM.md`, `docs/PROJECT_STATE.md`, `docs/WORK_QUEUE.md`
- **Verification:** `npm run typecheck` and `npm run build` pass. Sixteen public
  routes were rendered at 1440×900 and 390×844: each has drawn and travelling
  hero lines, no horizontal overflow, and the art stays inside its hero. Home,
  About, Leadership, Projects, Topics, Learn, Members, Students, Alumni,
  Elections, News, Events, Gallery, Contact, Verify ID and Verify Certificate
  were viewed at desktop; mobile was viewed for Home, About, Leadership, Learn,
  Members, Students, Events, Gallery and Contact.
- **Not verified:** The local API on `127.0.0.1:5051` is down. The record routes
  `/news/:id`, `/events/:id`, `/events/:id/rsvp`, `/elections/:id`,
  `/members/:username` and `/verify-id/:memberId` show their not-found or empty
  state, so their `IntroArt` was not visually checked in place. The auth pages
  keep their existing `BrandOrbit` and were not changed.

---

### 2026-12-12 · Freebuff · LEAD-007 — Smaller, layered brand-blue shelf on the Leadership hero

- **Summary:** The hero used one large, flat blue panel with a shallow curve.
  The shelf is now smaller: the blue body is 144 px tall at 1600×880, and the
  whole blue area is about 27% of the viewport, down from about 40%. The edge is
  one ridge that stands high at the left, where the headline starts, and settles
  into the shelf top two thirds across, so the right side of the photograph
  stays open. A deeper brand-blue second shelf sits one step above it, and a
  KIUT Green line with one node follows the front edge. The surface runs from
  Digital Club Blue `#13A9E3` to the approved deeper blue `#0D8DBE`; no other
  blue is added. Panel type stays fixed dark ink.
- **Files changed:**
  - `new-website-design/src/components/site/LeadershipHero.tsx`
  - Documentation: `docs/CHANGELOG.md`, `docs/DECISIONS.md` (D-016),
    `docs/DESIGN_SYSTEM.md`, `docs/PROJECT_STATE.md`, `docs/WORK_QUEUE.md`
- **Verification:** `npm run typecheck` and `npm run build` pass. Rendered
  `/leadership` at 1600×880, 1440×900 and 390×844: the shelf body is 144 px and
  the whole blue area is about 27% of the 880 px viewport; the panel background
  computes to the `#13A9E3`–`#0D8DBE` gradient; the headline computes to dark ink
  at 46.4 px; there is no horizontal overflow. Reduced motion computes
  `animation-name: none` and the edge keeps its finished stroke.
- **Not verified:** The shelf was not viewed in the night theme.

---

### 2026-12-12 · Freebuff · DESIGN-007 — Leadership uses the reference layout: permanent profile on the left, role-ordered grid on the right

- **Summary:** The Meet the team section now has two areas, as the owner's
  reference shows. The left area is a permanent profile column: the selected
  leader's portrait, name, position, department, session, programme and year, and
  one factual line from the roster. It shows the Chairperson on load and changes
  when another portrait is chosen. It has no close mode, no close button and no
  collapse control. The right area is one continuous portrait grid in roster
  order, so each executive position reads first, left to right, and each team
  follows. The profile is sticky beside the grid on wide screens and sits above
  the grid on phones. The green rule still marks the portrait shown in the
  profile.
- **Supersedes:** The inline panel of `LEAD-005` / `D-014`, which placed the
  facts panel after the selected portrait inside one grid.
- **Files changed:**
  - `new-website-design/src/components/site/LeadershipProfile.tsx`
  - Documentation: `docs/CHANGELOG.md`, `docs/DECISIONS.md` (D-015),
    `docs/DESIGN_SYSTEM.md`, `docs/PROJECT_STATE.md`, `docs/WORK_QUEUE.md`
- **Verification:** `npm run typecheck` and `npm run build` pass. Rendered
  `/leadership` at 1440, 768 and 390 px: no horizontal overflow, the profile
  shows Isaya Benson Kibaso on load, choosing Paul Francis Wasira changes the
  profile name and facts in place, no close or collapse control exists, the
  profile stays at the top of the viewport while the grid scrolls (sticky at
  1440), and the grid keeps roster order left to right. Portraits remain sample
  images, as before.
- **Not verified:** The local API on `127.0.0.1:5051` is still down; this section
  reads local roster data and is not affected.

---

### 2026-12-12 · Freebuff · BRAND-003 — Rebuild the club giraffe mark without a crop

- **Summary:** The raster club mark was a tight crop: the horns touched the top
  edge and the hooves touched the bottom edge. The mark, its 512 and 192 px
  copies, the 180 px touch icon and both favicons are rebuilt from the full
  green giraffe artwork, centred with clear space, on a transparent ground.
  The Community section of the Leadership page now places the mark inside the
  SVG ring pair, on the ring centre, instead of positioning it with CSS. It
  therefore scales and stays aligned with the rings.
- **Files changed:**
  - `new-website-design/public/brand/kiut-giraffe-mark.png`
  - `new-website-design/public/brand/kiut-giraffe-{192,512}.png`
  - `new-website-design/public/brand/apple-touch-icon.png`
  - `new-website-design/public/brand/favicon-{32,96}.png`
  - `new-website-design/src/components/site/LeadershipArt.tsx`
- **Verification:** The rebuilt 512 px mark and favicon were viewed: the horns,
  ears, leaf and all four legs are inside the frame. `/leadership` was rendered
  at 1440 px and the Community mark sits on the ring centre with the full
  giraffe visible. `npm run typecheck` and `npm run build` pass.

---

### 2026-12-12 · Freebuff · LEAD-005 — Full-screen Leadership hero, Option 6 panel, roster update and section SVG compositions

- **Summary:** The Leadership hero is now a full-viewport section. The genuine
  group photograph fills it, the floating pill stays over the photo, and the
  headline and one sentence sit in a Digital Club Blue panel that rises from the
  bottom edge along a drawn curve with a KIUT Green line. The near-black SVG
  ground is gone, so the page's large graphic block is brand blue. The type on
  that panel is fixed dark ink, because the panel is a brand surface in every
  theme. The hero photograph keeps no CSS tint or grade; the source file's cyan
  cast was reduced by a mild white-balance correction applied to the asset.
- **Panel:** The separate left profile area and its `Close profile` button are
  removed. The directory is one continuous grid, and the selected portrait is
  followed inside that grid by a compact facts panel, so the panel sits beside
  the portrait it belongs to (two grid columns on wide screens, full width on
  phones). Choosing another leader moves the panel. There is no open/close mode,
  no modal, drawer or flip.
- **Roster:** 16 leaders. Radhia Abdallah replaces Clerius Clerius as Deputy
  Secretary; Clerius moves to Event Planning Officers; Shamim Abdallah joins
  Coordination Officers; Abubakar Sharifu joins Communication & Branding. The
  directory, its panel and the structure chart all read from
  `data/leadership.ts`, so the chart updates with the same change. The three
  added members have no photograph on file and show their initials; no
  unrelated face was used.
- **SVG:** New `compositions.tsx` adds four large section fields (`AtlasField`,
  `LatticeField`, `RidgeField`, `OrbitField`) built on the existing
  `useSvgMotion` controller and the `data-draw` / `data-flow` system. Home uses
  all four across its club, programme, learning and projects sections; About,
  Topics, Events, Projects and News each use one or two. Opacity, weight and
  speed differ per field so the compositions read as one language, not one
  repeated graphic.
- **Files changed:**
  - `new-website-design/src/components/site/LeadershipHero.tsx`
  - `new-website-design/src/components/site/LeadershipProfile.tsx`
  - New: `new-website-design/src/components/site/compositions.tsx`
  - `new-website-design/src/data/leadership.ts`
  - `new-website-design/src/index.css`
  - `new-website-design/src/pages/public/{Home,About,Topics,Events,Projects,News}.tsx`
  - `new-website-design/public/images/club/devfest-group-wide-{800,1600}.jpg`
  - Documentation: `docs/CHANGELOG.md`, `docs/DECISIONS.md`,
    `docs/DESIGN_SYSTEM.md`, `docs/PROJECT_STATE.md`, `docs/WORK_QUEUE.md`
- **Verification:** `npm run typecheck` and `npm run build` pass (the only build
  warning is the existing 500 kB chunk notice). Rendered `/leadership` at 1440,
  768 and 390 px: hero height equals the viewport (900/1024/844 px), no
  horizontal overflow, 16 names and titles in `displayOrder`, count label
  `16 members`, panel opens beside the selected portrait (24 px gap at 1440,
  same row and height), panel updates on a new selection, no close control
  exists, and the structure chart lists all 16 names under the right positions.
  Night theme renders the blue panel with its dark type. Reduced motion computes
  `animation-name: none` and `stroke-dasharray: none` on the flow paths. Home,
  About, Events and News compositions were viewed at 1440 px in both themes.
- **Not verified:** The local API on `127.0.0.1:5051` is still down, so the
  project and news lists render their empty and error states instead of data.
  The corrected hero photograph was checked by eye, not measured.

---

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
