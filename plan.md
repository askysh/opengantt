# OpenGantt MVP — Implementation Plan

## Context

You want OpenGantt: an open-source, multi-level Gantt + portfolio rollup tool with Google Sheets as a sync surface. A Vite + React 19 mockup exists in [ganttdraft/](ganttdraft/) — good visual DNA (Tailwind 4 themes, Framer Motion, 80px-per-day DOM grid, edit panel, filter bar) but two-level only, no virtualization, no backend, no persistence ([App.tsx:41-68](ganttdraft/src/App.tsx) rollup, [GanttTimeline.tsx](ganttdraft/src/components/GanttTimeline.tsx) renderer). We replatform onto Bun + Next.js, keep Postgres as source of truth, treat Sheets as a 2-way sync surface, and rebuild the timeline so it stays smooth at 10k tasks. An older plan you wrote already nails the data model and sync semantics — this plan adopts it and adds the mockup-port detail and perf gates.

## Decisions (locked)

- **Stack:** Bun + Next.js 15 App Router, single TS codebase
- **Persistence:** **Postgres is canonical**, 2-way Google Sheets sync (DB rev + row hash)
- **Hierarchy:** N-level (`tasks.parentId` recursive, materialized `path` + `depth`)
- **Visual target:** approved concept image at `/Users/mamac/.codex/generated_images/019e1228-cf98-70e2-ae4e-f606be082352/ig_03ac8d9cbad87eb0016a008ffa5ef081919c76b602cb9e62cf.png`
- **License:** TBD before public release; README notes "License TBD"

## Repo layout (Bun workspaces)

```
opengantt/
├─ apps/web/                 Next.js app, app shell, route handlers, server actions
├─ packages/core/            Pure TS: hierarchy, rollups, scheduling, validation
├─ packages/gantt/           Headless Gantt engine (virtualization, canvas/SVG renderer, hit-testing)
├─ packages/db/              Drizzle schema, migrations, query helpers, seed
├─ packages/sheets-sync/     Google OAuth + Sheets adapter + diff/merge + conflict queue
├─ packages/test-fixtures/   10k-task portfolio fixtures, mock Sheets payloads
├─ docs/plans/               Plan + architecture docs
└─ ganttdraft/               Read-only visual reference (do NOT port its single-component state model)
```

## Data model (build full schema now, expose UI in phases)

- `users`, `workspaces`, `projects`, `portfolios`
- `tasks` — `id`, `projectId`, `parentId`, `path`, `depth`, `sortOrder`, `wbsCode`, `name`, `taskType`, `startDate`, `endDate`, `durationMinutes`, `progress`, `status`, `priority`, `ownerId`, `calendarId`, `color`, `isMilestone`, timestamps, `revision`
- `dependencies` — predecessor/successor, type `FS|SS|FF|SF`, lag
- `resources`, `assignments`, `calendars`, `calendarExceptions`
- `baselines`, `baselineTasks`
- `risks`, `issues`, `costItems`, `budgets`
- `customFields`, `customFieldValues`
- `savedViews`, `reports`, `dashboardWidgets`
- `sheetConnections`, `sheetMappings`, `syncJobs`, `syncEvents`, `syncConflicts`

## Rollup rules (in `packages/core`, pure + tested)

- Parent `startDate` = min(descendant.start), `endDate` = max(descendant.end)
- Parent `progress` = work-weighted average, fallback to duration-weighted
- Parent `status` precedence: blocked/at-risk → in-progress → planned → done
- Portfolio dashboards aggregate progress, schedule health, budget, overdue, resource load, critical-path risk
- Persisted as cached projections on `tasks` (`rollupStart`, `rollupEnd`, `rollupProgress`, `rollupStatus`); recomputed on mutation via core functions, not DB triggers (keeps logic testable)

## Gantt renderer — target 10k tasks at 60fps

The mockup's all-DOM, every-task-rendered approach in [GanttTimeline.tsx:123-250](ganttdraft/src/components/GanttTimeline.tsx) does NOT scale. Replace with:

1. **Single shared scroll model** between sidebar table and timeline (mockup already does this — preserve).
2. **Vertical virtualization** via `@tanstack/react-virtual`, fixed row height v1 (28px detailed, 40px combined — same as mockup constants).
3. **Horizontal date-window virtualization** — derive visible date range from scroll-x; only emit headers/grid/bars whose range intersects.
4. **DOM for table cells** (editable, accessible). **SVG overlay for bars, dependencies, milestones, today marker** v1; switch the bar layer to **Canvas 2D** if SVG profiles dirty at 10k visible (it usually does past ~2k nodes). Canvas/WebGL upgrade is a feature flag, not v1.
5. **Viewport state** = `{ pxPerDay, originDate }` — cell width is derived; pan/zoom updates this and the renderer reflows. Zoom levels: day / week / month / quarter / year.
6. **Interactions** (drag-move, edge-resize, dep-draw) commit to React state on `pointerup` only; preview via RAF on the overlay layer to stay 60fps.
7. **Rollup bars** for parent rows generalize the mockup's bracket style ([GanttTimeline.tsx:181-202](ganttdraft/src/components/GanttTimeline.tsx)) to N levels.
8. **Animations:** Framer Motion stays for panel + row expand/collapse; bars do NOT use Framer (their motion goes through the canvas/SVG tween).

**Perf gates (CI):** P95 frame time <16ms during pan at 1k visible bars; <33ms at 10k; visible-DOM-node cap enforced. Regression >10% fails CI.

## Google Sheets sync — Postgres-canonical, 2-way

- One connected spreadsheet per workspace; auto-provisioned on connect.
- **Canonical tabs** (editable both sides): `Tasks`, `Dependencies`, `Resources`, `Assignments`, `Risks`, `Costs`, `Baselines`. **Hidden `_OpenGanttMeta`** stores per-row `recordId`, `recordType`, `revision`, `hash`, `lastSyncedAt`.
- **Report tabs** are publish-only projections of saved views.
- **Push:** debounced (2s) batched `values.batchUpdate` on local writes; exponential backoff on quota errors.
- **Pull:** Apps Script `onEdit` webhook → our endpoint; polling fallback every 60s for users who skip Apps Script setup.
- **Conflict detection:** if DB `revision` advanced AND sheet row `hash` changed since `lastSyncedAt`, write a `syncConflict` row, never overwrite silently.
- **Conflict UI:** field-level diff, "keep OpenGantt" / "accept Sheet" actions.
- **Auth:** NextAuth Google provider, scopes `spreadsheets` + `drive.file`.

## API surface

Server actions for in-UI mutations; route handlers for OAuth + sync:

- `GET /api/projects`, `POST /api/projects`
- `GET /api/projects/:id/tasks`
- `POST /api/tasks`, `PATCH /api/tasks/:id`, `DELETE /api/tasks/:id`
- `POST /api/dependencies`, `PATCH /api/dependencies/:id`
- `GET /api/reports/:id`
- `GET /api/google/oauth/start`, `GET /api/google/oauth/callback`
- `POST /api/sheets/:connectionId/sync`
- `GET /api/sync/conflicts`, `POST /api/sync/conflicts/:id/resolve`

## Mockup → new home

| Mockup file | Target |
|---|---|
| [src/types.ts](ganttdraft/src/types.ts) | reference; superseded by `packages/db` Drizzle schema + `packages/core` types |
| [src/components/GanttTimeline.tsx](ganttdraft/src/components/GanttTimeline.tsx) | reference only — replaced by `packages/gantt` virtualized renderer |
| [src/components/SidebarTable.tsx](ganttdraft/src/components/SidebarTable.tsx) | `apps/web/components/SidebarTable.tsx`, virtualized |
| [src/components/TopBar.tsx](ganttdraft/src/components/TopBar.tsx), [FilterBar.tsx](ganttdraft/src/components/FilterBar.tsx), [EditPanel.tsx](ganttdraft/src/components/EditPanel.tsx), [ExportModal.tsx](ganttdraft/src/components/ExportModal.tsx), [LandingPage.tsx](ganttdraft/src/components/LandingPage.tsx) | port to `apps/web/components/` |
| [src/App.tsx:41-68](ganttdraft/src/App.tsx) rollup `useEffect` | `packages/core/src/rollup.ts` (recursive, tested) |
| [src/index.css](ganttdraft/src/index.css), color palettes ([App.tsx](ganttdraft/src/App.tsx)) | `apps/web/styles/themes.ts` |
| `GEMINI_API_KEY` in [.env.example](ganttdraft/.env.example) | dropped from v1 (AI assist deferred) |

## Milestones (agent workflow)

Sequential, with review gates. Controller (me, this thread) owns plan + integration; per-milestone focused worker sessions; parallel only for read-only exploration or clearly disjoint packages after scaffold is stable.

1. **Bootstrap** — copy plan to `docs/plans/open-gantt-mvp.md` and `claude_opengantt_plan.md`; Bun workspace, `apps/web` Next 15, packages, Tailwind 4, Biome, Vitest, Playwright, Docker Compose Postgres, `.env.example`, GitHub Actions CI.
2. **`packages/core`** — task tree normalization, cycle prevention, N-level rollups, dependency validation, scheduling math; full unit tests.
3. **`packages/db`** — Drizzle schema, migrations, seed; 10k-task fixture loader in `packages/test-fixtures`.
4. **App shell** — workspace rail, top command bar, virtualized task table, timeline placeholder, inspector, bottom rollup dashboard. Match the approved concept image.
5. **CRUD + hierarchy** — task CRUD, hierarchy edit, expand/collapse, grouping/filtering, saved views, report queries.
6. **`packages/gantt` perf layer** — virtual rows + date window, zoom, dependency overlay, milestones, today marker, perf bench against 10k fixture, CI gate.
7. **Google OAuth + connection** — NextAuth Google, single-user owner, store sheet connection.
8. **Sheets sync engine** — autosync worker, canonical tab provisioning, push/pull, conflict detection, resolution UI, report-tab publish.
9. **Docs + OSS-readiness** — README, local setup, architecture, sync model, contributing, license-decision note.

## Testing

- **Unit (`packages/core`):** N-level rollups, cycle prevention, progress/status rules, dependency lag validation, custom-field typing.
- **DB:** migrations, constraints, seed fixture, same-project parent/dependency enforcement.
- **Renderer:** 10k-task fixture, visible-DOM-node cap, scroll alignment, zoom alignment, milestone/dependency positioning.
- **Sync:** create spreadsheet tabs, batch push, pull edits, revision/hash conflict, retry/backoff, report-tab publish; property-based round-trip tests via `fast-check`.
- **E2E (Playwright):** create project → nested tasks → assign resource/cost/risk → rollup dashboard → connect mocked Sheets → resolve conflict.

## Verification (end-to-end)

- `bun install && bun dev` boots the app on a fresh clone with Postgres via `docker compose up`.
- Loading the 10k seed fixture: task table virtualizes (DOM count <200 visible), Gantt pan stays >55fps, zoom day↔year is jitter-free.
- Connecting a real Google Sheet provisions canonical tabs; an edit in either surface propagates within ~5s; a same-row simultaneous edit appears in the conflict inbox.
- All `packages/core` rollup invariants hold under `fast-check` (random tree mutation → recompute → invariants).

## Deferred (not v1)

- Real-time multi-user cursors / CRDT — Sheets gives async collab.
- Mobile gestures — desktop-first.
- AI assist (the mockup's Gemini key) — out of scope.
- Public license selection — TBD before announce; do not publish OSS until chosen.

## References

- Next.js App Router: https://nextjs.org/docs/app
- Bun: https://bun.sh/docs
- Drizzle: https://orm.drizzle.team/docs/sql-schema-declaration
- TanStack Virtual: https://tanstack.com/virtual/latest/docs
- Sheets API limits + batch: https://developers.google.com/workspace/sheets/api/limits
- Google OAuth web server flow: https://developers.google.com/identity/protocols/oauth2/web-server
