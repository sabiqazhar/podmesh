# 10: Auth, workspaces, board dashboard & REST CRUD

**What to build:** A user can create an account with GitHub/Google/magic link, land in a personal workspace, and manage boards (create, search, rename, open, soft delete, restore from trash) with Free plan limits and a visible upgrade prompt, while all API operations enforce roles, tenant isolation, rate limits, and audit logging. See the MVP spec (`.scratch/podmesh-mvp/spec.md`), PRD US-06, §2.5, §2.8, §2.10, and §1.9.4.

**Blocked by:** 01 — Walking skeleton & monorepo foundation, 02 — Canonical model, Mermaid codec & prompt builder, 03 — Auto layout engine

**Status:** ready-for-agent

- [ ] Sign in via GitHub OAuth, Google OAuth, and email magic link; session cookie `httpOnly`/`Secure`/`SameSite=Lax` lasting 30 days; logout works
- [ ] Signup auto-creates a personal workspace; user can list/switch workspaces; Free plan max 1 workspace
- [ ] Dashboard lists boards with title, thumbnail (when available), `updated_at`, and title search; create board, open editor, inline rename with dirty indicator
- [ ] Free plan max 3 active (non-deleted) boards per workspace; hitting workspace or board limit shows an upgrade dialog, not a silent error
- [ ] Board delete soft-deletes for 30 days; trash view lists deleted boards; restore endpoint restores; daily in-process scheduled job permanently purges boards older than 30 days
- [ ] REST endpoints per MVP contract: `/me`, auth routes, workspaces, boards list/create/get/patch/delete/restore/import/export, share-links (stub or implemented later), `/share/:token`; error envelope `{ error: { code, message, details? } }`; cursor pagination; optimistic concurrency on PATCH
- [ ] `GET /boards/:id/export?format=mmd|prompt|json` and `POST /boards/:id/import` use shared model functions
- [ ] Auth rate limit 10/min per IP; general rate limits; audit logs for login/delete/restore; IDOR tests prove cross-workspace access is denied
- [ ] Tests: API integration against a real SQLite temp file (WAL mode, no testcontainers); Playwright sign-in + dashboard + limits + trash/restore
