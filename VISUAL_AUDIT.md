# KIUT Digital Club — Visual Audit (current state)

**Reviewed:** 2026-12-02
**Repository:** `Smarderve/digitalclubwebdesign`, branch `main`
**Frontend:** `new-website-design/`
**Supersedes:** the 2026-11-28 audit, which described `src/components/site/art.tsx`,
`ArtBackdrop` and an outline-illustration system. Those modules no longer exist
in the codebase; every reference to them below has been removed rather than
kept as historical detail.

## 1. What the visual system is now

- **Typography:** Inter throughout, loaded from `@fontsource-variable/inter`.
  Sentence case, including headings, table headers and status labels. No
  decorative eyebrow or uppercase tracking labels.
- **Identity:** brand green with white/neutral (charcoal) surfaces, light page
  backgrounds, tokenised as `bg-canvas`, `bg-surface`, `border-line`,
  `text-ink-*` and `brand-*`.
- **Iconography:** a single icon system. `src/components/ui/icons.tsx` wraps
  `@iconify/react` with the Phosphor collection and exposes Lucide-compatible
  component names, so call sites read `<ArrowRight className="h-4 w-4" />`
  while every glyph comes from Iconify. No page imports `lucide-react` any
  more.
- **Homepage:** the bespoke photographic collage in
  `components/site/HomeHero.tsx`, with independent image and backing-block
  motion, is intact and untouched by the remediation work.
- **Public pages:** differentiated mastheads remain — Events carries a calendar
  strip, Projects an index, Blogs an editorial composition, Gallery a media
  grid, Leaders a people layout.
- **Authentication:** the single-column layout in `pages/auth/AuthLayout.tsx`
  is preserved. There is no split-screen form/illustration panel.

## 2. Composition findings and status

### 2.1 Cards

Boxed sections had accumulated on the Learning Hub overview, course detail,
achievements and the member dashboard.

- **Member dashboard:** one points/rank summary panel, plus two more panels
  separated by rules for courses and upcoming sessions. The eight separate
  cards it used to stack are gone.
- **Learning Hub overview:** "Your courses" and "Achievements" are now divided
  lists; "Up next", "Club leaderboard" and "Warmups and sessions" share one
  bordered panel separated by rules instead of three stacked cards.
- **Course detail:** About, Curriculum, Assessments and Practical work are
  sections separated by rules; progress, access and certificate share one side
  panel.
- **Achievements:** the three metric tiles became one divided strip and the
  achievement grid became a divided list. Earned items are marked by an unlock
  date, locked items by a progress bar — no per-item card.

Remaining cards are objects a member browses or acts on: course cards,
certificate cards, plan comparison, payment history, admin record tables.

### 2.2 Badges, pills and status

Commit `4c0d817` removed decorative pills. The current rule, documented in
`DESIGN_SYSTEM_USAGE_GUIDELINES.md`:

- `StatusText` is a dot plus a sentence-case label, no border.
- `StatusBadge` is a compatibility alias that renders `StatusText`.
- Badges remain only for counts on notification controls and alert counts.
- Category, difficulty, access, plan name, date and course metadata are plain
  text separated by `·`.

### 2.3 Filters

- Course catalogue: three chip rows replaced by three labelled selects
  (category, level, access) plus a result count.
- Achievements: an eleven-option chip row replaced by a "Group" select.
- Admin tables keep chips only for short status sets (four options or fewer).
- Public Events, Gallery and Leaders use small mutually exclusive category
  controls, which is the intended pattern for a single low-cardinality
  dimension.

### 2.4 Admin composition

Dashboard, member directory, finance, media and editorial pages keep distinct
layouts rather than a shared template. `AdminTable`, `AdminToolbar` and
`StatStrip` standardise behaviour, not page composition. The remaining admin
limitation is data, not layout: most console workflows are still fixtures (see
`ADMIN_INTEGRATION_MATRIX.md`).

### 2.5 Demo honesty

Console pages backed by `src/data/demo.ts` render a `DemoNotice` footnote next
to their records. The LMS keeps its explicit demonstration labelling
(`DemoTag`, "stored in this browser only" notes). The global header popover now
holds every demo control: member preview, admin preview, Learning Hub demo
learner, learning-data reset, demo reset and exit preview.

## 3. Motion and theming

- Motion: page entry, hero settle, image rails and float, plus a global
  reduced-motion mode (`prefers-reduced-motion` and `data-motion="reduced"`).
- Themes: light and dark semantic variables plus optional palettes; green
  remains the default identity. Light backgrounds are the default everywhere;
  no full-page dark-green surface was introduced.

## 4. Coverage limits of this review

- Findings are from source inspection plus a production build; page rendering
  was checked in a browser at desktop and mobile widths for the pages named in
  the remediation report.
- The Flask backend is not running in this environment, so connected pages were
  reviewed for their loading and error states, not against live records.
- No automated accessibility or contrast tooling exists in this repository;
  contrast was checked by reading the design tokens, not by measurement.

## 5. Current acceptance status

The static visual defects in the remediation plan (card and chip overload on the
Learning Hub, decorative status pills, uppercase ornament, inconsistent icon
library) are addressed. The project is **not** production-ready as a whole: most
admin workflows and the entire LMS still run on demonstration data, and the
backend-dependent phases of the plan remain blocked.
