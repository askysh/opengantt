# OpenGantt — Milestone Roadmap

Last updated: 2026-05-11

This file is the source of truth for what's shipped, what's next, and what's deferred. The full architectural vision lives in [/plan.md](../../plan.md).

## M1 — Auth, DB foundation, onboarding · **shipped today**

- WorkOS AuthKit for sign-in / sign-up. 1M MAU free tier with a capacity guard that prevents new signups once we approach `WORKOS_MAU_SOFT_CAP` (default 950k). Counter backed by Vercel KV in prod, `apps/web/.data/usage.json` in dev. Increments on the WorkOS `user.created` webhook.
- Full Postgres schema (28 tables) covering the whole product vision — users, workspaces, gantts, tasks, dependencies, resources, risks, assignments, calendars, baselines, custom fields, saved views, sheet-sync, sync jobs/events/conflicts. Drizzle ORM + `postgres-js` driver. `bun --filter @opengantt/db migrate` is the apply command.
- 3-step onboarding (workspace name → theme → sample data) that creates the user, workspace, workspace member, task type configs, and (optional) sample portfolio inside Postgres.
- Account menu with avatar/name/email/sign-out replaces the static `AK` placeholder.
- Topbar notification + help icons gain real popovers. The "Connect Sheet" button is no longer a lying toast — clicking it opens a modal explaining Sheets sync ships in M2 and links here.
- Per-user `localStorage` namespacing so two accounts on the same browser don't collide while the store migration is in flight.

**Still on localStorage (acknowledged technical debt):** the client store. M1.5 below moves it onto Postgres.

## M1.5 — Move client store onto Postgres · **next**

The full client reducer in [apps/web/lib/store.tsx](../../apps/web/lib/store.tsx) currently persists to localStorage. M1.5 converts ~20 mutations into Server Actions backed by the schema we already shipped in M1:

| Reducer action | Server Action |
| --- | --- |
| `createGantt` / `updateGantt` / `deleteGantt` | `actions.gantts.{create,update,delete}` |
| `addTask` / `updateTask` / `deleteTask` / `moveTaskOrder` / `indentTask` / `outdentTask` | `actions.tasks.*` |
| `addDependency` / `deleteDependency` | `actions.dependencies.*` |
| `addResource` / `updateResource` / `deleteResource` | `actions.resources.*` |
| `addRisk` / `updateRisk` / `deleteRisk` | `actions.risks.*` |
| `addTaskType` / `updateTaskType` / `deleteTaskType` | `actions.taskTypes.*` |
| `setThemeMode` | `actions.users.setTheme` (mirrors to `users.themePreference`) |

- New `apps/web/lib/server/loaders.ts` exports `getWorkspaceSnapshot(userId)` which the server component in [apps/web/app/page.tsx](../../apps/web/app/page.tsx) reads and passes as initial state.
- The client reducer stays for snappy UI; persistence becomes a 300ms-debounced `useTransition` wrapping the matching Server Action.
- Rollups (start/end/progress/status) computed on the server in the mutation handler and persisted to the `rollup*` columns we shipped in M1.

Exit criteria: localStorage usage disappears from `lib/store.tsx`. Two browser sessions on different machines see the same workspace.

## M2 — Google Sheets 2-way sync

- WorkOS-mediated Google OAuth (`spreadsheets` + `drive.file` scopes).
- Auto-provision one spreadsheet per workspace with canonical tabs: `Tasks`, `Dependencies`, `Resources`, `Assignments`, `Risks`, `Costs`, `Baselines`, hidden `_OpenGanttMeta` for `revision`/`hash`/`lastSyncedAt`.
- Push: 2-second debounced `values.batchUpdate` on local writes; exponential backoff on quota errors. Persisted as `sync_jobs` rows.
- Pull: Apps Script `onEdit` hook posts to `/api/sheets/webhook`; 60-second polling fallback for users who skip Apps Script.
- Conflict detection: when both DB `revision` and sheet row `hash` changed since `lastSyncedAt`, write a `sync_conflicts` row instead of overwriting. UI inbox lists pending conflicts with field-level diff + keep-OpenGantt / accept-Sheet actions.

The Topbar "Connect Sheet" button and the modal in [apps/web/components/WorkspaceShell.tsx](../../apps/web/components/WorkspaceShell.tsx) become real OAuth entrypoints when M2 lands.

## M3 — Server-rendered, virtualized Gantt

- Replace the all-DOM render in the existing `GanttView` with a hybrid renderer: DOM table for editable cells, SVG overlay for bars/dependencies/milestones (canvas fallback flagged for >2k visible nodes).
- `@tanstack/react-virtual` for vertical virtualization (fixed row height v1 — 28px detailed, 40px combined).
- Horizontal date-window virtualization derived from scroll-x.
- Shared scroll model between sidebar and timeline.
- Single source of truth viewport state: `{ pxPerDay, originDate }`.

## M4 — CI perf gates

- Playwright + tracing benchmark suite.
- Targets: P95 frame time <16ms @ 1k visible bars during pan, <33ms @ 10k.
- Regression >10% fails CI. Visible DOM node cap enforced via a count assertion.

## M5 — Multi-user polish

- Workspace invites by email (uses WorkOS Organizations).
- Roles: `owner` / `editor` / `viewer` enforced at the server-action layer.
- Presence cursors via Postgres `LISTEN/NOTIFY` over an SSE endpoint.

## Out of scope (deferred indefinitely from `plan.md`)

- DHTMLX integration, full Sprint DocType, visual template editor, ERPNext Project/Task linkage, step-level dependencies, optimistic Gantt rollback (covered by server-action error toasts in M1.5), custom Vue CRUD, mobile-native Gantt.
