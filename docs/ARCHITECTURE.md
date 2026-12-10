# ARCHITECTURE — KIUT Digital Club

**Last verified:** 2026-12-10
**Baseline commit:** `eba6487`
**Companion documents:** [`PROJECT_STATE.md`](PROJECT_STATE.md),
[`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md)

This describes the implementation that exists, not an aspirational design.

---

## 1. Repository layout

```
Digital Club/                        Parent Git repository
├── new-website-design/              React 18 + Vite 5 SPA
│   ├── src/
│   │   ├── App.tsx                  Route table and layouts
│   │   ├── main.tsx                 Entry point
│   │   ├── index.css                Tokens, themes, motion, surfaces
│   │   ├── components/
│   │   │   ├── site/                Public-site components
│   │   │   ├── app/                 Dashboard shell and shared dashboard UI
│   │   │   ├── ui/                  Design-system primitives (Radix-based)
│   │   │   └── auth/                Auth form components
│   │   ├── context/                 Auth, toast, app-error contexts
│   │   ├── data/                    site.ts, demo.ts, leadership.ts
│   │   ├── features/                settings, lms, kiutbot
│   │   ├── lib/                     API clients, hooks, utilities
│   │   ├── pages/                   public, auth, member, admin, lms
│   │   └── icons/                   Phosphor theme icons
│   ├── public/                      Images, brand assets
│   ├── tailwind.config.ts
│   ├── vite.config.ts
│   └── package.json
├── current-website/DIgital-Club/    Flask backend + legacy Jinja site
│   ├── app/
│   │   ├── __init__.py              Application factory and blueprint setup
│   │   ├── api/                     /api/v1 modules
│   │   ├── routes/                  Legacy page routes
│   │   ├── templates/               Jinja templates
│   │   ├── static/                  Legacy CSS/JS/uploads
│   │   └── models.py                SQLAlchemy models
│   ├── migrations/                  Alembic
│   └── pyproject.toml / uv.lock
├── local-dev/                       Runbook, start scripts, test suites
└── docs/                            Shared project memory
```

There are no submodules and no nested Git repositories.

---

## 2. Frontend architecture

### Stack
- React `18.3`, React DOM `18.3`
- React Router DOM `6.28`
- Vite `5.4` with `@vitejs/plugin-react`
- TypeScript `5.7`, `strict: true`
- Tailwind CSS `3.4`, PostCSS, Autoprefixer
- Radix UI primitives (accordion, dialog, dropdown-menu, switch, tabs, tooltip)
- `react-hook-form`
- `@iconify/react` with the Phosphor collection
- `@fontsource-variable/inter`
- `socket.io-client` (KIUTBOT)

There is no animation library. Motion is CSS plus custom hooks.

### Composition
`main.tsx` mounts `App`. `App.tsx` composes providers and routes:

```
BrowserRouter
└── AuthProvider
    └── AppErrorProvider
        └── ToastProvider
            └── TooltipProvider
                └── KiutbotProvider
                    ├── ScrollRestoration
                    ├── Routes
                    └── AssistWidget (KiutbotWidget)
```

### Layouts
- `PublicLayout`
  - `usePublicTheme()` applies the public day/night palette.
  - `useScrollReveal()` runs the shared reveal observer.
  - Renders `SiteHeader`, `<main id="main">`, `SiteFooter`.
  - `<div key={pathname} className="page-enter">` animates route changes.
- `AuthLayout`
  - Centred, max-width 440 px column; one surface; slim header/footer.
  - `BrandOrbit` decorative SVG.
- `MemberLayout` / `AdminLayout`
  - Both render `AppShell` with a different nav model, area label and tone.
  - `RequireRole` wraps them; unauthenticated visitors are redirected to login,
    except demo roles which stay inside `/preview/*`.
- `PreviewShell`
  - Public dashboards, no session, local preview data.

### Routing
All routes are declared once in `App.tsx`:

| Group | Routes |
|---|---|
| Public | 24 paths, including detail routes |
| Auth | 4 paths |
| Member | ~46 paths under `/member` |
| Admin | ~47 paths under `/admin` |
| Preview | the member and admin tables remounted under `/preview/member` and `/preview/admin` |
| Fallback | `*` → `NotFound` |

Member and admin route tables are arrays (`memberRoutes`, `adminRoutes`) rendered
by `renderAppRoute`, so the real and preview dashboards cannot drift.

### Shared components

**Public site (`components/site/`)**
- `SiteHeader` — floating glass pill, grouped dropdowns, theme toggle, account
  menu, mobile sheet.
- `SiteFooter` — link columns, contact details, newsletter form.
- `primitives.tsx` — `PageIntro`, `SectionHead`, `JoinBand`, `LinkArrow`.
- `hero.tsx` — `EditorialFigure`, `media`, `clubMedia` helpers.
- `cards.tsx`, `mastheads.tsx`, `HomeHero.tsx`.
- `LeadershipHero.tsx`, `LeadershipProfile.tsx`, `LeadershipStructure.tsx`.
- `ornaments.tsx` — decorative SVG system.
- `ThemeToggle.tsx`.

**Dashboard (`components/app/`)**
- `AppShell` — rail, topbar, search, notifications, account menu, mobile drawer.
- `PreviewShell` — public demo shell.
- `primitives.tsx` — dashboard page headers and layout blocks.
- `GlobalSearch`, `AppearancePanel`, `LoadingStates`.

**UI (`components/ui/`)**
- `button`, `field` (input, select, switch, textarea), `badge`, `dialog`,
  `dropdown`, `tabs`, `tooltip`, `accordion`, `misc` (Avatar, EmptyState,
  Alert), `icons` (Iconify wrapper with Lucide-compatible names).

### Styling model
- CSS custom properties in `src/index.css` define every theme ramp.
- `tailwind.config.ts` maps those properties to Tailwind names:
  `brand.*` (green), `blue.*` (blue set), `ink.*`, `canvas`, `surface`,
  `surface-2`, `surface-3`, `line`, semantic status colours.
- Typography scale: `display-xl/2xl/lg/md`, `h1–h4`, `lead`, `body`, `small`,
  `micro`.
- Eight themes: `clean`, `fresh`, `sand`, `ocean`, `midnight`, `forest`,
  `ocean-dark`, `slate`.
- `glass-nav`, `glass-pop`, `glass-search` define the floating surfaces.

### Motion model
- `useScrollReveal` — `[data-reveal]` / `[data-reveal-group]`; one-shot reveal
  with stagger; content visible if JS or IntersectionObserver is unavailable.
- `useSvgMotion` — sets `--p` from scroll position; toggles `data-paused`
  off-screen; leaves paths complete under reduced motion.
- CSS:
  - `.motion [data-draw]` — reversible scroll drawing via `--p`.
  - `.motion [data-flow]` — infinite travelling dash.
  - `.motion-spin` — slow rotation.
  - `.reveal-draw` / `.lead-scroll-draw` / `.lead-draw` — one-shot entrance
    drawing (legacy, coexists with the above). The one-shot selectors exclude
    `[data-flow]` paths, so a composition can draw once and keep a travelling
    dash on top of it.
  - `.page-enter`, `.media-reveal`, `.hero-drift`.
- Reduced motion is handled both by `html[data-motion='reduced']` and by
  `prefers-reduced-motion` media queries.

---

## 3. Backend architecture

### Stack and startup
- Flask application factory in `app/__init__.py`.
- SQLAlchemy models in `app/models.py`; Alembic migrations.
- The local runbook uses the factory directly, not `main.py` (which creates a
  hardcoded super-admin at import time).

### Blueprints
```
main_bp          legacy pages
auth_bp          /auth
admin_bp         /admin
member_bp        /member
verification_bp  verification pages
api_bp           /api/v1
```

### API modules (`app/api/`)
`public.py`, `member.py`, `admin.py`, `accounts.py`, `auth.py`,
`event_galleries.py`, `finance.py`, `judging.py`, `leadership.py`, `me.py`,
`social.py`, `health.py`, plus shared `responses.py`, `errors.py`,
`ratelimit.py`, `sanitize.py`, `serializers.py`, `validation.py`.

### Response envelope
```
success: { data, meta }
failure: { error: { code, message, details }, meta }
```

### Public endpoints
`/api/v1/public/home`, `/stats`, `/news`, `/news/<id>`, `/events`,
`/events/<id>`, `/events/<id>/rsvp`, `/projects`, `/projects/<id>`, `/gallery`,
`/topics`, `/elections`, `/elections/<id_or_slug>`, and related reads.
Unauthenticated and cacheable.

---

## 4. API integration

### Client layers
| Module | Scope |
|---|---|
| `lib/api.ts` | Core request function, session, CSRF, error envelope, preview branching |
| `lib/publicApi.ts` | Public reads (`/api/v1/public/*`) |
| `lib/memberApi.ts` | Member reads/writes |
| `lib/adminApi.ts` | Admin operations |
| `lib/financeApi.ts` | Finance |
| `lib/eventGalleryApi.ts` | Event galleries |
| `lib/usePublicData.ts` | Small loading/error wrapper for public reads |
| `lib/useMemberData.ts` | Member data hook |
| `lib/previewData.ts` | Local demo dataset and preview routing |

### Data-source reality
- **Public:** mostly API. Static content remains on Home, About, Topics, Learn,
  Contact and Leadership.
- **Member:** consistently `memberApi`.
- **Admin:** mixed. API-backed: Dashboard, Members, Admins, Events,
  EventGallery, Finance/FinanceDesk. Demo-backed: Competitions, Elections,
  Payments, Projects, Quizzes, Rewards, RSVPs, Sessions, Settings, Teams,
  Messages, Newsletter, News, Gallery, MemberIds, shared admin primitives.
- **Preview:** same page components, fed by `previewData.ts`.

---

## 5. Authentication and authorisation

1. `AuthProvider` calls `GET /api/v1/me` on load.
2. `MeResponse` supplies name, email, username, role, member ID, course/year and
   avatar.
3. `status` is `loading | authenticated | anonymous`; guards never redirect
   while loading.
4. CSRF token is fetched from `/api/v1/auth/csrf` and sent as `X-CSRF-Token` on
   writes.
5. Session cookie is Flask-Login's; no identity is written to `localStorage`.
6. `RequireRole` handles presentation only. Every endpoint enforces the same
   rules server-side.
7. Role mismatch shows the shared error dialog and returns the user to their own
   dashboard.
8. `/preview/member` and `/preview/admin` are data-local demos, not access.

---

## 6. Data flow

```
Public page
  usePublicData → publicApi → apiRequest → /api/v1/public/*
    → Flask blueprint → SQLAlchemy → envelope → component

Authenticated page
  AuthContext (GET /me) → memberApi/adminApi → apiRequest
    → session cookie + CSRF → Flask → SQLAlchemy → envelope

Preview page
  PreviewShell → page component → previewData (local)
```

Loading and error states are standardised (`lib/errors.ts`, `LoadingStates`).
Public data is cacheable; authenticated responses are not.

---

## 7. Build, development and tests

| Command | Purpose |
|---|---|
| `cd new-website-design && npm run dev` | Vite at `127.0.0.1:5178` |
| `npm run typecheck` | `tsc -b --noEmit` |
| `npm run build` | `tsc -b && vite build` |
| `bash local-dev/start-backend.sh` | Flask at `127.0.0.1:5051` |
| `bash local-dev/start-frontend.sh` | Vite |
| `python local-dev/test_phase*.py` | 206 API/auth/public/member tests |

The Vite proxy forwards `/api`, `/healthz` and `/static/uploads` with
`changeOrigin: false`, reproducing the single-origin production setup.

Authoritative local instructions: `LOCAL_DEVELOPMENT.md` and
`local-dev/README.md`. Note that `LOCAL_DEVELOPMENT.md` §10 incorrectly
describes the backend as a nested repository; it is plain tracked content.

---

## 8. Important dependencies

**Frontend**
- `react`, `react-dom`, `react-router-dom`
- `react-hook-form`
- `@radix-ui/*`
- `@iconify/react`, `@iconify-json/ph`
- `@fontsource-variable/inter`
- `socket.io-client`
- `clsx`, `tailwind-merge`
- `lucide-react` is aliased in Vite/TypeScript to `src/components/ui/icons.tsx`;
  no real Lucide package code is used.

**Backend**
- Flask, Flask-Login, Flask-SQLAlchemy, Alembic, SQLAlchemy
- See `current-website/DIgital-Club/pyproject.toml` and `uv.lock` for the full
  pinned set.

---

## 9. Implementation patterns to preserve

- **Tokens over literals.** Components consume CSS variables through Tailwind,
  enabling theme swaps.
- **One route table.** Real and preview dashboards share the same route arrays
  and page components.
- **Server identity only.** No demo account, no role inferred from email, no
  session in browser storage.
- **Envelope-based errors.** One error shape and one dialog host.
- **Progressive enhancement for motion.** Content is never hidden unless the
  reveal hook has run; reduced motion disables hiding.
- **Viewport-aware SVG.** Infinite loops pause off-screen.
- **Accessible controls.** Real buttons, labels, focus rings and keyboard paths
  (dropdowns, flip cards, dialogs).
- **Editorial mastheads.** `mastheads.tsx` deliberately gives each page a
  different opening structure rather than one repeated hero.

---

## 10. Architectural debt

1. Two SVG drawing models (see `PROJECT_STATE.md` §6).
2. Demo data still embedded in many admin modules.
3. Static content mixed into API-backed public pages.
4. Non-brand theme ramps remain reachable.
5. `eyebrow` props survive with no rendering.
6. `tsconfig.tsbuildinfo` tracked despite the ignore rule.
7. Legacy Jinja site and SPA coexist in one repository and share the API.
8. Documentation drift between root audits and the current redesign.
