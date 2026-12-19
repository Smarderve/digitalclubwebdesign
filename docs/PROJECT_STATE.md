# PROJECT STATE — KIUT Digital Club

**Last verified:** 2026-12-19
**Verified by:** OpenCode (`DESIGN-009` strict palette, SVG field system and Leadership hero correction)
**Baseline code commit:** `6ce9d2d` — "Give phones and tablets their own SVG hero compositions"
**Latest completed task:** `DESIGN-009` — strict three-colour palette, solid page-specific SVG system, rebuilt Leadership hero and restored floating navbar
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
| HEAD at verification | `6ce9d2d` plus the `DESIGN-009` commit |
| Divergence | Local is ahead of `origin/main`; not pushed |
| Nested repositories | None. `current-website/DIgital-Club` has no `.git` and is tracked as ordinary files (mode `100644`) |
| Submodules | None (`git submodule status` empty, no `.gitmodules`) |
| Staged files | None |
| Modified tracked | None after the `DESIGN-009` commit |
| Untracked | `.vite/` build cache at the repository root (do not commit) |
| Ignored | `node_modules/`, `dist/`, `*.log`, `.DS_Store`, `.freebuff/project-id` |

### Working tree after `DESIGN-009`

The strict palette correction, SVG field system, Leadership hero rebuild and
related fixes were committed as one logical commit (`DESIGN-009`). `tsconfig.tsbuildinfo`
was not staged. The only untracked entry is the root `.vite/` cache.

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

### Leadership directory
- Two areas: a permanent profile column on the left and one continuous,
  rank-ordered portrait grid on the right. On phones the profile sits above the
  grid. No category headings and no separate department blocks.
- The profile is an open section, not a card: no panel background, border or
  padding. It opens with the Chairperson and changes when another portrait is
  chosen. The portrait holds the left edge and the name, position, department,
  session, programme or year and factual line sit beside it on the right. It is
  sticky beside the grid on wide screens and cannot be closed or collapsed.
- Every portrait shows the full name and official title directly below it. A
  green rule marks the portrait shown in the profile. Selection uses
  `aria-pressed`; the profile is a labelled region.
- The structure chart and closing CTA follow the directory.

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
- Three light palettes driven by CSS custom properties (`clean` white, `fresh`
  Green Field, `ocean` Digital Blue). The public toggle switches between the
  green-led and blue-led fields; the `night` theme and custom accent picker are
  removed.
- All interface tokens resolve to KIUT Green `#06AC6A`, Digital Club Blue
  `#13A9E3`, white, or white-mixed tints of those colours. `.band-green` and
  `.band-blue` are full-width saturated fields; `.card-on-band` restores light
  tokens on white plates inside them.
- Shared reveal hook (`useScrollReveal`) on all pages; content stays visible
  without JavaScript and under reduced motion.
- Shared SVG controller (`useSvgMotion`) with scroll progress (`--p`),
  reversible `data-draw`, continuous `data-flow` / `motion-spin` / `art-float`,
  viewport pausing (`data-paused`) and reduced-motion completion.
- Solid-field SVG libraries: `ornaments.tsx` (shared ornaments and footer art),
  `heroArt.tsx` (per-page hero fields, `SectionLines`, `StageTrack`,
  `WaveLines`, `MobileHeroArt`, bounded `IntroArt`), `LeadershipArt.tsx` and
  `LeadershipHero.tsx` (Leadership art-directed hero and section compositions).

---

## 4. Partially implemented features

| Area | State |
|---|---|
| Public data | Most public pages read the API; Home, About, Topics, Learn, Contact and Leadership still mix static content |
| Admin data | Dashboard/Members/Admins/Events/EventGallery/Finance use API modules; many modules still import `data/demo.ts` (Competitions, Elections, Payments, Projects, Quizzes, Rewards, RSVPs, Sessions, Settings, Teams, Messages, Newsletter, News, Gallery, MemberIds) |
| LMS | Feature store is local; member learning routes are wired but not fully server-backed |
| Leadership portraits | 13 temporary sample photographs flagged `samplePortrait: true`, plus 3 members with no photograph who show initials. The page states this |
| Admin notifications | `AdminLayout` passes a hardcoded `unread={4}` |
| Theme system | Resolved by `DESIGN-009`: only `clean`, `fresh` and `ocean` remain and every token is an approved colour or white tint |
| SVG distribution | Hero and section compositions cover every public page, record pages carry a bounded in-flow `IntroArt` strip, footer/auth/JoinBand use solid ornament fields, and `AppShell` renders a shared `DashboardMotif` behind preview dashboards. Member/admin body sections mostly rely on that shared shell motif |
| Public/live data verification | Backend was offline during `DESIGN-009` verification (`ECONNREFUSED 127.0.0.1:5051`), so API-backed pages were verified in their loading/empty/error states only; preview dashboards were verified with local demo data |

---

## 5. Completed: `MOTION-001` (ornament system and palette extension)

The previously uncommitted work is reviewed, completed and committed.

Delivered:

- `ornaments.tsx` and `svgMotion.ts` added as the single decorative SVG source
  and its controller.
- Ornaments wired into every public masthead, Home, Leadership, Auth and the
  member competitions hub.
- `FlowRule` added to dashboard page headers (`components/app/primitives.tsx`).
- `BrandOrbit` behind the authentication surface (`AuthLayout`).
- `PathChain` above the competitions tabs (`CompetitionHub`).
- `Seam`, `CommitteeArc` and `TeamsBridge` on Leadership.
- `index.css` palette conversion: `sand`, `ocean`, `ocean-dark`, `slate` brand
  ramps and accents moved from terracotta/navy/copper to the official green and
  blue ramps; motion CSS added.
- `preferences.ts` theme preview tokens adjusted to the same ramps.

Corrections made during review (all part of the same task):

- Home's `FlowRule` now sits inside a positioned wrapper, so it occupies its
  intended 100%-width strip instead of relying on static absolute placement.
- The mobile Leadership hero SVG received its own `useSvgMotion` controller; the
  desktop SVG already had one.
- `CommitteeArc` and `TeamsBridge` received controllers so their travelling
  dashes pause off screen.
- The legacy `.lead-scroll-draw` rules in the utilities layer now exclude
  `[data-flow]`, so the one-shot draw no longer overrides the continuous dash on
  the same paths. Verified computed `animation-name` is `motion-flow`.

Full task record: `docs/WORK_QUEUE.md` `MOTION-001`; evidence in
`docs/CHANGELOG.md`.

---

## 6. Known issues and verified gaps

1. **White/neutral dominance (resolved by `DESIGN-009`).** Public pages now
   carry full-width `.band-green` and `.band-blue` sections (home programme and
   community fields, About recognition and CTA, Events calendar, News field,
   Gallery media, Elections field, Leadership closing sections, footer) plus
   solid SVG fields in every hero and separator strip.
2. **Blue absent from surfaces (resolved by `DESIGN-009`).** Digital Club Blue
   owns full-width sections, solid SVG slabs, the Leadership hero slab, footer
   and dashboard motifs, as well as typography and linework.
3. **Residual unapproved colours (resolved by `DESIGN-009`).** Computed-style
   audit across 69 routes × 3 widths found only `#06AC6A`, `#13A9E3`, white and
   their white-mixed tints painted in the interface. `#0D8DBE`, gold, amber and
   default Tailwind `text-green-*`/`text-amber-*` status colours were removed;
   the last two default utility colours were in `pages/admin/Finance.tsx`.
4. **Sample leadership portraits.** All 13 are placeholders. The alt text says
   "not a photograph of the member"; the note is displayed on the page. They must
   be replaced with official photographs (`LEAD-001`).
5. **Duplicated drawing systems (partly resolved).** Legacy one-shot classes
   (`.reveal-draw`, `.lead-scroll-draw`, `.lead-draw`) still exist in CSS, but
   the public hero/section SVG compositions and shared ornaments use the single
   `useSvgMotion` model. Full CSS cleanup remains optional debt.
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
9. **Unpushed history.** Several local commits (including `DOC-001` and
   `MOTION-001`) are ahead of `origin/main`. Do not push without explicit
   permission.
10. **Line endings.** Git reports LF→CRLF normalisation warnings on several
    modified files. Cosmetic but noisy in diffs.
11. **Graded hero photograph.** `public/images/club/devfest-group-wide-1600.jpg`
    was heavily cyan-graded in the source file. `LEAD-005` applied a mild
    white-balance correction to the 800 px and 1600 px files; the owner's
    ungraded original is still wanted (`LEAD-003`).
12. **Minor build/runtime warnings.** Tailwind warns that
    `theme('colors.lime')` in `.kb-unread` is invalid, and React warns about the
    `fetchPriority` prop on the Leadership hero `<img>`. Neither is caused by
    `MOTION-001`.

---

## 7. Current design state (`DESIGN-009`)

- Typography: Inter Variable only, sentence case; headings and emphasis in
  KIUT Green, body and metadata in Digital Club Blue on light surfaces, white
  with blue/green details on saturated bands, green headings + blue body inside
  `.card-on-band`.
- Tokens: strict three-colour system. `brand-*` and `ink-*` scales resolve to
  KIUT Green, Digital Club Blue or exact white-mixed tints of those two; there
  is no neutral grey ramp or dark theme.
- Layout: `container-editorial`, page-specific editorial mastheads, alternating
  white / solid green / solid blue fields, solid separator strips with clipped
  SVG contours. Generic eyebrow labels, numbered badges, floating icons,
  underlines and repeated card grids were removed from public pages.
- Navbar: original floating rounded pill restored and recoloured only; it has
  its own glass surface, side margins and radius at every width (390 px:
  x=32, w=326, h=56; 768 px: x=40, w=688, h=64; 1440 px: x=122, w=1196, h=64).
  `fixed` glass overlay over the Leadership hero, `sticky` in flow elsewhere.
- Palette verified by computed style at 390/768/1440; no horizontal overflow on
  any tested route after fixing the auth mobile decoration clip.

---

## 8. Current animation and SVG state

- No animation libraries. CSS keyframes + two hooks.
- `useScrollReveal`: one IntersectionObserver for `[data-reveal]`, stagger
  groups, MutationObserver for late content, content stays visible without JS
  and under reduced motion.
- `useSvgMotion`: writes `--p`, toggles `data-paused` off screen, completes
  paths under reduced motion.
- Continuous: flowing dashes (`data-flow`), slow rotation (`motion-spin`),
  floating objects (`art-float`), combined with scroll-driven path draw
  (`data-draw`) and transforms. Speeds vary by composition.
- Coverage: every public hero has a page-specific solid SVG composition;
  `SectionLines` / `StageTrack` / `WaveLines` provide solid separator strips;
  `IntroArt` adds a bounded 128 px in-flow SVG strip on record pages; `JoinBand`
  and the footer carry solid SVG fields; `AppShell` renders `DashboardMotif`
  behind preview dashboards. All 69 audited routes reported SVG elements.
- Verified in browser on home: `--p` changes with scroll and reverses
  (1 → 0.53 → 0.45 → 0.53 → back to 1), off-screen ornaments receive
  `data-paused`, and with `prefers-reduced-motion: reduce` all reveal elements
  are visible, `stroke-dashoffset` is `0px`, and `motion-flow` / `motion-spin`
  compute to `none`.
- Main limitation: member/admin body sections mostly rely on the shared shell
  motif rather than per-screen art, and the legacy one-shot CSS classes remain.

Full requirements: [`docs/DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md).

---

## 9. Navbar state

- Implementation: `z-40 px-3 pt-3` → `container-editorial` →
  `glass-nav ... rounded-full h-14/16`. There is no full-width header surface.
- On `/leadership` the header is `fixed` with the `nav-over-hero` modifier, so
  the photograph begins at the very top of the page and the pill floats over it.
  The modifier raises the glass opacity for wordmark contrast.
- Every other public page uses the `sticky` bar in flow.
- Git history: `glass-nav` introduced in `0107a57`. The previous form
  (`fd53830`) was a `rounded-xl` bordered bar. No commit has replaced the pill
  with a full-width block.
- The `NAV-001` positioning gap is closed: the bar is a true overlay where the
  page design needs it, and it keeps its geometry everywhere else. No full-width
  header was added.

---

## 10. Brand colour implementation

| Requirement | Current state |
|---|---|
| KIUT Green `#06AC6A` | Tokenised and used for full-width `.band-green` fields, headings, primary actions, SVG slabs/contours, footer and focus |
| Digital Club Blue `#13A9E3` | Tokenised and used for full-width `.band-blue` fields, body copy/labels, SVG slabs/contours, Leadership hero slab and footer |
| White `#FFFFFF` | Contrast, photography mattes and typography/linework on saturated fields; white-tinted brand mixes form pale grounds |
| No other interface colours | Met in computed-style audit across 69 routes × 390/768/1440: only the three colours and white-mixed tints are painted |
| Natural photo colour | Met: no CSS tint or grade; Leadership hero uses the available club photograph (`LEAD-003` still owns supplying the ungraded original file) |
| Green and blue both visible | Met: every public page carries full-width or solid SVG fields of both colours alongside white content areas |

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
| SVG scroll controller | `new-website-design/src/lib/svgMotion.ts` |
| SVG ornament library | `new-website-design/src/components/site/ornaments.tsx` |
| Leadership page | `new-website-design/src/pages/public/Leadership.tsx` |
| Leadership components | `LeadershipHero.tsx`, `LeadershipProfile.tsx`, `LeadershipStructure.tsx` |
| Leadership SVG compositions | `new-website-design/src/components/site/LeadershipArt.tsx` |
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

`DESIGN-009` is complete and committed locally. Do not reopen it without a
specific regression.

**Remaining work, in order:**

1. `LEAD-001` — replace the temporary leadership portraits with official
   photographs.
2. Re-verify API-backed pages when the Flask backend is running; `DESIGN-009`
   could only view their loading/empty/error states.
3. `UI-001` — remove dead `eyebrow` props from call sites or delete the prop.
4. `BUILD-001` — stop tracking `tsconfig.tsbuildinfo`.
5. Remaining admin/member backend migration (`DATA-001`, `DATA-002`) and stale
   root docs reconciliation (`DOC-002`).
   removing the remaining residual hex values.
2. `MOTION-002` — consolidate the one-shot and scroll drawing models.
3. `MOTION-003` — extend SVG compositions to major sections of every public page.
4. `LEAD-001` — replace the 13 sample portraits and remove the placeholder note.

Unblock `LEAD-001` by replacing the cyan-graded hero asset as well (§6 item 11).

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

### Verified for `MOTION-001`
- `npm run typecheck` (`tsc -b --noEmit`) passes with no errors.
- `npm run build` completes and exits 0; the only warning is the pre-existing
  `colors.lime` utility warning.
- Computed style of the Leadership flow paths is `animation-name: motion-flow`
  (19s and 21s), confirming the one-shot rule no longer overrides them.
- Ornament wrappers toggle `data-paused` off screen and clear it when visible.
- Under `data-motion="reduced"`, flow paths compute `animation: none` and
  `stroke-dasharray: none`.
- No horizontal overflow at an emulated 390 px or 1440 px viewport
  (`scrollWidth === clientWidth`).
- Visually inspected: Leadership at 390/768/1440, Home at 390, Auth login at
  390/desktop, competitions preview at 390/desktop.

### Assumed or unverified
- Whether the 13 sample portraits are AI-generated. They are verified as
  placeholder imagery (flagged in data and alt text); generation method cannot
  be proven from the files. Two viewed samples are stylistically inconsistent
  (studio vs street), so they are definitely not a single authentic club shoot.
- Whether the owner's "original navbar" predates commit `0107a57`.
- Other pages were not re-captured for this pass; the page-level visual findings
  above are limited to the routes listed.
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

---

## 15. Brand system correction (2026-12-10)

The brand palette and the typography palette are now separate systems.

- **Interface:** KIUT Green `#06AC6A`, Digital Club Blue `#13A9E3` and white
  paint backgrounds, bands, navigation, buttons, borders, icons, SVG and states.
- **Typography:** a cool neutral `ink-*` ramp carries headings, body copy,
  descriptions and metadata. Ordinary text is never green or blue.
- **On colour:** text inside `.band-green` and `.band-blue` is white; white
  panels inside a band restore the neutral ramp.
- Themes are reduced to `clean`, `fresh` and `ocean`; all three are light and use
  only the approved colours.
- `docs/DESIGN_SYSTEM.md` §1–§3 documents the split and the contrast rules.

---

## 16. Leadership correction (2026-12-11)

- The floating navbar is back to its original form: the capsule spans the
  editorial container, detached from the top and side edges.
- The leadership hero is an editorial split. A genuine DevFest group photograph
  fills one side with no grade and no overlay; the headline and one sentence sit
  on white beside it, with a single drawn green rule. The green field, blue disc,
  turning arcs and exit line are gone, and so are the two decorative arcs that
  continued them into the sections below.
- The `sample-*` portraits are deleted. No generated face is presented as a
  member. A member without a photograph now shows a line of record: name,
  position, programme and year. The frame and its turn return when a real
  photograph is set.

---

## 17. Scroll reveals extended to listings (2026-12-11)

The reveal system already covered public sections and dashboards. This pass adds
stagger groups to the content that repeated items use:

- Events: the calendar list and the three-card band.
- Members: the overview grid and the directory split.
- Gallery: the masonry media wall.
- Projects: the featured record.
- Learning: My Learning tiles and course list, Certificates, Achievements,
  Course Detail practicals, Learning Paths.
- `EditorialFigure` now uses the image preset, so editorial photographs settle
  slightly after the text beside them.

No new animation system, no layout change. Verified at 1440 and 390 px with and
without reduced motion; nothing stays hidden after a full scroll.

---

## 18. Leadership composition, footer and logo (2026-12-11)

- Navbar: unchanged floating capsule; the page no longer pads a white strip above
  the hero, so the photograph starts at the top and the bar floats over it.
- Leadership hero: one genuine DevFest photograph, full width, no grade. A white
  shelf rises out of it along one curve; the green edge draws with scroll and a
  blue contour travels the same path. The headline sits on the shelf.
- Executive Committee: white surface, left-aligned heading, and five text entries
  in one row with a rule above each. No pale-green field.
- Our Teams: one white directory. Each department is a row of a title and
  description beside its members, separated by hairlines. The large green block is
  gone; all names and roles are unchanged.
- Leadership Structure: the same diagram, on white, with a wider gap below the
  heading. Remaining work: enlarge the node text and tighten the empty band.
- Footer: white, with one organic boundary drawn as a green edge and a travelling
  blue contour. It replaces the solid green footer on every page.
- Logo: the new full-colour mark is used in the navbar, footer, sign-in header,
  dashboard sidebar and membership card. The giraffe mark is used for the favicon,
  app icons, the collapsed sidebar, the assistant header and the small verifying
  pages. Old `digital-club-logo.svg` is removed.

---

## 19. Brand accents and public dark mode (2026-12-11)

- `.band-green` / `.band-blue` are neutral sections with a hairline; the full
  green and blue fields are gone. Ornaments keep their brand strokes.
- `night` theme added: deep neutral surfaces, light text, green controls, all
  borders and states defined. The public dark toggle now selects it.
- Sign-in page is neutral instead of a solid green field.
- Home hero highlights are a thin brand underline, not a filled block.
- Old theme ids map onto the four current themes.

---

## 20. Leadership hero, roster and section SVG compositions (2026-12-12)

- Leadership hero: the genuine group photograph fills a full-viewport section.
  The floating pill stays over it. A small layered blue shelf holds the headline
  and one sentence: about 27% of the viewport, with a ridge edge that stands high
  at the left and settles into the shelf top two thirds across. A deeper blue
  shelf sits one step above it. The surface runs from `#13A9E3` to `#0D8DBE` and
  a KIUT Green line with one node follows the front edge. The panel's type is
  fixed dark ink in every theme. The photograph has no CSS tint or grade.
- Leadership directory: 16 leaders. A permanent profile column sits on the
  left with the Chairperson shown on load, and the portrait grid fills the right
  in roster order. Choosing a portrait changes the profile in place. The profile
  has no close or collapse control. See `DESIGN-007` in `docs/CHANGELOG.md`.
- Roster: 16 people. Radhia Abdallah is Deputy Secretary; Clerius Clerius is an
  Event Planning Officer; Shamim Abdallah is a Coordination Officer; Abubakar
  Sharifu is in Communication & Branding. The directory, panel and structure
  chart read from one data file.
- Portraits: the 13 existing sample photographs remain, flagged in data and alt
  text. The three added members have no photograph on file and show initials.
- Hero SVG: `components/site/heroArt.tsx` gives every public hero its own
  line-and-object composition on `useSvgMotion`: Home, About, Leadership,
  Projects, Topics, Learn, Members, Events, News, Gallery, Contact, Elections,
  the student/alumni directory, and one `IntroArt` for record pages. Each uses
  `data-draw`, `data-flow`, a small floating group and, where it suits, a slow
  ring. The large filled `compositions.tsx` fields are removed; lower sections
  use `SectionLines` line groups instead. See `SVG-001` in
  `docs/CHANGELOG.md`.
- Mobile SVG: below `lg`, `MobileHeroArt` replaces each desktop drawing with a
  small corner object and a left-margin rail, both proportioned and clear of the
  text column. `SectionLines` shows a short phone motif below `sm`. See
  `MOBILE-001` in `docs/CHANGELOG.md`.
- Correctness note: §16 said the `sample-*` portraits were deleted. They are
  still present in `public/images/leadership/` and still referenced. §16 is kept
  for history; this section describes the state as of 2026-12-12.
- Verification and files: see `docs/CHANGELOG.md` `LEAD-005`.

---

## 21. Strict palette, SVG field system and rebuilt Leadership hero (2026-12-19, `DESIGN-009`)

This section supersedes §19, §20 and earlier notes where they conflict: the
owner's 2026-12-19 correction rejects the night theme, neutral `ink-*` ramp,
neutral/gradient bands, line-only SVG heroes and the blue Shelf hero.

- **Palette:** only KIUT Green `#06AC6A`, Digital Club Blue `#13A9E3`, White
  `#FFFFFF`, and white-mixed tints of the two brand colours. `night` theme,
  custom accent picker, hardcoded `#0D8DBE`/gold/amber colours and the last
  default Tailwind colour utilities were removed. `brand-300/400/500` were
  aligned to exact white mixes of green.
- **Fields:** `.band-green` and `.band-blue` are full-width saturated brand
  fields with white typography, hairlines, badges and outlined controls; the
  partner colour carries details. `.card-on-band` restores the light token
  context on white panels inside bands. Public pages alternate white areas with
  green and blue fields; the all-white template is gone.
- **Navbar:** original floating rounded glass pill kept and recoloured only.
  Verified geometry: 390 px → x=32, w=326, h=56; 768 px → x=40, w=688, h=64;
  1440 px → x=122, w=1196, h=64; `border-radius: 9999px`; `sticky` in flow,
  `fixed` over the Leadership hero.
- **SVG:** `heroArt.tsx` rebuilt around solid clipped fields and layered
  geometry for every page hero (`HeroFieldMotif`, `HERO_FIELDS`, `MobileField`,
  `SectionLines`, `StageTrack`, `WaveLines`, bounded in-flow `IntroArt`);
  `ornaments.tsx` rewritten with solid filled fields, clip paths and `--orn-*`
  tokens; `JoinBand`, footer, auth shell and `AppShell` dashboard motif carry
  solid SVG; all public pages use solid separator strips between sections.
  Motion combines reversible scroll draw with flowing dashes, travelling points,
  rotation and float in one `useSvgMotion` controller.
- **Leadership hero:** rebuilt `LeadershipHero.tsx` + `LeadershipArt.tsx` as one
  art-directed composition over the genuine group photograph: solid blue
  architectural slab, solid green anchor, blue inner facet, white/green/blue
  contours, ringed photo window, spinning dial and travelling points; headline
  and sentence on a solid green field at the bottom. Black panel, shelf gradient
  and `#0D8DBE` removed. `Leadership.tsx` uses a blue section field with a white
  `.card-on-band` chart and green closing field.
- **Generic decoration removed:** decorative eyebrows are not rendered by
  `SectionHead`/`PageIntro`; numbered step badges, floating icon tiles, card
  grids, standalone underline decorations and repeated captions were removed
  from public pages. `LinkArrow` and button `link` variant no longer underline
  statically.
- **Defects fixed during verification:** mobile auth horizontal overflow (85 px
  from the centred BrandOrbit, now clipped inside an `overflow-hidden`
  decoration wrapper); `/preview/admin/projects` crash (`RangeError: Invalid
  time value` from formatting the non-date year string `"Published on
  homepage"`, now only ISO-like dates are formatted).
- **Verification:** typecheck and build pass; 207 route/viewport combinations
  (69 routes × 390/768/1440) checked for overflow, painted colours, console/page
  errors and reveals; motion scroll/reverse/off-screen-pause/reduced-motion
  checks on home and Leadership; screenshots reviewed at all three widths.
- **Limitation:** Flask backend was unavailable during verification, so
  API-backed pages were checked in loading/empty/error states and preview routes
  with local demo data; populated live-data states and non-Chromium browsers
  were not verified.

---

## 22. KIUT Cyber Competition website integration (2026-12-19, `CTF-001`)

- `new-website-design/src/lib/ctfCompetition.ts` defines one configurable
  KIUT Cyber Competition event and de-duplicates it against API records.
- Public Events, member Events and member dashboard Next up merge this event.
  Its Register action opens `VITE_CTF_APP_URL/register` directly; the CTF app
  handles account creation, login and participation.
- Event defaults match the approved competition: 20 February 2027, 05:00–17:00
  UTC, KIUT Campus, Gongo la Mboto. `VITE_CTF_EVENT_STARTS_AT`,
  `VITE_CTF_EVENT_ENDS_AT` and `VITE_CTF_EVENT_VENUE` override them.
- `npm run typecheck` and `npm run build` pass. Populated API states and
  screenshots were not reviewed because the local Flask backend was not running.
- See `docs/CHANGELOG.md` `CTF-001` and `docs/DECISIONS.md` D-021.
