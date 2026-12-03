# Event archive, photo galleries and browser navigation

This slice extends the existing KIUT Digital Club app. It does not replace the
event system, the media architecture or the React Router setup.

## Canonical member profile links

| Surface | Route |
| --- | --- |
| Public website | `/members/:slug` |
| Signed-in member dashboard | `/member/members/:slug` |

- `slug` is the server-derived public slug (`name-<member_id>`), not a display
  name. `Member.public_slug` is returned by the public member endpoints, member
  rankings, competition leaderboards and team member lists.
- Frontend component: `new-website-design/src/components/app/MemberLink.tsx`.
  It supports avatar-only (`variant="avatar"`), name-only (`"name"`) and
  combined (`"both"`) layouts, keeps page-specific classes through `className`,
  and renders plain text when the server exposes no slug (for example a private
  preview record or a member whose profile is not public), so a name never
  becomes a broken link.
- Follow, unfollow, edit, remove and menu actions stay separate controls; the
  link only wraps the identity itself.
- Privacy is enforced by the member API: a private profile returns the existing
  restricted response, and profile URLs never carry internal identifiers as a
  way to bypass visibility.

## Event lifecycle

`Event` now carries `ends_at`, `status`, `cancelled_reason` and `organizer_id`.

- `lifecycle_status()` derives `upcoming`, `ongoing` and `completed` from the
  application clock and `event_date`/`ends_at` (default duration: 2 hours).
- An explicit `status = 'cancelled'` always wins; a cancelled event never
  becomes completed, and it stays at its original date in the archive.
- Public endpoints expose `status`, `cancelled_reason`, `organizer` and
  `gallery` on every event payload.
- `GET /api/v1/public/events?scope=upcoming|past|cancelled` keeps upcoming
  events ordered by nearest start, past events (including cancelled) ordered by
  most recent date, and cancelled events available on their own filter.
- Every event, past or cancelled, keeps `GET /api/v1/public/events/<id>`.
- Frontend detail page: `/events/:id` (`pages/public/EventDetail.tsx`). It shows
  only sections that have data: cover image, full description, date, time range,
  venue, category, organizer link, registration state, lifecycle badge,
  cancellation reason, published gallery, and the "Event photos are being
  prepared." notice when no gallery is published.
- The Events page (`/events`) now links every title to its detail page, keeps
  `id="archive"` for the past section and labels cancelled archive cards
  "Cancelled" instead of "Ended".

## Gallery workflow

Lifecycle and gallery state are deliberately separate. `EventGallery` is one row
per event (unique FK) and `EventPhoto` holds each image.

Gallery statuses: `not_due`, `awaiting_submission`, `awaiting_review`,
`changes_requested`, `published`, `no_photos`.

- A completed event exposes a task as soon as it is loaded; task creation is
  idempotent (`get_or_create_gallery`), so repeated loads never duplicate rows.
- Admin workspace list: `GET /api/v1/admin/events/gallery-tasks`; the admin
  Events page shows outstanding tasks with a direct "Manage photos" link.
- Repository functions live in `app/services/event_galleries.py`; routes in
  `app/api/event_galleries.py`.
- Submission requires at least one photo, and every photo must have a caption
  and alt text before `POST …/gallery/submit`.
- Only `published` galleries release files through the public route. Draft,
  awaiting-review, changes-requested and rejected photographs are served only
  by the permission-gated admin file route.
- "No photos available" requires a reason of real content, records the
  administrator and timestamp, and is written to the audit log. Nothing is
  silently closed.
- Overdue is derived: a gallery still awaiting submission/review more than seven
  days after the event ended is flagged `overdue` in the task payload; no timer
  writes state.

### Endpoints

| Method | Path | Permission |
| --- | --- | --- |
| GET | `/api/v1/admin/events/gallery-tasks` | `content.events.manage` or `content.gallery.manage` |
| GET | `/api/v1/admin/events/<id>/gallery` | either permission |
| POST | `/api/v1/admin/events/<id>/gallery/photos` | `content.events.manage` |
| PATCH | `/api/v1/admin/events/<id>/gallery/photos/<photo_id>` | `content.events.manage` |
| DELETE | `/api/v1/admin/events/<id>/gallery/photos/<photo_id>` | `content.events.manage` |
| POST | `/api/v1/admin/events/<id>/gallery/order` | `content.events.manage` |
| POST | `/api/v1/admin/events/<id>/gallery/submit` | `content.events.manage` |
| POST | `/api/v1/admin/events/<id>/gallery/review` | `content.gallery.manage` |
| POST | `/api/v1/admin/events/<id>/gallery/no-photos` | `content.gallery.manage` |
| GET | `/api/v1/admin/events/<id>/gallery/photos/<photo_id>/file` | either permission |
| GET | `/api/v1/public/events/<id>/gallery/photos/<photo_id>` | public, published galleries only |

Upload validation (`save_upload`): extension allow-list (jpg/jpeg/png/webp),
Pillow decode + `verify()` + real format check, 8 MB maximum, at least 200×200
pixels, generated storage names under `EVENT_GALLERY_FOLDER`
(`instance/event_galleries`), event-scoped directories, and a 24-photo cap per
event. Original filenames are kept only as display metadata; no request path is
used as a filesystem path.

Frontend administration lives at `/admin/events/:eventId/gallery`
(`pages/admin/EventGallery.tsx`, client `lib/eventGalleryApi.ts`): multi-file
upload with previews, caption/alt editing saved per photo, reordering, removal,
submission, reviewer approval or change request, and the audited no-photos
action.

## Back and forward navigation

`new-website-design/src/components/app/AppShell.tsx` no longer maintains a
private history stack. `useBrowserHistory` reads React Router’s own position
from `window.history.state.idx`:

- Back: `navigate(-1)` while the current index is above zero; the shell’s home
  route is used only when the tab genuinely has no earlier entry.
- Forward: `navigate(1)` while the current index is below the furthest index
  seen in this tab.
- `PUSH`/`REPLACE` navigation types reset the furthest index, so a new
  navigation truncates forward availability exactly like the browser does.
- Both arrows are real buttons with accessible labels, disabled states and the
  existing icons; they stay in sync with browser buttons because they move the
  same history stack.

`ScrollRestoration` in `App.tsx` records scroll positions per `location.key`,
restores only on `POP` navigation (back/forward), retries briefly so late
content can lay out, and sets `history.scrollRestoration = 'manual'` to avoid
the browser fighting it. Query strings and route state are part of the location,
so filters/search survive back/forward navigation.

## Verification performed

- `python -m unittest tests.test_event_galleries tests.test_reconciliation`:
  25 tests pass (12 gallery/lifecycle tests plus reconciliation).
- Alembic offline render `g20261202120000:h20261202190000`: produces the new
  `ends_at`, `status`, `cancelled_reason`, `organizer_id`, `event_gallery` and
  `event_photo` DDL.
- `npx tsc -b --noEmit`: passes.
- Browser: Events archive → completed event detail → organizer profile, then
  Back/Back/Forward/Forward returned to event detail, Events, event detail and
  the organizer profile; navbar Back/Forward in the member dashboard returned
  Home → Competitions → Rankings in both directions and became disabled at the
  ends of the stack.

## Limitations

- The React admin Events list and event creation dialog are still the existing
  demonstration screen. The gallery workspace reads and writes the real API,
  but its entry point is the real task list; event creation/edit in the Flask
  admin templates does not yet expose an organizer selector, so organizer data
  is only shown when it exists.
- There is no admin notification inbox or email dispatch in this project, so the
  outstanding-task notification is the task list/audit record, not a message.
- Alembic cannot replay the whole chain from an empty SQLite database because of
  an older revision (`b033ca5044ab`) that expects an existing schema; the new
  revision was validated from its parent and by offline render.
- The member dashboard arrows were verified in the preview shell; a real signed
  in session could not be created because the login form is behind a Cloudflare
  challenge in this environment.
