# 12: Share links

**What to build:** A board owner can share a diagram via a link as viewer or editor, optionally with expiry and password; recipients use it without an account; viewers are strictly read-only; guest editors can edit as `Guest`; revoking the link cuts access within 5 seconds. See the MVP spec (`.scratch/podmesh-mvp/spec.md`), PRD US-07, §2.7.3, §2.7.4, §2.10, and `design.md` §11 read-only state.

**Blocked by:** 08 — Auto layout UI, Mermaid panel, import & export `.mmd`, 10 — Auth, workspaces, board dashboard & REST CRUD, 11 — Cloud sync & persistence (single-user autosave)

**Status:** ready-for-agent

- [ ] Share dialog: choose role viewer/editor, optional expiry (1/7/30 days), optional password, create/list/copy/revoke links
- [ ] Token is 32 random bytes stored as a SHA-256 hash only; password hashed with argon2; role/expiry/revoked_at persisted; audit log on create/revoke
- [ ] `GET /share/:token` resolves board + role without an account, enforces password, and rejects expired/revoked links with clear messages
- [ ] Web `/share/:token`: password gate; viewer opens the board read-only (pan/zoom, view/copy Mermaid, read-only badge, editing controls hidden/disabled, no mutations accepted by WS); guest editor opens an editable board via WS as `Guest` and edits persist
- [ ] Revoke sets `revoked_at` and emits an in-process revoke event; matching local WS connections close with `4003` immediately (within 5 s); `onAuthenticate` rejects revoked/expired links from SQLite
- [ ] Share link creation/open/revoke analytics events; share attempt rate limits
- [ ] Tests: API share integration against a temp SQLite file (expiry, password, revoke, hash storage), WS viewer rejection + revoke close ≤5 s, Playwright viewer read-only and guest editor flows
