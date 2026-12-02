# Loading States

The club site now draws each destination's shape while its data loads, instead of
a blank white area. The work is additive: no page layout, route, API or design
token was redesigned.

## Architecture baseline

- React 18 + Vite + TypeScript, `react-router-dom` 6, Tailwind with the existing
  `ink` / `brand` tokens, Inter.
- 26 public routes, 46 member destinations and 46 admin destinations (some
  member/admin paths share one page component).
- No route is lazy-loaded: every page is in the main bundle, so navigation
  itself never suspends and there is nothing for a route-level progress bar to
  measure. Data loading, not module loading, is the delay.
- Existing data hooks: `usePublicData` and `useMemberData` return
  `{ data, loading, error }`; each page already separates error from empty.
- Existing primitives: `Skeleton` (UI), `LoadingBlock` / `ErrorBlock` /
  `EmptyBlock` (`components/app/DataState.tsx`), `Button loading`, toast host.

## Shared components (`components/app/LoadingStates.tsx`)

| Component | Shape |
| --- | --- |
| `SkeletonText`, `SkeletonLine` | Paragraph lines, short last line |
| `PageHeadingSkeleton` | Title, description, action buttons |
| `StatStripSkeleton` | Divided metric strip |
| `PanelSkeleton` | Ruled panel (heading + separated rows) |
| `TableSkeleton` | Real header row + column-aligned rows |
| `DashboardSkeleton` | Summary panel + 1.45/0.9 panel grid |
| `EditorialSkeleton` | Lead article beside a ruled list |
| `ArticleSkeleton` | Single record at the reading measure |
| `ArticleListSkeleton` | Article cards in a column |
| `GalleryGridSkeleton` | Masonry columns with mixed aspect ratios |
| `ProfileGridSkeleton` | Person cards |
| `ProfileSkeleton` | Avatar + metadata + panels |
| `EventListSkeleton` | Dated rows + archive panel |
| `CourseSkeleton` | Sectioned body + side panel |
| `QuizSkeleton` | Question stem + four options |
| `DocumentSkeleton` | ID/certificate at the printed ratio |
| `FormSkeleton` | Fields inside the real form panel |
| `BootLoadingScreen` | Dashboard shell during session restoration |

Rules they share:

- `role="status"`, `aria-busy="true"`, an `sr-only` label; every bar is
  `aria-hidden`, so a screen reader hears one sentence, not dozens of boxes.
- `.skeleton-delayed` keeps the region invisible for 120 ms, so a request that
  answers in under ~200 ms never flashes a placeholder. Space is reserved.
- The global `prefers-reduced-motion` rule and `html[data-motion='reduced']`
  both neutralise the pulse; the skeleton becomes a still block.
- Colours are the existing `ink-100` surface on `line` borders. No green
  shimmer, no blobs, no percentage.

`LoadingBlock` now renders a ruled `PanelSkeleton` (or `TableSkeleton` with
`variant="table"`), so every page that still calls it inherits the club's list
style rather than a generic card.

## Patterns by situation

| Situation | Pattern |
| --- | --- |
| Session check on a protected route | `BootLoadingScreen` — shell, rail, header and content shape |
| Page data | Page-shaped skeleton inside the live shell; header already real |
| Independent sections | Only the section that is fetching shows bars |
| Button mutation | Existing `Button loading` spinner, disabled while in flight |
| Fast request | Skeleton hidden until 120 ms |
| Failure | `ErrorBlock` / `Alert` with retry, never an endless skeleton |
| Empty | Existing `EmptyState`, never shown while loading (fixed on News, Blogs, Leaders) |
| Chatbot reply | Existing typing indicator + streaming message |
| Uploads | No upload transport reports progress in this build, so no fake bar |

## Pages wired to page-shaped skeletons

Public: Gallery (masonry), News (editorial index + article), Blogs (article list
+ article), Leaders (profile grid).
Member: Dashboard, Membership, Digital ID, warmup attempt.
Admin: Members table + member record, Finance & Membership workspace.
Shell: protected-route session restoration (member, admin, quizmaster).

Every other member page that already used `LoadingBlock` is improved through the
shared panel skeleton without a page edit. Public pages that only show a small
inline "Loading…" caption (Events, Members, Home figures, Elections, RSVP) keep
it: their masthead, filters and surrounding sections are already visible, so the
page is not blank.

## Intentionally unchanged

- **Home hero**: static markup and CSS animation, no async dependency. Verified
  present at 1280 × 900.
- **Route transition bar**: not added. Every route is in the initial bundle, so
  a navigation progress bar would animate a wait that does not exist — a fake
  indicator. If pages are code-split later, add it together with the split.
- **Uploads**: `FileInput` only records a file name for a later request; there is
  no XHR/fetch progress event to report. An indeterminate upload bar would imply
  a transport that does not exist.
- **Admin Payments (legacy demo page)**: renders sample rows, not a request, so
  there is no loading state to show.
- **Auth**: single-column designs kept; submit buttons already carry `loading`.

## Verification (this machine)

Viewport checks used the Vite dev server at `127.0.0.1:5178` with a patched
`fetch` delay to hold the loading state open.

| Check | Result |
| --- | --- |
| `npx tsc -b --noEmit` | exit 0 |
| `npx vite build` | exit 0 (existing chunk-size warning) |
| `/preview/member` at 375 × 812 | dashboard renders, no horizontal overflow |
| `/preview/member/membership` at 375 | renders, no overflow |
| `/preview/member/digital-id` at 375 | renders, no overflow |
| `/preview/admin/members` at 375 | 8 rows, no overflow |
| `/preview/admin/finance-desk` | error state shown (no finance data in the demo), no spinner left behind |
| `/gallery` at 1280 × 900 | error state from the absent API, no overflow |
| `/news` at 1280 | content loads |
| `/blogs` with delayed fetch at 1280 | skeleton region present, `aria-busy` region, no overflow |
| `/news` with delayed fetch at 320 × 700 | skeleton region present, no overflow |
| `/` at 1280 | hero and heading intact, no overflow |
| Console | only React Router future-flag warnings and expected 500s from the absent Flask API |

Not verified in a browser: `BootLoadingScreen` (cannot reach the auth loading
window without a slow `/me` response), admin table skeletons under a real slow
API, `QuizSkeleton`, and the remaining requested viewport list (360, 390, 414,
430, 600, 768, 820, 1024, 1366, 1440, 1920, 2560, zoom 125–200 %).

## Known limitations

- The legacy demo admin pages (Payments, some dashboards) render static sample
  data; they have no loading state because they make no request.
- `FormSkeleton` and `CourseSkeleton` exist for the settings and course pages but
  are not wired, because those pages load synchronously from the local LMS store
  in this build.
- Horizontal overflow at 320 px was measured on `/auth/login` (scrollWidth 337).
  That page has no loading component and was not modified; it is recorded here
  as a pre-existing responsive defect, not a regression.
