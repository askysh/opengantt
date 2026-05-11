# OpenGantt MVP Plan

This repo implements the OpenGantt MVP from the root `plan.md`.

The active scaffold is:

- `apps/web`: Next.js 15 App Router product shell matching the approved Gantt concept.
- `packages/core`: pure TypeScript hierarchy, cycle checking, rollup dates/progress/status, actual dates, and delay calculations.
- `packages/gantt`: headless timeline window math for date virtualization.
- `packages/db`: Drizzle schema starter with Postgres as source of truth.
- `packages/sheets-sync`: Google Sheets canonical tab and row-hash helpers.
- `packages/test-fixtures`: large fixture generator starter for renderer and sync tests.

The original Vite mockup remains in `ganttdraft/` as a visual reference.

## Current baseline status

- Core container nomenclature is now `Gantt` in the active app model. Legacy `Project` aliases remain only for compatibility with older view/module names.
- Workspace-level task type configuration supports arbitrary type keys, labels, colors, unique symbols, milestone/container flags, and allowed parent type rules.
- The Gantt view supports selected-Gantt and global cross-Gantt rendering, task-type filtering, date-range filtering, and zoom levels for day/week/month/quarter/year.
- `packages/db` mirrors deployment intent with `gantts`, `task_type_configs`, task `ganttId`, and text-backed task type keys instead of a fixed Postgres enum.
- VPS/VM prep now includes `PORT`, `start`, Dockerfile, `.dockerignore`, and a docker-compose web service wired to Postgres.
