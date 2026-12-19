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
- **Strict three-colour interface.** There is no separate neutral foreground
  ramp and no fourth brand colour. Every designed colour is one of the three
  approved colours or a white-mixed tint of KIUT Green or Digital Club Blue.
  Earlier neutral `ink-*` greys, near-black panels, terracotta, gold, copper,
  navy, violet and amber values are rejected.

### Verified state (2026-12-19, `DESIGN-009`)
- A computed-style audit of 69 routes at 390, 768 and 1440 px found no painted
  colour outside the three approved colours and their white tints; the `ink-*`
  and `brand-*` tokens resolve to approved green/blue values.
- Themes: `clean` (white), `fresh` (Green Field, pale green-mixed ground),
  `ocean` (Digital Blue, pale blue-mixed ground). The `night` dark theme and
  custom accent picker are removed; old saved values map onto these three.
- No legacy brand green, dark blue (`#0D8DBE`), gradient shelf or legacy palette
  remains in active styling.

---

## 2. Colour usage

### Green (`#06AC6A`)
Primary brand colour: primary actions, links, focus rings, active states,
primary linework, chapter marks, and large-format SVG structures.

### Blue (`#13A9E3`)
Equal-status brand colour, not a token curiosity. It must appear in:
- page and section backgrounds (not only linework),
- SVG compositions,
- secondary data marks and diagrams,
- links, focus rings and selected states.

Blue is an interface colour. It is not used for body copy or ordinary headings.

Blue and green should read as a deliberate pair. Do not reduce blue to a single
accent stroke per page.

### White (`#FFFFFF`)
Contrast, breathing room, photography mattes, and type on saturated fields.
White must **not** be the automatic background of every section, and the site
must not read as "white with green buttons".

### Required balance
Every public page should show all three colours with intent. A reasonable target
is a composition where green and blue each own at least one meaningful surface or
SVG moment, and white provides contrast — not 90% white with accent buttons.

### Bands and white panels
`.band-green` and `.band-blue` paint a full-width section in the exact,
saturated brand colour and flip the text, hairlines, badges and controls inside
it to white (with the partner colour as the detail tone). A white panel inside a
band uses `.card-on-band`, which restores the normal light-surface token
context: green headings/rules, blue body copy and links. Never leave white text
on a white surface.

---

## 3. Typography

### Typography colours

All typography uses the same three approved colours.

| Context | Colour | Use |
|---|---|---|
| On white or pale tinted grounds | KIUT Green `#06AC6A` | Headings, titles, emphasis and links |
| On white or pale tinted grounds | Digital Club Blue `#13A9E3` | Body copy, descriptions, metadata, table values and links |
| On a green band | White with blue details | Headings, body, badges and rules |
| On a blue band | White with green details | Headings, body, badges and rules |
| Inside `.card-on-band` | Green headings, blue body | Restores the light-surface pairing on a white plate |

Rules:
- The three colours are the entire interface palette; green and blue both carry
  real typographic weight rather than acting as occasional accents.
- On a saturated band all ordinary text is white; brand colour appears only as
  the partner detail tone or inside a white `card-on-band` panel.
- Never place white text on a white or near-white surface.
- Contrast is accepted as defined by the owner's strict palette; do not
  introduce a grey or black text colour to raise it.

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

- Sections form a deliberate sequence of fields: white, full-width KIUT Green
  (`.band-green`), full-width Digital Club Blue (`.band-blue`), pale
  white-mixed tints of either brand colour, and genuine photography.
- Public pages must not be an all-white template with green accents. Green and
  blue each own at least one meaningful full-width field or SVG moment on every
  major page, with white providing contrast and breathing room.
- Prefer deliberate solid-colour compositions and clipped architectural shapes
  over gradients. No unapproved gradient shelf, no black/near-black panel, no
  cream, beige or gold.
- Vary section rhythm and layout; do not repeat the same card grid or decorative
  divider on every block.
- Section transitions are designed with solid colour strips, clipped SVG
  contours and connecting paths, not generic blobs or repeated wave dividers.

### Verified state (2026-12-19, `DESIGN-009`)
- Public pages use full-width green and blue bands for major sections (hero
  fields, calendars, recognition, media, elections, calls to action, footer).
- Layout and structure are preserved; colour fields and SVG compositions were
  changed around the existing content.

---

## 5. Floating navbar

- The public navbar must remain an **independently positioned floating
  element** — a pill, not a full-width rectangular block.
- It should feel detached from the page edge, with its own surface, radius and
  shadow.
- The current implementation is a glass pill inside `container-editorial`
  (`rounded-full`, `glass-nav`). It has no full-width header background.
- On `/leadership` the bar is `fixed` and the hero photograph starts at the top
  of the page, so the pill floats over the photo. The `nav-over-hero` modifier
  raises the glass opacity there so the green and blue wordmark stays readable.
- Every other public page keeps the `sticky` bar in flow, so its masthead is not
  hidden under the pill.
- Keep the pill geometry, the spacing and the transition rules. Do not invent a
  new navbar.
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

### Leadership directory

- Two areas. On wide screens the profile is a permanent column on the left and
  the portrait grid is on the right. On phones the profile sits above the grid.
- The profile is always present. It opens with the first leader in roster order
  (the Chairperson) and changes only when another portrait is chosen. It has no
  close mode, no close button and it cannot be collapsed or hidden.
- The profile is an open section, not a card: no panel background, border or
  padding box. The portrait holds the left edge and the name, role, facts and
  factual line sit beside it, to the right, at every width. The portrait never
  sits above the details.
- The right grid is one continuous, rank-ordered portrait grid: executive
  positions first, read left to right, then each team. No category headings, no
  separate department sections and no independent category blocks.
- Every portrait shows its full name and official title underneath, at all
  times. A green rule marks the portrait shown in the profile.
- The profile shows verified facts only: portrait, name, position, department,
  session and record fields when the club supplied them, plus a factual line
  from the roster. No biography is written.
- The profile is a labelled region and the chosen portrait keeps `aria-pressed`.
  The profile is sticky beside the grid on wide screens.
- Rectangular portraits, no card rounding, borders or shadows.

### Leadership hero composition

- The genuine group photograph remains authentic and in natural colour.
- One coherent art-directed SVG composition sits over the full-viewport hero:
  a solid Digital Club Blue architectural slab with white clipped grid lines in
  the upper right, a solid KIUT Green anchor with a blue inner facet in the lower
  left, white/green/blue flowing contours that draw with scroll and carry
  travelling dashes, layered rings and a slowly spinning dial, plus travelling
  points. The photograph shows through a ringed window in the slab.
- The headline and supporting sentence sit on a solid KIUT Green field at the
  bottom of the hero, with white type and a blue ridge/detail line. The old
  black panel, shelf gradient and `#0D8DBE` are removed.
- Phones receive the same art-directed idea in a dedicated composition: the
  group photograph with clipped solid blue/green contours, rings and a white
  contour, keeping the headline on the green field below the image.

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
- On a saturated green or blue field, linework takes the white tone; brand-green
  strokes on a green field need more weight, or blue beside them.
- Ornaments are shared components in `src/components/site/ornaments.tsx`, each
  with a drawing path (`data-draw`), a travelling dash (`data-flow`) and its own
  speed. Pages combine different ornaments; no page repeats another page's set.
- Hero art and section art are substantial layered compositions, not tiny faint
  decoration. Use solid brand-colour fills, clip paths, flowing curves, layered
  geometric objects, line networks, architectural shapes and paths that connect
  content. Green, blue and white all participate with deliberate area and
  contrast; avoid gradients and random squiggles.
- `components/site/heroArt.tsx` holds one composition per public hero
  (`HomeHeroArt`, `AboutHeroArt`, `LeadershipHeroArt`, `ProjectsHeroArt`,
  `TopicsHeroArt`, `LearnHeroArt`, `MembersHeroArt`, `EventsHeroArt`,
  `NewsHeroArt`, `GalleryHeroArt`, `ContactHeroArt`, `ElectionsHeroArt`,
  `DirectoryHeroArt`, and a bounded in-flow `IntroArt` strip for record pages).
  `SectionLines`, `StageTrack` and `WaveLines` provide clipped solid-colour
  section separator strips. `components/site/ornaments.tsx` holds the shared
  solid-field ornament library used by footers, auth, calls to action and
  dashboards.
- Every composition uses `useSvgMotion` and the shared `data-draw` / `data-flow`
  / `motion-spin` / `art-float` model. Combine reversible scroll-driven drawing
  and transforms with continuous loops (flowing dashes, travelling points, slow
  rotation), vary speeds, pause work off screen with `data-paused`, and respect
  reduced motion. Scroll-driven paths must never hide content.
- Place art inside its section or hero box and size it to that box. No
  horizontal page overflow at 390, 768 or 1440 px.
- On a saturated green or blue field, linework uses white and the partner brand
  tone so contours stay visible over the matching slab. On the photograph hero,
  white and partner-colour contours keep the linework legible.
- Phones and tablets below `lg` (1024px) do not receive the desktop drawing.
  `MobileHeroArt` gives them their own composition: a solid clipped corner field
  with a small object in the empty strip above the copy, plus a thin rail in the
  left margin. Both keep their proportions (`preserveAspectRatio` is not
  `none`). No mobile element enters the text column, and the desktop art is
  hidden with `hidden lg:block` on its wrapper.
- Below `sm`, `SectionLines` shows one compact separator composition instead of
  the wide desktop group, so lower sections do not carry squeezed curves.
- Do not use blobs, generic abstract squiggles, floating icons, number badges,
  kindergarten illustration or decorative eyebrow labels. An organic silhouette
  must belong to the content of its section.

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

### Reveal presets (implemented)

`useScrollReveal` (`src/lib/scrollReveal.ts`) runs once for the public site and
once for the dashboards. Elements opt in with attributes; no page writes its own
observer.

| Attribute | Effect | Use for |
|---|---|---|
| `data-reveal` | Fade and 18 px rise | Headings, text blocks, cards |
| `data-reveal type="fade"` | Fade only | Dense lists, metric tiles |
| `type="left"` / `type="right"` | 28 px slide | Paired columns |
| `type="image"` | Slight scale and rise, 900 ms | Photographs and figures |
| `type="scale"` | Small scale up | Single focal object |
| `data-reveal-group` | 70 ms stagger, capped at eight | Grids, listings, directories |
| `.reveal-draw` | Paths draw once at 2 s | SVG linework |
| `.motion [data-draw]` | Draw follows scroll progress | Ornaments |

Rules: reveal each element once, never on re-entry. Nothing is hidden unless the
hook runs, so a script failure leaves the page readable. Reduced motion and the
in-app reduce-motion switch disable all hiding. Do not use `type="clip"` inside
another reveal: a fully clipped element reports no intersection and never opens.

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
| Floating navbar | Met (fixed overlay over the Leadership hero; sticky pill elsewhere) |
| Scroll reveals site-wide | Mostly met |
| Reversible scroll drawing | Partial (competes with one-shot model) |
| Continuous SVG motion | Partial (sparse coverage) |
| SVG across all pages/sections | Partial (mastheads + Leadership sections + few) |
| Reduced motion respected | Met in current hooks/CSS |
| No AI people as members | Met while placeholders are labelled; replacement pending |
| Leadership roster accuracy | Met (16 verified) |
| Leadership hero SVG quality | Met: full-viewport photo with a blue panel edge |

## 15. Brand accents and the light/dark system

Brand colour is an identity and interface colour, not a section background. A
section keeps a neutral surface or a photograph. KIUT Green and Digital Club
Blue appear in buttons, links, focus rings, active navigation, borders, icons,
SVG linework and small highlights, and in the layered SVG fields of the
Leadership sections. `.band-green` and `.band-blue` are neutral sections with a
hairline; they do not paint a full colour field or flip text to white.

Typography keeps its own neutral ramp in every theme. Brand text is only for
links, selected states and short emphasis.

### Themes

| Theme | Mode | Page |
|---|---|---|
| `clean` | light | white |
| `fresh` | light | white with a green-tinted canvas |
| `ocean` | light | white with a blue-tinted canvas |
| `night` | dark | deep neutral surfaces, light text |

The public day/night toggle writes `night` for dark and `fresh` for light through
the existing preference store, so the choice persists across routes and reloads.
Old theme ids (`midnight`, `forest`, `slate`, `ocean-dark`, `sand`) map to `fresh`
or `night`. Dashboards read the same store, so their theme behaviour is unchanged.
