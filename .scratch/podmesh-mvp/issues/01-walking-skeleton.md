# 01: Walking skeleton & monorepo foundation

**What to build:** From a clean checkout, a developer can start the full local stack with one command and run the test suite with one command, while CI runs typecheck, lint, tests, and build on every PR. The workspace contains the web app, a single server process (Fastify REST + Hocuspocus `/sync` + in-process scheduler), and shared packages (model, ui, client, config) with strict TypeScript, Zod at runtime boundaries, shared design tokens defined as semantic CSS variables, and a `/healthz` endpoint proving SQLite access and disk health. Local dev requires no external services: the SQLite file is created automatically (better-sqlite3, WAL mode). A placeholder web page renders using the design tokens. See the MVP spec (`.scratch/podmesh-mvp/spec.md`), PRD §2.3, §2.11, and `design.md` §3/§10.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] bun workspaces + Turborepo with `web` and `server` apps plus `model`, `ui`, `client`, and `config` packages (PRD's api/realtime/worker merged into `server`)
- [x] TypeScript strict (including `noUncheckedIndexedAccess`) with shared tsconfig, ESLint, and Prettier config
- [x] SQLite database via `better-sqlite3` + Drizzle (WAL mode, `busy_timeout`, foreign keys on) created automatically; drizzle-kit migrations wired; env template documents required variables without secrets
- [x] `server` exposes `/healthz` reporting SQLite and disk status; placeholder `/sync` endpoint exists
- [x] Local dev runs with `bun install` + `bun dev` (web + server); Docker is not required for development (production image only)
- [x] Web app renders a placeholder shell using the design tokens (surface/ink/outline/accent/status, radii, spacing, Inter Variable, Lucide icons)
- [x] Vitest configured with at least one passing test per package/app; `bun run test` is green from a clean checkout with no external services
- [x] GitHub Actions CI uses Bun (`oven-sh/setup-bun`) and runs typecheck, lint, unit tests, and build on every PR
- [x] Short `docs/` note explains local setup and commands
