# DESIGN SYSTEM — KIUT Digital Club

**Status:** Approved requirements for all future work.
**Recorded:** 2026-12-10
**Implementation reference:** [`PROJECT_STATE.md`](PROJECT_STATE.md) §6–§10.

This document is authoritative for **intended design behaviour**. Where the
current code does not meet it, the gap is stated rather than excused.

---

## 1. Official palette

These are the only approved interface colours:

| Colour | HEX | RGB |
|---|---|---|
| KIUT Green | `#06AC6A` | `6, 172, 106` |
| Digital Club Blue | `#13A9E3` | `19, 169, 227` |
| White | `#FFFFFF` | `255, 255, 255` |

- Genuine photographs retain their natural colours. Do not tint, grade or
  recolour club photography to match the palette.
- No other brand hue is approved. Remove legacy terracotta, gold, copper, navy,
  violet and amber values when encountered in interface code.
- **Functional neutrals.** Text, borders and surfaces currently use grey
  `ink-*`/`line` tokens. These are not a fourth brand colour; they are functional
  neutrals. Where practical they should shift toward green/blue-tinted neutrals,
  but they must never introduce a competing hue. Confirm any large neutral
  expansion with the owner.

### Current gap (verified)
- `tailwind.config.ts` still defines `gold: '#DC8A16'`.
- Hardcoded unapproved values remain in `Teams.tsx`, `Finance.tsx`,
  `CertificateDetail.tsx` and `AppearancePanel.tsx`.
- Non-brand theme ramps (`sand`, `ocean`, `forest`, `ocean-dark`, `slate`) remain
  reachable.

---

## 2. Colour usage

### Green (`#06AC6A`)
Primary brand colour: primary actions, links, focus rings, active states,
primary linework, chapter marks, and large-format SVG structures.

### Blue (`#13A9E3`)
Equal-status brand colour, not a token curiosity. It must appear in:
- page and section backgrounds (not only linework),
- typography or heading emphasis,
- SVG compositions,
- secondary data marks and diagrams.

Blue and green should read as a deliberate pair. Do not reduce blue to a single
accent stroke per page.

### White (`#FFFFFF`)
Contrast, breathing room, photography mattes, and type on saturated fields.
White must **not** be the automatic background of every section, and the site
must not read as "white with green buttons".

### Required balance
Every public page should show all three colours with intent. A reasonable target
is a composition where green and blue each own at least one meaningful surface or
typographic moment, and white provides contrast — not 90% white with accent
buttons.

### Current gap (verified)
- Public backgrounds measured as `bg-surface` ×39, `bg-canvas/60` ×19,
  `bg-canvas` ×4.
- Blue has no surface presence; it appears only in the leadership org chart and
  ornaments.

---

## 3. Typography

- **Family:** Inter Variable only (`@fontsource-variable/inter`). System fallback
  is acceptable; do not add a second display family without a decision record.
- **Case:** sentence case for headings, labels and table headers. No decorative
  uppercase eyebrows.
- **Scale:** `display-xl`, `display-2xl`, `display-lg`, `display-md`, `h1–h4`,
  `lead`, `body`, `small`, `micro`.
- **Headings:** tight negative tracking, strong weight (600–650), editorial
  hierarchy.
- **Body:** readable measure, roughly 60–72 characters, generous but not wasteful
  line height.
- **Numbers/metadata:** monospace permitted for dates, IDs and compact data
  labels, not for body copy.

---

## 4. Background composition

- Sections should form a deliberate sequence of fields: white, green-tinted,
  blue-tinted, photographic, and deep neutral.
- Vary section rhythm. Do not repeat the same light surface for every block.
- Use large colour fields and photographic bands to carry composition instead of
  decorating white space.
- Section boundaries may be curved (`Seam`), ruled, or photographic, but must not
  become repetitive dividers.
- Gradients are not a substitute for composition. If used, they must be subtle,
  purposeful and within the three-colour system.
- Dark or saturated surfaces are allowed and encouraged where the content
  benefits; they are not forbidden.

### Current gap
- The site is predominantly white/neutral with green accents. This is the largest
  gap against the approved direction.

---

## 5. Floating navbar

- The public navbar must remain an **independently positioned floating
  element** — a pill, not a full-width rectangular block.
- It should feel detached from the page edge, with its own surface, radius and
  shadow.
- The current implementation is a sticky glass pill inside `container-editorial`
  (`rounded-full`, `glass-nav`). It is visually floating but occupies layout
  space.
- The owner's exact "original" reference must be confirmed before changing
  geometry. Do not invent a new navbar.
- Public and authenticated areas use different shells: `SiteHeader` for public,
  `AppShell` rail for dashboards. Do not force one into the other.
- Mobile: a full-height sheet triggered from the pill is acceptable; the desktop
  pill must remain floating.

---

## 6. Layout principles

- Editorial, asymmetrical where the content supports it.
- Strong first viewport: one clear hierarchy, one dominant visual.
- Prefer large type, photography and negative space over cards and badges.
- Alternate composition types across sections; do not repeat a heading + three
  cards pattern.
- Keep public pages out of dashboard styling: no stat-card grids, filter bars or
  admin chrome on the public site.
- Use the container and spacing scale consistently. Avoid arbitrary pixel values
  when a token exists.

---

## 7. Responsive behaviour

- Required review widths: ~390 px (mobile), ~768 px (tablet), ~1440 px (desktop).
- Type must scale with the existing clamp-based display scale.
- Photography must crop intentionally, not merely shrink.
- Navigation collapses to the mobile sheet; no horizontal overflow.
- SVG compositions must remain legible and proportionate; hide non-essential
  ornaments on narrow screens rather than shrinking them to noise.
- Touch targets at least 44×44 px where practical.
- Test reduced motion and keyboard navigation at each width.

---

## 8. SVG visual direction

- SVG is a first-class part of the layout, not a decorative afterthought.
- Use one coherent geometric language: precise lines, arcs, nodes, brackets,
  contours and data-like marks.
- Compositions should relate to the content: calendars, paths, networks,
  structures, flows.
- Vary size, weight, orientation and speed per page so the site does not look
  templated.
- Green and blue both participate; blue is not limited to a single stroke.
- SVG must be `aria-hidden` unless it carries meaning; meaningful diagrams need
  a text alternative.
- Do not use blobs, generic abstract squiggles, floating icons, or kindergarten
  illustration.

---

## 9. Scroll-driven animation requirements

- Elements reveal as they enter the viewport.
- SVG paths draw progressively with scroll progress.
- Lines extend and retract with scroll direction — animations should reverse
  naturally when scrolling back.
- SVG objects may travel along paths.
- Images may reveal through masks or clipping paths.
- Selected elements respond to scroll position; section transitions respond to
  scrolling.
- Scroll work must be passive-listener + `requestAnimationFrame` based; no layout
  thrash.
- Do not hide content unless the motion hook has run. Without JavaScript, the
  page must remain fully visible.

### Current gap
- Two models coexist: one-shot entrance drawing and reversible scroll drawing.
  Consolidate before extending further.

---

## 10. Continuous animation requirements

- Selected SVG elements animate indefinitely.
- Flowing dash patterns along paths.
- Travelling points along paths.
- Slow rotation of circular structures.
- Subtle geometric movement and gentle object motion.
- Smooth transformations; morphing only where it serves the content.
- Loops must pause when off-screen and must not run under reduced motion.

### Current gap
- Continuous motion exists (`data-flow`, `motion-spin`, `hero-drift`) but is
  sparse outside headers and the Leadership page.

---

## 11. Combined behaviour

Some compositions should combine scroll-driven drawing with continuous motion:
a path draws with scroll while a dash keeps travelling along it; a structure
rotates slowly while its connecting line responds to the reader's position.
This combined behaviour is the target language, not an exception.

---

## 12. Accessibility and reduced motion

- Respect `prefers-reduced-motion: reduce` and the app's `data-motion="reduced"`
  preference.
- Under reduced motion: paths are complete, loops stop, transitions switch
  instantly, and no content is hidden.
- Decorative SVG is `aria-hidden`; functional diagrams get accessible names.
- Colour is never the only carrier of meaning.
- Maintain contrast for text on green/blue fields; white on saturated brand
  colours must be checked, not assumed.
- Keep visible focus rings, keyboard operation and semantic landmarks.

---

## 13. Patterns to avoid

- Decorative eyebrow labels and uppercase kickers.
- Excessive underlines and link decoration.
- Random floating icons or badges with no meaning.
- Number badges used as decoration.
- Generic blobs, abstract "tech" illustrations, kindergarten artwork.
- Excessive card grids and nested cards.
- Repetitive captions or subtitles under every image.
- Dashboard-style public pages (KPI strips, filter chrome, admin tables).
- Excess whitespace that makes a page look unfinished.
- Gratuitous gradients, glassmorphism everywhere, or glow effects.
- Repeating the same section layout page after page.
- More than three brand hues; any legacy palette colour.
- AI-generated people presented as real club members.

---

## 14. Requirement compliance snapshot

| Requirement | State |
|---|---|
| Exactly three interface colours | Not met (residual values and themes) |
| Green and blue both meaningful | Partial (green yes, blue linework only) |
| White not the default surface | Not met |
| Natural photography | Met |
| Floating navbar | Partial (pill, but sticky-in-flow; reference unconfirmed) |
| Scroll reveals site-wide | Mostly met |
| Reversible scroll drawing | Partial (competes with one-shot model) |
| Continuous SVG motion | Partial (sparse coverage) |
| SVG across all pages/sections | Partial (mastheads + Leadership + few) |
| Reduced motion respected | Met in current hooks/CSS |
| No AI people as members | Met while placeholders are labelled; replacement pending |
| Leadership roster accuracy | Met (13 verified) |
| Leadership hero SVG quality | Below target (previously rejected; current version still thin) |
