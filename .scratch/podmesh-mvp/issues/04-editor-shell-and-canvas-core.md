# 04: Editor shell + canvas core

**What to build:** A user can open the editor and build a diagram by dragging shapes from the palette onto a pannable, zoomable SVG canvas, moving and deleting them, with the calm Frappe-inspired shell from `design.md` around the canvas. See the MVP spec (`.scratch/podmesh-mvp/spec.md`), PRD §1.8 Flow A, §2.9, `design.md` §4–§8/§10, and US-01/US-02.

**Blocked by:** 01 — Walking skeleton & monorepo foundation, 02 — Canonical model, Mermaid codec & prompt builder

**Status:** ready-for-agent

- [x] Shell layout per `design.md`: 52 px topbar, 224 px collapsible palette, flexible SVG canvas, 280 px collapsible inspector, bottom code panel placeholder, 28 px status bar; canvas is the primary area
- [x] Design tokens only (no hardcoded colors/radii/spacing outside the token source); Inter Variable; Lucide icons; light theme
- [x] Palette: 11 canonical shapes + group container, search filter, drag-to-drop at pointer, click-to-place at viewport center, clear active placement mode cancellable with `Escape`
- [x] Canvas: subtle dot grid, pan (Space+drag, middle mouse, empty drag), zoom 20–350% toward pointer (wheel/pinch/controls), Fit action (`0` + floating controls), empty-state hint
- [x] Node create/move/select/delete; selected node shows accent outline and visible ports; hover state distinct from selection; status bar shows zoom % and selection summary
- [x] Canvas is backed by a Yjs document; scene rendered from the materialized model; ephemeral UI state kept separate from the document model; memoized node rendering with rAF drag updates
- [x] Responsive: full shell ≥1280 px; palette/inspector collapse independently at 1024–1279 px; drawers/sheets below 1024 px
- [x] Icon-only controls have accessible names; base tab order and visible focus rings work
- [ ] E2E: drag 3 shapes onto canvas, move, delete, zoom/pan/fit; visual check matches the design shell
