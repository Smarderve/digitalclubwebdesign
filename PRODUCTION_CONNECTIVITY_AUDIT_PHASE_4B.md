# Phase 4B — Production Connectivity & Deployment Verification

Date: 2026-11-28 (Africa/Nairobi)  
Repository: `https://github.com/Smarderve/digitalclubwebdesign`  
Production URL tested: `https://digitalclubwebmcp.vercel.app/`

## Executive conclusion

**The Vercel React frontend is live and renders successfully, but production is not ready for the integrated React + Flask release.** The live homepage is the current React application and its deployed JavaScript bundle contains Phase 1–3 integration markers. However, Vercel returns a plain-text 404 from Vercel itself for every required `/api/v1/*` route, including health, readiness, CSRF, session status, and public data. No verified Flask backend hostname or Vercel rewrite was available. The frontend therefore cannot currently reach the Flask API at the specified production origin.

The Vercel integration also cannot see the named project: project search returned zero results, direct project lookup returned `404 project not found`, and the only visible team was `projectdevemail001-2781's projects`. Consequently, deployment ID, deployed commit SHA, build logs, runtime logs, environment-variable metadata, and project routing metadata could not be verified authoritatively.

## Scope and methodology

- Read-only inspection of the local repository and Git metadata.
- Read-only Vercel integration calls for teams, project listing, and project lookup.
- Fresh unauthenticated browser inspection of the specified Vercel URL.
- Safe GET/HEAD-style HTTP checks only; no login, POST, PATCH, PUT, DELETE, upload, migration, or database write was attempted.
- Secret values, cookie values, CSRF tokens, credentials, and authorization headers were not exposed.
- No application, hosting, DNS, environment, database, or Git state was changed.

## GitHub synchronization

Observed locally:

| Check | Result |
|---|---|
| Branch | `main` |
| Local HEAD | `fa38ed1` — `feat: integrate admin portal with backend APIs` |
| `origin/main` | `fa38ed1` (`fa38ed113ffbb0e9a4d4256bd2dcc4ed60d0eeca`) |
| Ahead/behind | No divergence: `main...origin/main` is empty |
| Phase 1 | `695ea4b` present |
| Phase 2 | `30741fa` present |
| Phase 3 | `fa38ed1` present |
| Working tree | Existing untracked files remain; none were staged or altered |

Untracked files preserved:

- `GIT_BACKEND_INVESTIGATION.md`
- `PRODUCTION_CONNECTIVITY_AUDIT.md`
- `REACT_PYTHON_API_INTEGRATION_AUDIT.md`
- `local-dev/.test-artifacts/uploads_phase8_writes/profiles/2_1795885260.png`

## Vercel project and deployment metadata

| Item | Result | Classification |
|---|---|---|
| Vercel project `digitalclubwebmcp` | Not visible to the connected Vercel account; direct lookup returned 404 | Observed |
| Connected team | `projectdevemail001-2781's projects` (`team_CCrYaYkRLUMxWvmYNmYmQLxe`) | Observed |
| Project/repository connection | Unknown | Unknown |
| Production branch | Source brief says `main`; Vercel metadata unavailable | Unknown |
| Latest deployment ID/status/time | Unknown | Unknown |
| Deployed commit SHA | Unknown from Vercel metadata | Unknown |
| Build command/output/framework | Local source indicates Vite React and `tsc -b && vite build`; Vercel project settings unavailable | Source-derived / Unknown in Vercel |
| Deployment protection | No protection observed on public URL; account-level protection metadata unavailable | Observed / Unknown |
| Build/runtime logs | Unavailable through the connected Vercel account | Unknown |

The public response headers prove that the requested URL is served by Vercel (`Server: Vercel`, `X-Vercel-Error` on missing routes). They do not prove which Vercel project, deployment, or Git commit produced the response.

## Public React frontend verification

Browser: fresh unauthenticated in-app browser tab.  
URL: `https://digitalclubwebmcp.vercel.app/`

Observed:

- Page title: `KIUT Digital Club — Student technology community`.
- React-rendered homepage is visible with navigation, hero content, routes such as login/register/about, learning paths, projects, events, and footer.
- HTML loads a Vite-style module: `/assets/index-gNEV6ygG.js`.
- HTML loads a Vite-style stylesheet: `/assets/index-B0dDhQz6.css`.
- Homepage HTTP response: 200, `text/html; charset=utf-8`, served by Vercel.
- JavaScript asset request: 200, `application/javascript; charset=utf-8`.
- Browser console: no error or warning entries observed during the fresh load.
- The bundle contains `/api/v1`, `admin/dashboard`, `admin/members`, `public/search`, `X-CSRF-Token`, and `FormData`, which is consistent with the Phase 1–3 frontend code.

**Conclusion:** the actual Vercel frontend works for public rendering and appears to include the current integration code. Exact deployed Git SHA remains unverified because Vercel project metadata was unavailable.

## Frontend-to-Flask connectivity

### Source-derived routing model

`new-website-design/src/lib/api.ts` sends same-origin requests to `/api/v1${path}`, uses `credentials: 'same-origin'`, obtains CSRF from `/api/v1/auth/csrf`, and sends `X-CSRF-Token` for non-GET requests. `new-website-design/vite.config.ts` only proxies `/api`, `/healthz`, and `/static/uploads` to `http://127.0.0.1:5051` for local development. No repository `vercel.json`, production rewrite, or equivalent Vercel routing manifest was found.

### Safe production GET checks

HTTP checks were made on 2026-11-28 at approximately 21:19 EAT. The 404 responses carried `Server: Vercel`, `X-Vercel-Error: NOT_FOUND`, `Content-Type: text/plain; charset=utf-8`, and no redirect.

| URL | Result | Origin/classification |
|---|---:|---|
| `https://digitalclubwebmcp.vercel.app/healthz` | 404 | Vercel route missing; not Flask |
| `https://digitalclubwebmcp.vercel.app/api/v1/health` | 404 | Vercel route missing; not Flask |
| `https://digitalclubwebmcp.vercel.app/api/v1/ready` | 404 | Vercel route missing; not Flask |
| `https://digitalclubwebmcp.vercel.app/api/v1/auth/csrf` | 404 | Vercel route missing; not Flask |
| `https://digitalclubwebmcp.vercel.app/api/v1/me` | 404 | Vercel route missing; not Flask |
| `https://digitalclubwebmcp.vercel.app/api/v1/public/site` | 404 | Vercel route missing; not Flask |
| `https://digitalclubwebmcp.vercel.app/api/v1/public/stats` | 404 | Vercel route missing; not Flask |

These are Vercel `NOT_FOUND` responses, not JSON Flask envelopes and not SPA fallback HTML. This distinguishes a missing Vercel route/rewrite or absent backend function from an authorization failure. No separate backend hostname was discoverable from verified Vercel metadata or the frontend environment configuration.

## Flask hosting and deployment status

Source-derived backend facts:

- `current-website/DIgital-Club/app/api/__init__.py` defines the versioned blueprint prefix `/api/v1`.
- `current-website/DIgital-Club/app/api/health.py` defines `/health` and `/ready` on that blueprint.
- The Flask factory registers `api_bp`.
- `scripts/railway_start.sh` starts `gunicorn -c gunicorn_conf.py main:app`.
- `gunicorn_conf.py` binds to `0.0.0.0:$PORT` and defaults to port 5051.
- `Dockerfile` exposes port 5051.

The source contains Railway-oriented startup naming, but no reliable provider project, service URL, deployed commit, status, or logs were available. **The actual Flask hosting service is unknown.** The Vercel URL does not expose the expected Flask routes.

## Database readiness

Source-derived:

- The application uses `DATABASE_URL` when set and otherwise has a local SQLite fallback.
- `/api/v1/ready` is intended to perform readiness/database checks.
- Docker Compose defines PostgreSQL and mounts local instance/uploads volumes for a local/container setup.

Observed in production:

- `/api/v1/ready` returns Vercel 404, so production database readiness, migrations, and data compatibility are **unverified**.
- No database connection string or secret was printed.
- No migration or database query was run.

The live React page proves frontend availability only; it does not prove database connectivity.

## Authentication, sessions, and CSRF

Source-derived controls include Flask-Login sessions, HTTP-only session cookies, configurable `Secure` and `SameSite` cookie flags, application-wide Flask-WTF CSRF protection, `X-CSRF-Token`, and an allowed-origin gate. The React client uses same-origin credentials and a session-bound CSRF bootstrap.

Production verification is blocked because `/api/v1/auth/csrf` and `/api/v1/me` both return Vercel 404. No real account was used, no login was attempted, and no cookie/token values were exposed. Production `SECRET_KEY`, cookie flags, cookie domain/path, allowed origins, and backend/frontend origin compatibility are therefore **unknown in deployment**.

## Uploaded-file storage

Source-derived upload paths are under Flask `app/static/uploads`, including profile uploads. The Dockerfile creates these directories and the Compose configuration mounts `./app/static/uploads` as a volume. The container startup script also contains volume-seeding behavior.

Production provider, persistent volume, object storage, restart durability, and public upload-serving behavior were not available from verified deployment metadata. No production file was uploaded, read, or deleted. **Production upload durability is unknown.**

## Actual architecture assessment

Verified/strongly supported architecture:

```text
Browser
  |
  | GET / and Vite assets
  v
Vercel-hosted React SPA  (verified live)
  |
  | same-origin /api/v1/* requests (source-derived)
  v
Missing/unverified Vercel rewrite or Flask destination  (observed as Vercel 404)
  |
  v
Flask API + database + upload storage  (source exists; production deployment unknown)
```

The source assumes a same-origin production route for the API, but the public Vercel deployment currently has no verified route to Flask. A separate backend origin could exist, but none was found in authoritative project metadata or frontend configuration.

## Findings

1. **Critical — API is unreachable from the production frontend.** Observed: all required API GETs return Vercel `NOT_FOUND` 404. Evidence: exact URLs and headers in the connectivity table. This prevents live public, member, admin, auth, CSRF, and database-backed functionality.
2. **High — Vercel-to-Flask routing is missing or unknown.** Source-derived: only a local Vite proxy exists. Observed: no production rewrite is visible through the connected Vercel account and API paths are not routed. The exact cause is unknown because the named project is not accessible to the integration.
3. **High — backend deployment cannot be identified.** Unknown: provider, service URL, deployed commit, status, logs, and current route registration. Source files show a deployable Gunicorn/Docker/Railway-style backend, but source is not deployment proof.
4. **High — database readiness is unverified.** Observed: readiness path is unavailable. Source-derived: readiness route exists locally. No claim is made about production DB health.
5. **High — production auth/CSRF behavior is unverified.** Observed: bootstrap and session endpoints are unavailable. Source-derived controls are present in code but not proven in deployment.
6. **Medium — upload persistence is unverified.** Source uses filesystem paths and local/container volumes; production persistence or object storage was not established.
7. **Informational — React frontend is live and appears current.** Browser and asset checks passed; the bundle contains Phase 1–3 integration markers. Exact deployed SHA remains unknown.
8. **Informational — GitHub is synchronized.** Local `main` and `origin/main` both point to `fa38ed1`; no push is needed for this audit.

## Prioritized next steps

1. Obtain access to the Vercel team/project that owns `digitalclubwebmcp`, then record the project’s connected repository, production branch, deployment SHA, build settings, routes/rewrites, and logs.
2. Identify the Flask hosting service and public backend URL, and verify that the deployed commit contains the `/api/v1` blueprint.
3. Configure or verify the intended `/api/v1/*` route from the Vercel frontend to Flask, then rerun the safe GET matrix.
4. Verify `/api/v1/ready` against the protected production configuration and migration state without exposing credentials.
5. In an approved staging/test path, verify session-cookie flags, CSRF bootstrap, allowed origins, and one controlled authenticated flow.
6. Confirm persistent upload storage and restart durability before enabling avatar and other uploads publicly.

## Limitations

- Vercel project metadata was unavailable because the connected account could not find `digitalclubwebmcp`; no deployment or runtime log claims can be made.
- No separate backend hostname was verified.
- No authenticated or state-changing production requests were sent.
- Browser console inspection covered the fresh public homepage load; it did not exercise protected routes or API calls because those routes are unavailable.
- Bundle marker matching is evidence that the deployed frontend contains the integration code, not cryptographic proof of the exact Git commit.

## Change policy

Only this Markdown report was created. No application/configuration/environment/database/hosting/DNS changes, dependency installations, deployments, commits, pushes, resets, cleans, stashes, or discards were performed.
