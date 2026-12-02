# Design System Usage Guidelines

**Scope:** `new-website-design/` (React + TypeScript + Vite)
**Status:** Phase 1 deliverable of the AI-slop remediation plan
**Applies to:** every new or edited screen in the public site, member panel,
LMS and admin console.

These rules exist so the visual anti-patterns removed in `4c0d817` are not
reintroduced. They are review criteria, not a new theme. Do not restyle a page
to satisfy them if the page is not otherwise in scope.

---

## 1. Choose the presentation from the task

| The reader needs to… | Use | Where it lives |
| --- | --- | --- |
| Browse or act on independent objects (courses, events, certificates) | Card | `components/ui/card.tsx` |
| Scan, sort, compare or manage records | Table | `AdminTable`, `TableWrap`, `TH/TD` |
| Read ordered or related information | List with dividers | `divide-y divide-line` |
| Understand structure and explanation | Plain section + heading | `SectionTitle`, `PageHeader` |
| Switch between genuinely different views of one task | Tabs / segmented control | `components/ui/tabs.tsx` |
| Filter one small mutually exclusive dimension | Segmented control | `Segmented` |
| Filter two or more dimensions, or long option lists | Selects / grouped filter panel | `Select` from `components/ui/field.tsx` |
| Show a state that changes what the reader may do | Status text | `StatusText` |
| Show the number of unread items | Count badge | `Badge` on a notification control only |

Never put ordinary metadata (category, difficulty, access, course, date, plan
name) inside a rounded badge. Write it as text separated by `·`, or as a label
in a definition list.

### Appropriate / inappropriate examples

- **Good:** `Beginner · Free · 6 lessons` as one muted text line on a course row.
- **Bad:** three pills labelled Beginner, Free, 6 lessons.
- **Good:** `Pending review` as `StatusText` after an order of work that needs review.
- **Bad:** `Published`, `Draft`, `Active`, `2026` as four pills on a record row.
- **Good:** a members table with sortable columns and a pagination footer.
- **Bad:** one card per member in a three-column grid inside the admin console.

## 2. Containers

Use a card only when the group is an object the member browses or acts on, or
when a border materially separates two parallel regions (for example a chart
from its legend). Do not wrap:

- each paragraph of explanatory copy;
- each metric;
- each section of a long page;
- every admin workflow in the same bordered panel.

Prefer page hierarchy: `PageHeader` → section heading → content. Space and
typography do the grouping. A page should not become a stack of boxes.

Metrics: one summary block or a single divided strip (`StatStrip`) per page.
Do not build a grid of KPI tiles with icons above every number.

## 3. Status semantics

Keep a status indicator only when the state changes interpretation or action.

Keep: `Pending review`, `Awaiting verification`, `Failed`, `Revoked`,
`Locked`, `Premium only`, `Expired`, `Approved`, `Completed`, `Suspended`.

Remove: `Published`, `Active`, `New`, category names, years, counts of static
metadata, and any label that merely repeats the column header.

Render a status with `StatusText` (`components/ui/badge.tsx`), which prints a
coloured dot plus a sentence-case label and no pill. `StatusBadge` is a
compatibility alias and must not add a pill back.

## 4. Filters

- One small mutually exclusive dimension: segmented control.
- Two or three dimensions with many options: labelled `Select`s in one row,
  or a compact filter panel with a clear "Clear filters" action.
- Never more than roughly six chips in one group, and never a wall of chip
  rows. If a dimension has more than six values, use a select.
- Show the result count beside the filters, not repeated inside each option.

## 5. Page composition

Shared components standardise behaviour (tables, toolbars, dialogs, states);
they do not standardise page composition. Each admin workflow gets the layout
its job needs:

- **Editorial** (news, blogs): list + paragraph preview + publish state.
- **Finance and payments**: summary figures, then a transactions table with a
  reconciled/unreconciled column.
- **Media** (gallery): a visual grid with captions.
- **Members**: a directory table with filters and a detail drawer or page.
- **Competitions and elections**: bracket/round or phase information, not a
  generic card grid.

## 6. Icons

- Standard: `@iconify/react` with the Phosphor set (`@iconify-json/ph`), which
  is already installed. Use `<Icon icon="ph:..." />` from
  `components/ui/icon.tsx` for new UI.
- Do not add a second icon library, and do not mass-replace existing icons in
  an unrelated change. Replace within a page group and review the result.
- Icons are functional. An icon next to a heading, card or statistic needs a
  reason. Decorative icons take `aria-hidden`.
- Icon-only controls need an accessible name. Keep the label when the control
  is not universally understood.
- Size icons to the text they sit beside (`h-3.5 w-3.5` inline, `h-4 w-4` in
  controls) and align them with the label baseline.

## 7. Typography, spacing and surfaces

- Inter only, using the existing `@fontsource-variable/inter` setup.
- Sentence case everywhere, including section headings, table headers and
  status labels. No decorative eyebrows, no uppercase tracking labels as
  ornament. (Mono annotations in the editorial masthead and document field
  labels on certificates are content, not ornament.)
- Use existing tokens: `bg-canvas`, `bg-surface`, `border-line`, `text-ink-*`,
  `brand-*`, `warning`, `danger`. Do not introduce new hex values.
- Radii: `rounded-lg` for panels/inputs, `rounded-full` only for avatars,
  icon buttons and counts.
- Light backgrounds stay the default. No full-page dark-green surfaces.
- Spacing: 4/6/8/12/16/24/32 px via Tailwind scale; page sections use
  `space-y-6`, cards use `p-4`/`p-5`, rows use `px-4 py-3`.

## 8. Existing primitives to reuse

| Primitive | File | Use |
| --- | --- | --- |
| `PageHeader` | `components/app/primitives.tsx` | Title, description, breadcrumbs, actions |
| `SectionTitle` | `components/app/primitives.tsx` | Section heading with optional action |
| `MetricRow` | `components/app/primitives.tsx` | At most one summary row per page |
| `Card`, `CardHeader`, `CardBody` | `components/ui/card.tsx` | Independent objects |
| `TableWrap`, `THead`, `TR`, `TH`, `TD` | `components/ui/table.tsx` | Record tables |
| `AdminTable`, `AdminToolbar` | `pages/admin/_shared.tsx` | Sortable admin tables |
| `StatusText`, `StatusBadge` | `components/ui/badge.tsx` | Meaningful states |
| `Segmented`, `Tabs` | `components/ui/tabs.tsx` | Small view switches |
| `Select`, `Input`, `Switch` | `components/ui/field.tsx` | Form controls |
| `EmptyState`, `Alert`, `Progress`, `Skeleton` | `components/ui/misc.tsx` | Honest states |
| `LoadingBlock`, `ErrorBlock` | `components/app/DataState.tsx` | Async states |
| `Icon` | `components/ui/icon.tsx` | Iconify icon (Phosphor) |

Refine, do not duplicate. Do not add a second card, badge, table or dialog
primitive.

## 9. Data honesty in the UI

- Every list states which of loading, empty, error or demo it is showing.
- A page rendering `src/data/demo.ts` fixtures must say so in the page, near
  the records, not only in a global banner.
- A failed request shows an error with a retry action. It never substitutes
  sample records.
- Simulated payments, certificates and points are labelled as simulated where
  they appear.
