# 08: Auto layout UI, Mermaid panel, import & export `.mmd`

**What to build:** A user can tidy a diagram with auto layout, see the generated Mermaid source in a read-only code panel, copy or download it as `.mmd`, and import existing Mermaid from a file or pasted text with clear validation errors and warnings — without ever losing work on a failed import. See the MVP spec (`.scratch/podmesh-mvp/spec.md`), PRD US-04, US-05, Flow B, §1.9.2, §1.9.4, §2.6, and `design.md` §4.5.

**Blocked by:** 03 — Auto layout engine, 06 — Connectors, 07 — Groups & containers

**Status:** ready-for-agent

- [ ] Auto layout action (`L` + button) applies the layout engine to the current scene and fits the viewport; positions remain draggable afterward; model/Mermaid unchanged
- [ ] Bottom code panel with `Mermaid` and `Validation` tabs; collapsed by default after onboarding; toggled with `C`; source mirrors the canonical model read-only
- [ ] Mermaid tab has Copy and Download `.mmd` (`diagram.mmd`) with a confirmation toast
- [ ] Validation tab lists parser, serializer, and unsupported-feature messages tied to the affected node or edge
- [ ] Import dialog: upload `.mmd`/`.txt`/`.md` (first `mermaid` block) or paste; Apply parses via lazy-loaded Mermaid 11 in the browser; canonical parser used server-side/API
- [ ] Invalid syntax shows a line-aware error and leaves the canvas/model unchanged; unsupported syntax imports with a yellow warning list and preserves `extras`
- [ ] Valid import rebuilds the model, runs auto layout, and fits the viewport; >1 MB rejected with a clear message; >2,000 nodes / 4,000 edges warning
- [ ] Mermaid tab stays read-only in visual mode; code changes only happen through the Import dialog Apply action
- [ ] E2E: Flow A export/copy/download; import valid; import invalid leaves canvas unchanged; unsupported warning; layout shortcut; round-trip idempotence through the UI
