# Production Connectivity & Deployment Audit

Date: 2026-11-28 (Africa/Nairobi)  
Scope: read-only Phase 4A audit of the React frontend, Flask API, Git state, deployment evidence, and safe public GET requests.

## Executive conclusion

**Production readiness: NOT READY for the Phase 1–3 React/API release.** The repository contains the integrated React frontend and Flask `/api/v1` implementation, and `main` is synchronized with `origin/main` at Phase 3 commit `fa38ed1`. However, the public domain `https://digitalclub.kiut.ac.tz` is serving the older Jinja/Bootstrap site. Its liveness endpoint returns 200, but sampled Phase 1–3 API endpoints all return 404. Therefore the public frontend is not communicating with the current backend integration, and Phase 3 cannot be considered deployed.

This audit does not claim that the production database is down. The deployed liveness endpoint is explicitly a liveness check; the new readiness endpoint is not present on the public service, so database readiness could not be verified there.

## Evidence and method

- Repository inspected locally at `C:\Users\Smarderve\Desktop\Projects\Digital Club`.
- Git metadata, source configuration, route declarations, and deployment files were read without modification.
- Public verification used GET requests only. No login, POST, PATCH, PUT, DELETE, upload, migration, or other state-changing request was sent.
- Secrets and environment values were not printed.
- The public host checked was the domain referenced by the repository's ID-generation code and project deployment documentation: `https://digitalclub.kiut.ac.tz`.

## Git and deployment state

| Check | Result | Classification |
|---|---|---|
| Current branch | `main` | Observed |
| Local commit | `fa38ed1` — `feat: integrate admin portal with backend APIs` | Observed |
| `origin/main` | Same commit `fa38ed1` | Observed |
| Ahead/behind | `main...origin/main` is empty; no divergence | Observed |
| Remote | `https://github.com/Smarderve/digitalclubwebdesign.git` | Observed |
| Phase 3 in GitHub | Yes, present on `origin/main` | Observed |
| Production deployment of Phase 3 | Not evidenced; public behavior contradicts it | High risk |

Pre-existing untracked files were preserved and not staged or changed:

- `GIT_BACKEND_INVESTIGATION.md`
- `REACT_PYTHON_API_INTEGRATION_AUDIT.md`
- `local-dev/.test-artifacts/uploads_phase8_writes/profiles/2_1795885260.png`

## Actual architecture in source

### Frontend

`new-website-design/` is a Vite React application. Its production build script is `tsc -b && vite build`. The shared API client calls same-origin `/api/v1${path}` URLs, uses same-origin credentials, obtains a session-bound CSRF token from `/api/v1/auth/csrf`, sends `X-CSRF-Token` for non-GET requests, and supports multipart `FormData` uploads.

`vite.config.ts` contains a **development-only** proxy from `/api`, `/healthz`, and `/static/uploads` to `http://127.0.0.1:5051`. No production rewrite, reverse-proxy configuration, Vercel configuration, Render configuration, or other frontend-to-Flask deployment manifest was found in the repository root or `new-website-design/`. The same-origin design therefore requires the deployed web server to serve the SPA and route `/api/*` to Flask; this is not established by the Vite build alone.

### Flask backend

The Flask factory registers `api_bp`, whose blueprint prefix is `/api/v1`. The backend has `/api/v1/health`, `/api/v1/ready`, `/api/v1/auth/csrf`, `/api/v1/me`, public endpoints, member endpoints, social endpoints, and admin endpoints. The production container starts Gunicorn through `scripts/railway_start.sh`, binds to `0.0.0.0:$PORT`, and exposes port 5051.

The backend source enables application-wide CSRF protection and the `X-CSRF-Token` header, uses HTTP-only session cookies, resolves secure-cookie behavior from environment, and applies an allowed-origin gate. The database URI is environment-driven with a local SQLite fallback. These are source/config observations, not proof of the values used by the public deployment.

## Safe public GET verification

Timestamp: 2026-11-28, Africa/Nairobi. Responses were sampled without credentials and without changing state.

| GET request | Result | Interpretation |
|---|---:|---|
| `https://digitalclub.kiut.ac.tz/healthz` | 200, `application/json`, `{"status":"ok"}` | Public service is alive; this does not prove DB/API readiness |
| `https://digitalclub.kiut.ac.tz/` | 200, `text/html` | Site serves legacy HTML |
| `/api/v1/health` | 404 | Current versioned API is not exposed at this host |
| `/api/v1/ready` | 404 | New DB-readiness endpoint is not exposed; DB connectivity cannot be verified |
| `/api/v1/auth/csrf` | 404 | Current CSRF bootstrap endpoint is not exposed |
| `/api/v1/me` | 404 | Current session-status endpoint is not exposed |
| `/api/v1/public/site` | 404 | Current public API is not exposed |
| `/api/v1/public/stats` | 404 | Current public API is not exposed |

The root response references Bootstrap, Font Awesome, AOS, `/static/css/style.css`, `/static/css/admin.css`, and `/static/js/main.js`; it does not reference a Vite-generated module asset. This is consistent with the legacy Jinja deployment and inconsistent with the current React build.

## Phase 1–3 status

| Phase | Repository status | Public production status |
|---|---|---|
| Phase 1 avatar upload | Implemented in commit `695ea4b`; shared client preserves multipart `FormData` | Not verifiable on public host because `/api/v1` is 404 |
| Phase 2 social/privacy/search | Implemented in commit `30741fa`; typed public/member/social API clients are present | Not deployed/evidenced publicly; sampled public API routes are 404 |
| Phase 3 admin portal | Implemented in commit `fa38ed1`; dashboard and member screens use admin API client, with frontend admin role guard and backend admin authorization | Not deployed/evidenced publicly; public host is legacy site and does not expose `/api/v1` |

Phase 3 has no backend approve/reject mutation route in the inspected source; the admin approvals view is read-only. That is an application-scope limitation, not a deployment failure.

## Findings and risk classification

1. **Critical — public release mismatch.** The public host is serving the legacy Jinja site while the repository's current release is a React frontend plus versioned Flask API. Users cannot exercise the Phase 1–3 integration from the public domain.
2. **High — no verified production routing for `/api/v1`.** The repository only proves a local Vite proxy. A production reverse proxy or same-origin server route must be configured and verified.
3. **High — database readiness unknown.** `/api/v1/ready` is absent publicly. The 200 liveness response cannot establish database connectivity, migrations, or data compatibility.
4. **High — authentication and CSRF integration unverified in production.** Source code has session/CSRF protections, but the public host does not expose the CSRF bootstrap or session-status API routes. Cookie flags, allowed origins, and secret configuration used by the deployment remain unverified.
5. **Medium — upload persistence is deployment-sensitive.** The container uses local `app/static/uploads` paths and includes volume-seeding logic. Production persistence and public serving of uploaded assets were not established by the safe GET checks.
6. **Info — Git is healthy.** The Phase 3 commit is already on `origin/main`; the deployment mismatch is downstream of Git synchronization, not an unpushed local commit.

## Recommended next checks (not performed)

1. Identify the actual hosting service and deployment project attached to `digitalclub.kiut.ac.tz`.
2. Deploy the current `main` artifact using the intended production architecture, or configure the host to route the React SPA and `/api/v1/*` to the Flask service.
3. After deployment, verify GET `/healthz`, `/api/v1/health`, `/api/v1/ready`, `/api/v1/auth/csrf`, `/api/v1/me`, and representative public endpoints.
4. With an authorized test account, verify login/session cookies, CSRF bootstrap and one controlled state-changing request in a staging or approved production test path.
5. Confirm production `DATABASE_URL`, migrations, upload persistence, `SECRET_KEY`, cookie security, and allowed origins through the hosting provider's protected configuration—not through source or logs.

## Limitations

- No hosting-provider dashboard or deployment metadata was available in the repository inspection, so the exact deployment project, deployed commit, build command, and deployment timestamp could not be proven.
- No authenticated checks were performed.
- No state-changing production request was made.
- A 404 from the public API paths proves the sampled routes are not exposed at this host; it does not identify whether the cause is an old deployment, a missing reverse-proxy route, a different backend hostname, or an alternate hosting project.

## Change policy compliance

No application, configuration, environment, database, hosting, DNS, or deployment files were changed. No dependency was installed. No commit, push, deploy, reset, clean, stash, or discard operation was performed. The only authorized new file is this report.
