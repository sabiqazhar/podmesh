# Local setup

Podmesh is a Bun + Turborepo monorepo. The MVP runs as a single server process with SQLite, so local development needs no Docker, Postgres, or Redis.

## Requirements

- Bun 1.5+
- Node 24 (see `.node-version`; `mise install` or `nvm use` works)

## Commands

```bash
bun install
bun dev          # web on http://localhost:5173, server on http://localhost:3001
bun run test
bun run typecheck
bun run lint
bun run format:check
bun run build
```

Check the server health:

```bash
curl http://localhost:3001/healthz
```

## Layout

- `apps/web` — React 19 + Vite editor shell with a local-first vault prototype (folders, board files, session tabs, quick switcher, trash) stored in browser localStorage; canvas editing lands in ticket 04
- `apps/server` — Fastify REST API and placeholder `/sync` endpoint (Hocuspocus sync and the in-process scheduler land in later tickets)
- `packages/model` — canonical model and Mermaid codec (ticket 02)
- `packages/ui` — design tokens (`tokens.css`) and shared UI
- `packages/client` — client-side sync/platform adapter scaffold (wired to Hocuspocus in ticket 11)
- `packages/config` — shared tsconfig, ESLint, and Prettier config

## Database

SQLite is created automatically at `apps/server/data/podmesh.db` in WAL mode. Override the path with `DATABASE_PATH` (see `.env.example`). Drizzle migrations live in `apps/server/drizzle`, are generated with `bun run --cwd apps/server db:generate`, and are applied automatically when the server starts.

## Docker

Docker is not required for development. The production image (server + Litestream) is added in the release ticket.
