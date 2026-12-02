# Responsive Defect Register

**Repository:** `Smarderve/digitalclubwebdesign`
**Frontend:** `new-website-design/`
**Date:** 2026-12-02
**Audit baseline referenced:** `4c0d817`
**Code at time of revalidation:** `cd80ba9`

Each audit finding was re-read in the current source and reproduced in the
running app before any change. Nothing was changed because an older audit note
mentioned a file.

---

## 1. Confirmed defects and their corrections

| # | Component | Viewport | Reproduction | Impact | Correction |
| --- | --- | --- | --- | --- | --- |
| 1 | `components/app/AppShell.tsx` | 768 × 1024, 820 × 1180 | The rail was collapsed at every width below 1024 px (`railCollapsed = collapsed \|\| !isDesktop`) while the "Open sidebar" control rendered only when `isDesktop`. | Tablet users saw six unlabelled icons with no way to reveal the destination names. | The sidebar is now desktop-only (`lg:flex`); below 1024 px the existing labelled drawer is used, so every destination has a readable name. The quick-settings sheet follows the same breakpoint. |
| 2 | `components/site/SiteHeader.tsx` | ≤ 639 px | The account menu used `max-sm:fixed` with `max-sm:top-[calc(100%+0.75rem)]`. For a fixed element a percentage top resolves against the viewport height. | The menu opened one viewport height below the trigger — off-screen. | Fixed offset set to `4.75rem`, which sits directly under the 68 px sticky header. Left/right insets unchanged, so it stays inside the viewport. |
| 3 | `components/ui/table.tsx` | 320–430 px | A 600 px table inside `overflow-x-auto`; the scroll region was not focusable and had no accessible name. | Keyboard users could not scroll to the right-hand columns; the scroll affordance was visual only. | The scroll region is now `role="region"`, `tabIndex={0}`, `aria-label` (overridable) and shows a focus ring. Table data and columns are untouched. |
| 4 | `pages/member/Settings.tsx` | ≤ 1023 px | Section navigation scrolled horizontally with `[scrollbar-width:none]` and the WebKit scrollbar hidden. | The last sections had no visible cue that more existed, and touch/keyboard discovery depended on a gesture. | The list wraps instead of scrolling on narrow screens, so all eight sections are visible. The `lg` sidebar column is unchanged. |
| 5 | `pages/public/Gallery.tsx` | 320–390 px | `columns-2` applied at every width. | Captions and images were cramped at two columns on a 320 px screen. | `columns-1 sm:columns-2 lg:columns-3`. |
| 6 | `pages/member/DigitalId.tsx` | 320 × 700 | Card front used a fixed `aspect-[1.586]` with `overflow-hidden`. | Long names and course lines grew beyond the ratio and were clipped. | Aspect ratio applies from `sm` upward; on phones the card grows with its content (measured 239 px tall at 320 px, nothing clipped). |
| 7 | `pages/public/Topics.tsx` | 320 px | 44 px number column plus trailing icon. | Checked: titles and descriptions wrap inside the remaining column. | No change; not reproducible as a defect. |

## 2. Findings checked and left alone

- Tabs already scroll inside their own container with a visible thin scrollbar and reachable triggers.
- Dialogs and popovers were opened at 320 × 700 and 768 × 1024: the member drawer, the quick-settings sheet and the public menu all fit inside the viewport.
- Public header navigation fits at 1024 px (nav ends at 613 px of a 913 px bar).
- HomeHero, auth layout, KIUTbot composer and reduced-motion support were not modified.

## 3. Coverage

Routes opened in the browser (no page-level horizontal overflow found at the
widths tested):

- **Public (17):** `/`, `/about`, `/projects`, `/topics`, `/learn`, `/leaders`, `/members`, `/elections`, `/news`, `/events`, `/blogs`, `/gallery`, `/contact`, `/verify-id`, `/verify-certificate`, `/auth/login`, `/auth/register`, `/auth/forgot-password`.
- **Member preview (25):** dashboard, settings, digital ID, membership, rankings, points transactions, projects, project form, teams, competitions, events, quizzes, notifications, profile, edit profile, activities, rewards, session timetable, learning home, catalogue, my learning, paths, certificates, achievements, one course and one lesson.
- **Admin preview (29):** dashboard, members, payments, finance, news, blogs, gallery, events, RSVPs, sessions, elections, competitions, quizzes, learning dashboard, courses, projects, technologies, teams, messages, newsletter, settings, reports, member IDs, leaders, LMS achievements/certificates, quiz analytics.

Viewports used: 320 × 700, 360 × 800, 390 × 844, 600 × 960, 768 × 1024,
820 × 1180, 1024 × 768, 1366 × 768, 1920 × 1080, 2560 × 1440. The route sweep
across all routes was run at 390 px; other widths used representative routes
from each area.

## 4. Not verified

- **Signed-in account menu:** no backend session is available, so the
  SiteHeader dropdown fix was verified by source and CSS semantics only, not by
  opening it as a signed-in member.
- **Gallery layout with media:** the public API is offline, so the gallery
  renders its error state; the column change is source-verified.
- **Browser zoom at 125/150/200 %:** not emulated.
- **Virtual keyboard and touch input:** not exercised; no device emulator is
  available.
- **Reduced-motion:** not re-tested in this pass.
- **Lint/tests:** the project has no ESLint configuration, unit runner or
  Playwright suite, so none were run.

## 5. Commits

- `56599e6` — tablet drawer, account menu offset, focusable table regions.
- `e400b33` — settings navigation wrap, gallery single column, digital ID card growth.

Nothing was pushed or deployed.
