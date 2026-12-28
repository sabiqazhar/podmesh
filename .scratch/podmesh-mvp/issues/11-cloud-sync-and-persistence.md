# 11: Cloud sync & persistence (single-user autosave)

**What to build:** A signed-in user's edits are saved automatically to their board in the cloud within ~2 seconds, survive reload, show clear save state in the topbar, and recover transparently from disconnects and server restarts without losing acknowledged updates. See the MVP spec (`.scratch/podmesh-mvp/spec.md`), PRD US-06, §2.4, §2.7, §2.9, and §2.15's sync foundation notes.

**Blocked by:** 04 — Editor shell + canvas core, 10 — Auth, workspaces, board dashboard & REST CRUD

**Status:** ready-for-agent

- [ ] `POST /boards/:id/ws-token` issues a 5-min JWT (`sub`, `bid`, `role`, `sid`, `jti`, `iat`, `exp`, `typ`) from the session cookie; server `/sync` requires the `Auth` frame first and closes `4001` on timeout/invalid token
- [ ] Hocuspocus 3 + Yjs binary sync handshake (SyncStep1/2) loads existing board state from SQLite and applies local changes; owner/editor/viewer role checks enforced; repeated viewer writes close the connection
- [ ] Persist pipeline: debounce 2 s, force flush every 30 s while dirty, flush on last disconnect and graceful shutdown (≤10 s); single `better-sqlite3` transaction (WAL, `BEGIN IMMEDIATE`) updates `yjs_state`, Mermaid projection, `version++`, `updated_at`; retries 200 ms → 1 s → 5 s on `SQLITE_BUSY`/I/O errors
- [ ] Room manager: single-flight load from SQLite, LRU 500 rooms / 5 min idle, evict only after successful persist, load timeout 5 s → `1013`, missing board → `4004`; no Redis handoff
- [ ] Limits and close codes: frame 256 KB (`4009`), 50 updates/s burst 100 (`4008`), 5 MB document (`4010` + `limit_warning`), 50 connections/room (`1013`), heartbeat ping 25 s/timeout 60 s, outbound buffer 1 MB >2 s (`1013`), backpressure priority Sync/Update > control
- [ ] Single process: in-process event bus delivers control events (`revoked`, `role_changed`, `board_deleted`, `board_renamed`, `limit_warning`) to local connections; SQLite write failure keeps rooms dirty and retries while reads continue under WAL; graceful shutdown flushes dirty rooms; restart re-syncs from SQLite with no acknowledged update lost
- [ ] Web client connects the provider, reconnects with exponential backoff + jitter and a fresh ws-token, resets on synced, and does not retry final close codes; topbar shows `Saved`/`Saving…`/`Unsaved changes`/`Offline`; reload restores the exact diagram
- [ ] Thumbnail generated on idle as `{svg}` ≤4 KB stored on the board; board list shows it
- [ ] Tests: sync integration (2 Hocuspocus clients + temp SQLite file), persist debounce/version, close codes, reconnect, SQLite write-failure dirty retention, process restart recovery; E2E edit → reload → same diagram
