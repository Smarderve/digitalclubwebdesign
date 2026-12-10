# AGENTS.md — KIUT Digital Club shared instructions

Canonical instructions for every AI coding agent working on this repository:
**Freebuff, OpenAI Codex, Claude Code, OpenCode.**

Read this file before doing anything. `CLAUDE.md` and `FREEBUFF.md` exist only to
point here; this file is the single source of truth for agent behaviour.

The repository is the memory. Do not rely on a previous conversation, and do not
treat another agent's summary as proof that work is finished. Inspect the code.

---

## 1. Project identity

**KIUT Digital Club** — the student-led technology community at Kampala
International University in Tanzania (KIUT).

The product is a public club website plus authenticated member and administrator
dashboards:

- Public pages: club identity, leadership, projects, topics, learning, events,
  news, gallery, members, elections, contact, verification.
- Member dashboard: profile, digital ID, learning/LMS, projects, rewards,
  competitions, rankings, notifications, elections.
- Admin dashboard: members, programmes, content, finance, rewards, messaging,
  learning administration.
- Public demo dashboards exist at `/preview/member` and `/preview/admin`.

## 2. Repository location and layout

Repository root:

```
C:\Users\Smarderve\Desktop\Projects\Digital Club
```

This is the parent Git repository (`Smarderve/digitalclubwebdesign`). It is the
only repository. Do not work outside it unless explicitly authorised.

```
Digital Club/
├── AGENTS.md                  ← this file (canonical agent instructions)
├── CLAUDE.md                  ← Claude Code pointer
├── FREEBUFF.md                ← Freebuff pointer
├── docs/                      ← shared project memory (see §3)
├── new-website-design/        ← React SPA (the redesign; primary frontend)
├── current-website/DIgital-Club/  ← Flask backend + legacy Jinja site
├── local-dev/                 ← local runbook and test scripts
└── *.md                       ← historical audits and integration documents
```

`current-website/DIgital-Club` is **not** a nested repository and not a
submodule. It is plain tracked content inside the parent repository. Do not
`git init` it, and do not treat it as the parent project.

## 3. Read before working

In this order:

1. `AGENTS.md` (this file).
2. `docs/PROJECT_STATE.md` — current verified state and next task.
3. `docs/ARCHITECTURE.md` — how the system actually works.
4. `docs/DESIGN_SYSTEM.md` — approved design requirements.
5. `docs/WORK_QUEUE.md` — task status and file ownership.
6. `docs/DECISIONS.md` — decisions that must not be silently changed.
7. `docs/CHANGELOG.md` — what changed recently and how it was verified.
8. Relevant source files, then `git status` and `git diff`.

If documentation and code disagree, investigate and reconcile. **Code is
authoritative for current technical state; approved design decisions are
authoritative for intended behaviour.** Never silently pick one.

## 4. Non-negotiable requirements

### Brand identity

The only approved interface colours are:

| Colour | Hex | RGB |
|---|---|---|
| KIUT Green | `#06AC6A` | `6, 172, 106` |
| Digital Club Blue | `#13A9E3` | `19, 169, 227` |
| White | `#FFFFFF` | `255, 255, 255` |

- Genuine photographs keep their natural colours.
- Green and blue must both have meaningful presence in backgrounds, typography,
  SVGs and accents. White is for contrast and breathing room, **not** the
  automatic background for every section.
- No other interface colour is approved. Do not introduce new hues, gradients
  or legacy palette values.

### Design direction

Premium, professional, corporate/editorial. Avoid generic AI-generated design:
no decorative eyebrow labels, excessive underlines, floating icons, number
badges, blobs, kindergarten illustrations, dashboard-styled public pages,
gratuitous gradients, excessive cards, repetitive captions, or repeated section
layouts. Do not confuse "premium" with "more decoration".

### Navbar

The public site uses a **floating navigation element** — an independently
positioned pill, not a full-width rectangular block. Preserve it. Confirm the
reference implementation before changing its geometry (see `docs/DECISIONS.md`).

### Motion and SVG

The site uses one coherent motion language:

- Scroll-driven: reveals, progressive path drawing, reversible line extension,
  masked image reveals, scroll-responsive elements.
- Continuous: flowing dashes, travelling points, slow rotation, subtle geometric
  movement.
- SVG compositions are part of the layout on every page and major section, not
  a homepage-only decoration.
- Motion must pause off-screen, respect reduced-motion preferences, and never
  hide content when JavaScript fails.

### Leadership

The Leadership page uses an authentic club group photograph, not an AI-generated
image presented as members. The roster is exactly the 13 supplied leaders. Do not
invent biographies, qualifications or responsibilities. Temporary sample
portraits must stay clearly labelled as placeholders.

## 5. Coding conventions

- React 18 function components, TypeScript, `strict: true`.
- Use Tailwind classes backed by the design tokens in `src/index.css` and
  `tailwind.config.ts`. Prefer `bg-surface`, `bg-canvas`, `text-ink-*`,
  `brand-*`, `blue-*` over raw hex or arbitrary colours.
- Reuse shared primitives (`components/ui`, `components/site/primitives.tsx`,
  `components/site/ornaments.tsx`) before adding new ones.
- Routing lives in `src/App.tsx`. Do not create parallel route tables.
- Data access goes through the `lib/*Api.ts` modules and their envelopes. Do not
  read identity from `localStorage`; the session comes from `/api/v1/me`.
- Keep accessibility: semantic elements, visible focus, labelled controls,
  `aria-hidden` on decorative SVG, and reduced-motion parity.
- No new runtime dependency without an entry in `docs/DECISIONS.md`.
- Match the existing prose style in comments and docs: factual, sentence case,
  no marketing filler.

## 6. Git safety

- Start every task with read-only `git status`, `git diff` and recent history.
- Never reset, clean, stash, checkout or overwrite unrelated work.
- Never stage unrelated files. Stage only the files belonging to your task.
- Preserve untracked files; they are not disposable by default.
- Do not commit build artifacts or caches (`.vite/`, `dist/`, logs). Note that
  `new-website-design/tsconfig.tsbuildinfo` is currently tracked by history; do
  not let a build silently add unrelated noise to your commit.
- **Do not push or deploy without explicit owner authorisation.**
- One logical task per commit. Report the commit hash when done.

## 7. Implementation and verification

Before declaring work complete:

- `cd new-website-design && npm run typecheck`
- `cd new-website-design && npm run build` (when the task affects the bundle)
- Run the backend test suites when the task touches the API
  (`LOCAL_DEVELOPMENT.md` §7 lists them).
- Check the affected pages at mobile (~390 px), tablet (~768 px) and desktop
  (~1440 px).
- Check `prefers-reduced-motion: reduce` for any motion change.
- Confirm no unapproved colour was introduced and no unrelated file changed.

If a check cannot be run, say so explicitly and why. Do not claim verification
you did not perform.

## 8. Ownership and handoff

`docs/WORK_QUEUE.md` is the ownership record. Before editing:

1. Find your task and check its status and assigned agent.
2. If another agent owns it or the files are marked in progress, stop and
   coordinate instead of editing the same files.
3. Mark the task `In progress`, set the agent name, and list the files you will
   touch.
4. When finished or handing over, update status, report unfinished changes, and
   release ownership.

Never assume another agent's uncommitted changes are disposable. Preserve them.
Do not create locking services; the task table is sufficient.

## 9. Documentation duties

After verified work:

- Update `docs/PROJECT_STATE.md` if the implementation state changed.
- Update `docs/WORK_QUEUE.md` status and ownership.
- Record durable choices in `docs/DECISIONS.md`.
- Add an entry to `docs/CHANGELOG.md` with date, agent, task, summary, files,
  verification and commit hash.
- Do not duplicate the same content across documents. Link instead.
- Do not fabricate history, dates, verification or previous agent activity.

## 10. Definition of done

A task is done only when the implementation is verified, the shared docs are
updated, the changed files are reported, and the commit contains only that
task's work. Pushing and deployment require explicit permission.
