# KIUT Digital Club — React ↔ Python API Integration Audit

Audit date: 2026-11-28 (Africa/Nairobi)  
Repository: `Smarderve/digitalclubwebdesign`  
Checkout: `C:/Users/Smarderve/Desktop/Projects/Digital Club`  
HEAD inspected: `b299d788fea1a0c17d259359e840b741029b05f6`

## Scope and evidence standard

This was a read-only source audit. I inspected the current React source, Flask API source, models, deployment/local configuration, and existing integration documents. I did not modify application files, environment files, databases, dependencies, deployment settings, or Git history. I did not start the application, call production endpoints, submit forms, or run database migrations.

The only file created by this audit is this report. The pre-existing untracked `GIT_BACKEND_INVESTIGATION.md` was preserved and not changed.

One safe automated check was run:

```text
npm run typecheck -- --pretty false
exit code 0
```

This confirms TypeScript type checking, not API runtime behavior.

## 1. Executive summary

### Overall verdict: substantially integrated but incomplete

The project now has a real, centralized React HTTP client and a registered Flask `/api/v1` blueprint backed by SQLAlchemy models. The public website and most member read/write journeys are source-connected to the API. Authentication uses the existing Flask-Login session and a CSRF handshake rather than a second browser identity store.

The integration is not complete:

- The entire React admin portal still uses `src/data/demo.ts` and local component state. It has no admin API client and does not call the registered admin endpoints.
- The quizmaster portal is demo-only. There is no quizmaster JSON API in `app/api/`, and its create/publish interactions do not persist.
- Social profiles, privacy, follow relationships, blocks, and social notifications still use a localStorage-backed prototype store, even though corresponding Flask models and social endpoints exist.
- Global search uses a static catalog and demo records rather than the available public/member search endpoints.
- Avatar upload is wired to the backend route but is broken by the shared client serializing `FormData` as JSON and setting `Content-Type: application/json`.
- Development connectivity is configured in the repository. Production React-to-Flask routing is not configured in the repository and therefore remains external/not verified.

The appropriate next phase is targeted frontend cutover: fix the shared multipart client, wire social/privacy/search, then implement the missing admin and quizmaster API surfaces before declaring the product production-ready.

## 2. Actual architecture

```mermaid
flowchart LR
  R[React 18 + Vite SPA\nnew-website-design/src]
  C[lib/api.ts\nsame-origin fetch + CSRF]
  P[lib/publicApi.ts\npublic reads and public writes]
  M[lib/memberApi.ts\nmember reads and writes]
  V[Vite dev proxy\n/api → 127.0.0.1:5051]
  F[Flask app factory\napp/__init__.py]
  A[Registered API blueprint\n/api/v1]
  D[SQLAlchemy models + Flask-Login\nmodels.py / session cookie]
  DB[(DATABASE_URL\nSQLite local or PostgreSQL-compatible)]
  L[Local prototype paths\ndemo.ts + social store + search catalog]
  R --> C
  C --> P
  C --> M
  C --> V
  V --> F
  F --> A
  A --> D
  D --> DB
  R --> L
```

### React

- Framework: React 18.3.1, TypeScript, React Router 6 and Vite 5, declared in `new-website-design/package.json:1-35`.
- Entry point: `new-website-design/src/main.tsx`; `App.tsx` mounts `BrowserRouter`, `AuthProvider`, toast/tooltip providers and the KIUTBOT provider (`new-website-design/src/App.tsx:367-375`, `523-530`).
- Route groups: public, auth, member, admin and quizmaster (`new-website-design/src/App.tsx:378-523`).
- Central client: `new-website-design/src/lib/api.ts:39-99` always requests same-origin `/api/v1` paths, sends `credentials: 'same-origin'`, unwraps `{ data, meta }`, and translates `{ error }` into `ApiError`.
- Public client: `new-website-design/src/lib/publicApi.ts:200-249`.
- Member client: `new-website-design/src/lib/memberApi.ts:606-774`.
- Fetch hooks: `usePublicData.ts` and `useMemberData.ts` reset to loading, expose errors, and do not fall back to demo records.
- Auth state: `new-website-design/src/context/AuthContext.tsx:91-229` derives identity from `GET /api/v1/me`; it does not read a stored user identity. It only removes the old `kiut-demo-session` key at startup (`:78-89`).
- Local/demo paths remain in the social store, search catalog, admin pages, quizmaster page and several settings/profile surfaces.

### Flask

- Factory and extensions: `current-website/DIgital-Club/app/__init__.py:371-468` creates Flask, configures SQLAlchemy, Flask-Login, Flask-Migrate and CSRF, then resolves cookie/origin settings.
- API blueprint: `app/api/__init__.py:9-21` creates `/api/v1` and imports accounts, admin, social, auth, health, me, member and public modules for route registration.
- Registration: `app/__init__.py:692-696` registers the API blueprint and API error handlers.
- Database: `app/__init__.py:385-386` uses `DATABASE_URL` or a local SQLite fallback; `app/models.py` defines users, members, content, events, projects, rewards, competitions, sessions, quizzes, notifications, finance and social graph entities.
- Authentication: `app/api/auth.py:26-72` uses Flask-Login’s session user and server-side role checks. There is no JWT or second identity store.
- CSRF/origin controls: `app/__init__.py:460-508` enables Flask-WTF CSRF headers and rejects untrusted state-changing browser origins.
- Error/response convention: the API modules use the shared response/error helpers imported by `app/api/__init__.py`; the React client expects the same envelope.

The route inventory contains 105 `@api_bp.route` declarations across the API modules. They are registered by the factory; this is not an inventory of unregistered functions.

## 3. Integration scorecard

| Surface | Current status | Evidence-based verdict |
|---|---|---|
| Public frontend | API-backed for database content | MATCH for the public client paths listed below; `Learn` remains intentionally static/editorial |
| Authentication | API-backed session flow | MATCH in source; runtime cookie/Turnstile behavior not verified here |
| Member portal | Mostly API-backed | SUBSTANTIALLY INTEGRATED; social/privacy/settings remain local and avatar upload is broken |
| Admin portal | Demo/local state | MOSTLY DISCONNECTED from JSON API; only five admin API routes exist and no React admin client exists |
| Quizmaster | Demo/local state | DISCONNECTED from JSON API; no quizmaster API module exists |
| Social features | Backend exists, React prototype remains | PARTIAL; localStorage is a parallel source of truth |
| Search | Static catalog/local state | PARTIAL; backend search routes exist but have no identified React caller |
| Uploads | Backend routes exist | PARTIAL; avatar client contract is broken; admin upload flows are local/demo |
| Database persistence | Present in Flask API | SOURCE-CONFIRMED for API handlers; no live database was opened or modified |
| Development connectivity | Configured | CONFIGURED IN REPOSITORY via Vite proxy to Flask |
| Production connectivity | No repository routing found | EXTERNAL CONFIGURATION REQUIRED / NOT VERIFIED |

## 4. React HTTP client and contract rules

The shared client is structurally sound for JSON requests:

- GET requests are sent without a CSRF token; non-GET requests obtain `/api/v1/auth/csrf` and send `X-CSRF-Token` (`src/lib/api.ts:41-71`).
- CSRF failures retry once with a fresh token (`:83-94`).
- Successful responses unwrap `payload.data`, while callers needing metadata request the envelope (`:97-99`).
- HTTP 204 is handled as `undefined` (`:74`).
- Cookies are same-origin only (`:43-45`, `:67-71`). This requires a same-origin production proxy or co-hosting arrangement.

### HIGH-01 — avatar upload uses the wrong wire format

**Severity:** HIGH  
**Verdict:** MISMATCH  
**Evidence:** `new-website-design/src/lib/memberApi.ts:611-618` creates a `FormData` object, then calls `apiRequest`. `new-website-design/src/lib/api.ts:60-71` unconditionally sets `Content-Type: application/json` for any defined body and calls `JSON.stringify(body)`. A `FormData` body is therefore not sent as multipart form data. The Flask handler `current-website/DIgital-Club/app/api/member.py:1840-1887` reads an uploaded file from the request and cannot receive it through the current client path.  
**User consequence:** Editing a profile can show an upload attempt, but the avatar file will not reach Flask correctly.  
**Correction:** Add an explicit multipart branch to the shared client that passes `FormData` directly and lets the browser set the boundary; then verify the returned avatar URL and stored file through a safe isolated test.

## 5. Endpoint mapping

All paths below are relative to the shared `/api/v1` prefix. `Auth` means the frontend caller is expected to use the Flask session cookie; `Admin` means the backend uses `api_role_required('admin')`; `Public` means no login decorator was identified in the route handler.

### Authentication and current user

| Feature / React caller | Method | Requested path | Flask route | Auth | Contract verdict |
|---|---:|---|---|---|---|
| Initial identity — `AuthContext.tsx:99` | GET | `/me` | `app/api/me.py:138` | Auth | MATCH |
| Login — `AuthContext.tsx:129-137` | POST | `/auth/login` | `app/api/accounts.py:92` | CSRF + Turnstile | MATCH by field names and envelope |
| Logout — `AuthContext.tsx:191` | POST | `/auth/logout` | `app/api/accounts.py:132` | Auth + CSRF | MATCH |
| Registration — `AuthContext.tsx:168` | POST | `/auth/register` | `app/api/accounts.py:149` | CSRF + Turnstile | MATCH by request fields; runtime approval behavior not verified |
| Forgot password — `ForgotPassword.tsx:31` | POST | `/auth/password/forgot` | `app/api/accounts.py:223` | CSRF + Turnstile | MATCH |
| Reset password — `ResetPassword.tsx:99` | POST | `/auth/password/reset` | `app/api/accounts.py:279` | CSRF | MATCH |
| Change password — `ChangePassword.tsx:42` | POST | `/me/password` | `app/api/me.py:149` | Auth + CSRF | MATCH |
| CSRF handshake — `api.ts:43` | GET | `/auth/csrf` | `app/api/auth.py:75` | Session optional | MATCH |

### Public frontend client

| Feature / React caller | Method | Requested path | Flask route | Auth | Verdict |
|---|---:|---|---|---|---|
| Home — `Home.tsx:53` | GET | `/public/home` | `public.py:250` | Public | MATCH |
| Stats — `About.tsx:24`, `Members.tsx:36` | GET | `/public/stats` | `public.py:291` | Public | MATCH |
| News list/detail — `News.tsx:11,92` | GET | `/public/news`, `/public/news/{id}` | `public.py:302,342` | Public | MATCH; detail is integer-backed in Flask and receives a UI id string |
| Blogs list/detail — `Blogs.tsx:33,199` | GET | `/public/blogs`, `/public/blogs/{slug}` | `public.py:360,396` | Public | MATCH |
| Events/detail/RSVP — `Events.tsx:33`, `EventRsvp.tsx:24,67` | GET/POST | `/public/events`, `/public/events/{id}`, `/public/events/{id}/rsvp` | `public.py:415,456,473` | Public + CSRF on RSVP | MATCH by path/method; runtime Turnstile not verified |
| Projects list/detail — `Projects.tsx:16` | GET | `/public/projects`, `/public/projects/{id}` | `public.py:520,569` | Public | MATCH |
| Gallery — `Gallery.tsx:19` | GET | `/public/gallery` | `public.py:602` | Public | MATCH |
| Leaders — `Leaders.tsx:23`, `About.tsx:25`, `Members.tsx:37` | GET | `/public/leaders` | `public.py:648` | Public | MATCH |
| Topics — `Topics.tsx:11` | GET | `/public/topics` | `public.py:673` | Public | MATCH |
| Elections/detail — `Elections.tsx:25,126` | GET | `/public/elections`, `/public/elections/{idOrSlug}` | `public.py:709,721` | Public | MATCH |
| Members/profile — `Members.tsx:229`, `MemberProfile.tsx:25` | GET | `/public/members`, `/public/members/{slug}` | `public.py:783,826` | Public | MATCH |
| ID verification — `VerifyId.tsx:20` | GET | `/public/verify-id/{memberNumber}` | `public.py:898` | Public | MATCH |
| Contact/site — `Contact.tsx:33` | GET | `/public/contact`, `/public/site` | `public.py:944,971` | Public | MATCH |

Defined but no React caller was identified for `publicApi.newsletter` (`public.py:1008`) or the backend `/public/search` endpoint (`public.py:1028`). The public page search boxes generally filter already-loaded records locally rather than calling a search endpoint.

### Member frontend client

| Feature / client method | Method and requested path | Flask route | Auth | Verdict |
|---|---|---|---|---|
| Dashboard | GET `/member/dashboard` | `member.py:278` | Auth | MATCH |
| Profile read/update | GET/PATCH `/member/profile` | `member.py:405,414` | Auth | MATCH |
| Avatar | POST `/member/profile/avatar` | `member.py:1840` | Auth + CSRF | MISMATCH — HIGH-01 multipart bug |
| Digital ID/regenerate | GET `/member/digital-id`; POST `/member/digital-id/regenerate` | `member.py:517,526` | Auth | MATCH |
| Membership | GET `/member/membership` | `member.py:576` | Auth | MATCH |
| Rewards/history | GET `/member/rewards`, `/member/rewards/history` | `member.py:607,640` | Auth | MATCH |
| Projects/detail/create/update/delete/submit | GET/POST/PATCH/DELETE `/member/projects[/{id}[/submit]]` | `member.py:690,1925,1956,1965,1990,2002` | Auth | MATCH |
| Events/RSVP | GET `/member/events`; POST/DELETE `/member/events/{id}/rsvp` | `member.py:704,738,798` | Auth | MATCH |
| Sessions | GET `/member/sessions/timetable`, `/member/sessions/instructors`; POST `/member/sessions/{id}/report` | `member.py:848,891,2034` | Auth | MATCH |
| Rankings/points | GET `/member/rankings`, `/member/rankings/points-transactions` | `member.py:934,1014` | Auth | MATCH |
| Notifications | GET `/member/notifications[/{id}]`; POST read/read-all | `member.py:1063,1095,1104,1117` | Auth | MATCH for server notifications; social notifications are merged from local store |
| Quizzes/attempts | GET quizzes/detail/attempt; POST start/violation/submit; PATCH answers; GET leaderboard | `member.py:1150,1192,2183,2244,2258,2306,2335,2385` | Auth | MATCH by source contract |
| Competitions | GET list/detail/leaderboard; POST enroll/submission | `member.py:1248,1315,1411,2447,2541` | Auth | MATCH |
| Elections | GET list/detail/results; POST apply/withdraw/vote | `member.py:1499,1562,1625,2630,2727,2748` | Auth | MATCH |
| Teams | GET list/detail; POST join/decision; DELETE member | `member.py:1689,1751,2866,2924,2988` | Auth; leader checks where required | MATCH |

The member client does not call backend privacy (`member.py:468`), member search (`member.py:1796`) or social routes (`social.py:104-339`). The digital-ID image route (`member.py:548`) is returned as a URL in the digital-ID payload and is not wrapped in a separate client method.

### Backend endpoints with no identified React caller

| Backend surface | Evidence | Current implication |
|---|---|---|
| Admin dashboard/members/detail/update/approvals | `app/api/admin.py:85-334` | React admin pages do not import an admin client; they render demo data |
| Social follows, requests and blocks | `app/api/social.py:104-339` | Backend persistence exists, but React uses localStorage store instead |
| Public/member search | `app/api/public.py:1028`; `app/api/member.py:1796` | Search UI is static/local |
| Member privacy | `app/api/member.py:468` | Privacy UI writes local state only |
| Quizmaster JSON API | No `app/api/quizmaster.py` and no matching routes | Quizmaster cannot persist through `/api/v1` |
| Diagnostics/readiness/CSRF verify | `health.py:21-63`, `auth.py:90-100` | No production UI caller identified; suitable for operational checks/tests |

## 6. Feature integration matrix

| Feature area | Current data source | Persistence | Verdict / evidence |
|---|---|---|---|
| Public home, news, blogs, events, projects, gallery, leaders, topics, elections, members, contact, ID verification | Flask public API | Database reads; RSVP/newsletter handlers write | MATCH in source for identified callers |
| Public Learn page | `src/data/site.ts` and component literals | None required for editorial content | INTENTIONALLY STATIC, not an API defect |
| Registration/login/reset/logout | Flask account API + Flask-Login cookie | Database/session | MATCH in source; runtime not verified |
| Member dashboard/profile/projects/events/sessions/rankings/rewards/notifications/quizzes/competitions/elections/teams | `memberApi.ts` and `useMemberData` | Flask handlers commit writes | SUBSTANTIALLY INTEGRATED |
| Member avatar upload | `memberApi.uploadAvatar` | Intended DB/file persistence | BROKEN contract due FormData serialization |
| Member privacy | `ProfilePrivacy.tsx`, `features/social/store.ts` | localStorage only | NO FRONTEND API CALL; backend privacy route unused |
| Member social/follow/block/profile lists | `ProfileSocial.tsx`, `store.ts`, `directory.ts` | localStorage only | HIGH integration gap; browser state is not database truth |
| Social notifications | local social store merged with server notifications in `Notifications.tsx` | localStorage for social entries | PARTIAL and inconsistent; backend graph does not fan out the SPA notifications |
| Global search | `features/search/catalog.ts` and social store | browser memory/localStorage | PARTIAL; API search routes unused |
| Admin dashboard/member management | `src/data/demo.ts` in admin pages | local component state; some actions show toasts only | MOSTLY DISCONNECTED; `adminApi` does not exist |
| Admin content/finance/messaging/rewards/uploads | `src/data/demo.ts` and component state | Not persisted | DISCONNECTED; backend JSON CRUD routes are absent for most resources |
| Quizmaster dashboard/create/builder | `src/data/demo.ts` | local component state | DISCONNECTED; no quizmaster JSON API |
| KIUTBOT | external Socket.IO client/config | External service | Separate integration; not part of Flask API audit |

Concrete demo/local evidence includes:

- `new-website-design/src/pages/admin/Blogs.tsx:3,15`, with equivalent imports/state in competitions, elections, events, finance, gallery, member IDs, messages, news, newsletter, payments, projects, quizzes, rewards, RSVPs, sessions, settings, teams and technologies.
- `new-website-design/src/pages/quizmaster/Quizmaster.tsx:4,12,105,248-269` uses `demoQuizzes`/`demoQuizQuestions` and local form state.
- `new-website-design/src/features/social/store.ts:93-150` loads and persists `kiut-social-v1` in localStorage; `ProfileSocial.tsx:32-34` calls local store functions rather than `memberApi`.
- `new-website-design/src/features/search/catalog.ts:276-280,314-419` explicitly describes static destination/content search and iterates demo records.
- `new-website-design/src/App.tsx:337-349` uses a hardcoded admin unread count of `4`, while the member layout obtains server notifications (`:301-317`).

## 7. Backend API and persistence findings

### Registered surfaces

The API package imports eight route modules (`app/api/__init__.py:13-21`) and the factory registers the resulting blueprint (`app/__init__.py:692-696`). The route inventory includes:

- Accounts: login, logout, registration, approval status, password forgot/reset.
- Auth: CSRF issue/verify.
- Health: health, readiness and admin diagnostics.
- Current user: `/me` and password change.
- Public: content reads, event RSVP, newsletter subscription and search.
- Member: profile, membership, ID, rewards, projects, events, sessions, rankings, notifications, quizzes, competitions, elections, teams and search.
- Admin: dashboard, member list/detail/update and approvals.
- Social: follows, requests and blocks.

### Database behavior

The API source accesses SQLAlchemy models and commits mutations in the handlers. Representative evidence:

- Public RSVP commits an `RSVP` (`app/api/public.py:476-513`).
- Public newsletter subscription commits a `Newsletter` (`app/api/public.py:1008-1021`).
- Member profile/privacy, event RSVP, notifications, projects, session reports, quiz attempts, competitions, elections and team actions contain `db.session.commit()` calls in `app/api/member.py`.
- Social follow/block mutations commit `MemberFollow`, `MemberFollowRequest` and `MemberBlock` records (`app/api/social.py:90-340`).
- Models for those domains are present in `app/models.py`, including social graph models at `:1543-1597`.

This establishes persistence by source inspection. It does not establish that a deployed database is reachable, migrated, populated, or healthy.

### Backend gaps

- There is no `app/api/quizmaster.py` or equivalent versioned quizmaster surface; the React quizmaster cannot be made real by merely changing imports.
- Admin JSON coverage is limited to dashboard/member administration (`app/api/admin.py:85-334`). The React admin navigation exposes content, finance, messaging, rewards, uploads and quiz operations that have no corresponding JSON client or complete JSON route surface.
- Social backend routes exist, but the React social store is still the active UI source of truth.

## 8. Authentication and security investigation

### Positive findings

- Server identity comes from Flask-Login’s current session (`app/api/auth.py:3-7,26-39`); React does not infer roles from email or trust localStorage (`AuthContext.tsx:9-12,91-119`).
- Admin API handlers are guarded by `ADMIN_ONLY = api_role_required('admin')` (`app/api/admin.py:38,88,184,236,265,334`).
- Member API handlers use `api_login_required`; team actions add ownership/leader checks in the handler.
- State-changing API requests receive CSRF protection and an origin gate (`app/__init__.py:460-508`).
- Login, registration and password recovery pass Turnstile values from React (`api.ts:129-176`) and reuse backend auth-route verification (`app/api/accounts.py:30-56`).
- Flask session cookies are configured HTTP-only, with secure/SameSite behavior derived from environment (`app/__init__.py:395-405`).

### Findings

#### HIGH-02 — parallel local social identity/data truth

**Severity:** HIGH  
**Description:** Social relationships, privacy visibility and social notifications are maintained in a browser localStorage store instead of the authenticated Flask database/session.  
**Evidence:** `features/social/store.ts:93-150` reads/writes localStorage; `ProfileSocial.tsx:32-34` calls local store functions; `ProfilePrivacy.tsx:3-12` imports the same store; the backend already has social routes and models (`app/api/social.py:104-339`, `app/models.py:1543-1597`).  
**User consequence:** Relationships and privacy settings are device-specific, can diverge across browsers/users, and do not represent database records. UI-only state must not be treated as real access control.  
**Correction:** Replace the store calls with the existing social/privacy API contracts, map server member IDs rather than demo usernames, and delete the parallel local state only after runtime migration checks.

#### MEDIUM-01 — auth/network failures are presented as signed-out state

**Severity:** MEDIUM  
**Description:** `AuthContext.loadMe` catches both auth errors and network/server failures, clears the user, and returns `null` (`AuthContext.tsx:96-116`).  
**User consequence:** A backend outage can look like an anonymous visitor and cause protected pages to redirect rather than showing an operational error. This is not an authorization bypass, but it obscures availability failures.  
**Correction:** Preserve a distinct `unavailable`/error auth status while continuing to treat 401/403 as signed out.

#### MEDIUM-02 — committed example configuration contains nonempty credential-shaped placeholders

**Severity:** MEDIUM / review required  
**Description:** `current-website/DIgital-Club/config_example.1env:1-3` contains nonempty example-looking service-key and database values. Values are intentionally not reproduced here.  
**User consequence:** Operators may mistake example values for deployable credentials or accidentally copy them into an environment.  
**Correction:** Replace credential-shaped examples with clearly inert placeholders and document where real deployment secrets are supplied. Do not reuse any exposed real credential if a value was ever real.

No source finding established that the React route guards grant backend access. The backend decorators are the actual security boundary. Runtime authorization, cookie attributes in a browser, Turnstile verification, and cross-origin behavior remain unverified in this audit.

## 9. Development and production connectivity

### Development — CONFIGURED IN REPOSITORY

- Vite binds to `127.0.0.1:5178` and proxies `/api`, `/healthz`, and `/static/uploads` to `http://127.0.0.1:5051` (`new-website-design/vite.config.ts:18-29`).
- Local documentation agrees on those ports and same-origin browser behavior (`local-dev/README.md:20,27-34`).
- Flask exposes `/healthz` (`app/__init__.py:548-555`) and versioned `/api/v1` routes.
- This is source/config evidence only. The audit did not start services or make HTTP requests.

### Production — EXTERNAL CONFIGURATION REQUIRED / NOT VERIFIED

- The repository contains a Flask Docker/Railway-oriented backend: `current-website/DIgital-Club/Dockerfile:1-62`, `scripts/railway_start.sh:1-20`, and `gunicorn_conf.py:21-71`.
- The Dockerfile exposes backend port 5051 and starts Gunicorn, but it builds only the backend directory; it does not serve the React build.
- No `vercel.json`, root reverse-proxy configuration, or repository rewrite from frontend `/api/v1/*` to the Flask service was found.
- Vite’s proxy is explicitly a development server setting (`vite.config.ts:18-29`) and does not produce production routing.
- Because the client uses same-origin relative paths and same-origin credentials, production must either co-host the SPA and Flask API behind one origin or provide a same-origin edge/reverse-proxy route. Hosting-provider settings were not accessed, so this is NOT VERIFIED.

### Deployment configuration risks

- `docker-compose.yml:9,13,51-55` includes development/default secrets and database credentials as compose fallbacks; deployment must override them safely.
- `local-dev/README.md:42-50` documents a hardcoded default administrator created by importing `main.py`; the guarded local app-factory path avoids that behavior. This was not executed during the audit.
- Production database migrations, persistent volumes, upload routing, CORS/origin allowlists and frontend hosting were not runtime verified.

## 10. Important user-journey traces

| Journey | Source trace | Verdict |
|---|---|---|
| Registration | `Register.tsx` → `AuthContext.register` → `api.register` → `/auth/register` → `accounts.register` | SOURCE-CONNECTED; persistence/runtime approval not verified |
| Login | `Login.tsx` → `AuthContext.login` → CSRF + `/auth/login` → `loadMe` → `/me` | SOURCE-CONNECTED; browser cookie/Turnstile runtime not verified |
| Logout | `AuthContext.logout` → `/auth/logout`, then clears React state | SOURCE-CONNECTED |
| Member dashboard | `Dashboard.tsx:14` → dashboard/timetable/competitions API calls | SOURCE-CONNECTED; data/DB runtime not verified |
| Profile edit | `EditProfile.tsx:45,114,152` → profile API and avatar API | PARTIAL; profile JSON works by source, avatar upload is HIGH-01 |
| Project creation/update | `ProjectForm.tsx:28,104-107` → member project POST/PATCH | SOURCE-CONNECTED; commit/runtime not verified |
| Competition participation | `Competitions.tsx:291,314` → enroll/submission API | SOURCE-CONNECTED |
| Session report | `Sessions.tsx:488` → member session report POST | SOURCE-CONNECTED |
| Quiz attempt/result | `Warmups.tsx:401,429,629` → quiz/start/submit/attempt APIs | MEMBER SOURCE-CONNECTED; quizmaster authoring is disconnected |
| Notifications | `Notifications.tsx:67,92,418` → server notification API, then local social merge | PARTIAL; social portion is local |
| Digital ID | `DigitalId.tsx:41,46` → digital-id read/regenerate | SOURCE-CONNECTED; image serving runtime not verified |
| Admin member management | `pages/admin/Members.tsx` | DISCONNECTED from JSON API; demo/local except UI-only actions |
| Admin content/finance/communications | admin pages import demo arrays and local state | DISCONNECTED from JSON API |
| Social follow/privacy | `ProfileSocial.tsx`, `ProfilePrivacy.tsx` → local store/localStorage | DISCONNECTED from existing Flask social API |
| Public search | page-level filtering/static catalogs; no `publicApi.search` caller | PARTIAL/local |

## 11. Existing documentation comparison

Current documentation is broadly useful as historical integration context, but some statements are stale or phase-qualified:

- `PROJECT_ARCHITECTURE.md:97-101` correctly describes the public/member API, demo-driven admin, deferred quizmaster and backend-integrated/SPA-prototype social state.
- `INTEGRATION_PROGRESS.md:1185-1213` records that the API was ready while React member/admin screens remained demo-driven; current source shows that many member screens have since moved to `memberApi`, but social/privacy and admin/quizmaster gaps remain.
- `INTEGRATION_PROGRESS.md:1291-1302` explicitly records the social-store, search, upload, admin and quizmaster boundaries that remain visible in the current code.
- `LOCAL_DEVELOPMENT.md`/`local-dev/README.md` describe the development proxy accurately, but their production same-origin language is an architecture expectation, not proof of deployed routing.
- `PROJECT_ARCHITECTURE.md` and `local-dev/README.md` still describe the backend as nested/independent in places; the current Git repository was unified by commit `b299d78`, so those historical structure descriptions are now stale.

The current source, not documentation, controls the findings in this report.

## 12. Critical defects and prioritized roadmap

### Phase 1 — restore correctness of existing API-backed member flows

**Objective:** Make already-exposed member actions truthful.  
**Files likely affected:** `src/lib/api.ts`, `src/lib/memberApi.ts`, `src/pages/member/EditProfile.tsx`.  
**Dependencies:** none beyond existing API contract.  
**Acceptance criteria:** multipart avatar requests reach `member_avatar_upload`; JSON requests remain unchanged; returned avatar URL renders after refresh.  
**Tests:** isolated client contract test for FormData and backend upload handler; no production data.  
**Risk:** low if the client branches on `FormData` without changing JSON behavior.

### Phase 2 — cut over social, privacy and search

**Objective:** Remove parallel browser truth and use existing Flask routes.  
**Files likely affected:** `features/social/store.ts`, `directory.ts`, `hooks.ts`, `ProfileSocial.tsx`, `ProfilePrivacy.tsx`, `Settings.tsx`, `Notifications.tsx`, `GlobalSearch.tsx`, `features/search/catalog.ts`, `memberApi.ts`, `publicApi.ts`.  
**Dependencies:** map demo usernames to server member IDs; confirm response shapes and notification fan-out policy.  
**Acceptance criteria:** follow/block/privacy/search actions persist in the database, survive another browser session, and all UI lists are server-derived.  
**Tests:** social API contract tests plus browser checks with two isolated accounts.

### Phase 3 — implement the admin JSON surface and wire the admin SPA

**Objective:** Replace admin demo screens with authenticated API reads/writes.  
**Files likely affected:** `app/api/admin.py` or additional resource modules, `src/lib/adminApi.ts`, all `src/pages/admin/*.tsx`.  
**Dependencies:** define resource contracts and permission/audit requirements before wiring forms.  
**Acceptance criteria:** dashboard/member/approval reads come from Flask; content, finance, messaging, rewards and uploads persist or are explicitly disabled; no success toast claims an unsaved action.  
**Tests:** server authorization and mutation tests, then browser checks for each admin resource.

### Phase 4 — define and implement quizmaster API

**Objective:** Replace demo quiz authoring with persistent quizmaster operations.  
**Files likely affected:** new Flask API module and serializers, `src/lib/quizmasterApi.ts`, `pages/quizmaster/Quizmaster.tsx`, admin quiz pages.  
**Dependencies:** role/ownership rules, question/resource/publish contracts and result-release policy.  
**Acceptance criteria:** quizmaster can list/create/edit/publish quizzes and questions through Flask, with server role enforcement and persisted records.  
**Tests:** role/ownership API tests and end-to-end isolated authoring flow.

### Phase 5 — production topology verification

**Objective:** prove the deployed SPA can reach the deployed Flask service through the same-origin path used by the client.  
**Files/config likely affected:** hosting-provider routing, frontend build output, backend service environment; repository files only if the owner approves adding explicit routing config.  
**Dependencies:** deployment access and safe test credentials.  
**Acceptance criteria:** deployed `/api/v1/auth/csrf`, `/healthz`, public read and authenticated cookie flow work without cross-origin credential errors; SPA fallback and upload URLs work.  
**Tests:** read-only browser/runtime checks and health checks; no destructive writes.

## 13. Runtime verification still required

### Verified by source inspection

- API blueprint prefix and route registration.
- Central React client paths, credentials and CSRF code.
- Flask-Login/session and backend role decorators.
- SQLAlchemy model/commit usage in API handlers.
- Vite development proxy and backend startup configuration.
- Demo/localStorage callers and missing admin/quizmaster clients.

### Verified by safe automated check

- TypeScript typecheck passed with exit code 0.

### Not verified in this audit

- Browser login, registration, logout, CSRF retry, Turnstile and cookie persistence.
- Actual Flask boot with current environment and dependency installation.
- Database connectivity, migrations, schema state, query results and transaction behavior against any database.
- Runtime public/member endpoint status codes and response payloads.
- Avatar upload over HTTP.
- Browser behavior through the Vite proxy.
- Production frontend hosting, API rewrites, same-origin routing, cookies, uploads, health checks and deployment environment variables.
- Admin and quizmaster behavior against real records.
- Social API behavior through the React UI.

## 14. Final recommendation

The project is not ready to represent itself as a fully integrated real-user application. The public site and a substantial member API slice are real source integrations, but admin and quizmaster surfaces remain prototypes, social/privacy/search have browser-local truth, avatar upload is broken at the client boundary, and production routing is not configured or verified in this repository.

Do not start broad UI polishing or a second backend. The next implementation phase should fix the shared multipart client, then cut over the existing social/privacy/search backend contracts, followed by a deliberate admin and quizmaster API plan. Production deployment should be declared ready only after a controlled browser/runtime verification of the same-origin topology.

## Completion state

- Initial Git state was inspected and preserved.
- No application files were modified.
- No database or environment configuration was changed.
- No dependencies were installed.
- No commit, push or deployment occurred for this audit.
- Audit report: `C:/Users/Smarderve/Desktop/Projects/Digital Club/REACT_PYTHON_API_INTEGRATION_AUDIT.md`

