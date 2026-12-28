# 13: MVP hardening & release gate

**What to build:** The MVP is release-ready: secure by default, observable, accessible, localized, performant within budgets, and proven by E2E, visual, load, and restart tests plus a successful Litestream restore drill, with CI green and deploy/runbook docs in place. See the MVP spec (`.scratch/podmesh-mvp/spec.md`), PRD §1.10, §2.7.10, §2.10–§2.12, Lampiran B, and `design.md` §11–§12.

**Blocked by:** 09 — Agent prompt export, 12 — Share links

**Status:** ready-for-agent

- [ ] Strict CSP `default-src 'self'`; labels rendered as SVG text/textContent (no `innerHTML`); XSS label test suite and IDOR suite in CI
- [ ] pino JSON logs with `request_id`/`conn_id`; OTel spans for API and WS connect/persist (no tokens logged); Sentry client + server; Prometheus metrics per spec; 4 dashboards + alerts configured (error rate > 1% for 5 min, persist failures > 0, WS reconnect spike > 20%/min, disk space > 80%, API p95 > 500 ms)
- [ ] Analytics events emitted: `board_created`, `node_added`, `edge_added`, `group_created`, `layout_applied`, `code_applied`, `export_clicked{format}`, `prompt_copied`, `share_link_created`, `share_link_opened`
- [ ] i18n dictionaries for Indonesian and English; UI strings translated; code/identifiers untranslated
- [ ] WCAG 2.1 AA: axe-core 0 serious violations on main pages; keyboard navigation, visible focus, Outline view verified; status cues are not color-only
- [ ] Playwright E2E covers Flow A, Flow B (valid/invalid/unsupported), undo/redo, groups, auto layout, auth/dashboard/trash/limit, share viewer/editor/revoke; visual regression screenshots for the 7 `design.md` §11 states
- [ ] Performance budgets verified: 500 nodes/750 edges ≥50 fps drag; 2,000 nodes ≥30 fps; initial bundle <250 KB gzip; Mermaid lazy-loaded; memory <250 MB
- [ ] Load/restart test: 50 concurrent WS clients, 50 updates/s aggregate, persist p95 within budget; process kill/restart recovery and reconnect storm lose no acknowledged update
- [ ] Litestream WAL replication to R2 enabled + one documented restore drill (RPO ≤5 min, RTO ≤1 h); status page + one-page incident runbook; production Dockerfile (server + Litestream) and single-node deploy pipeline (staging/production) with `/healthz` gate and startup migrations
- [ ] Scale-out trigger to Postgres/Turso and deferred GA targets (99.9% availability, multi-instance, 300 WS/instance) recorded in docs
- [ ] `bun run test` green from a clean checkout; short docs note per MVP feature; Lampiran B checklist satisfied for in-scope items
