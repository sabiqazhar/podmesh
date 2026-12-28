# 07: Groups & containers

**What to build:** A tech lead can outline service/domain boundaries with group frames that adopt contained nodes, resize around members, move as a unit, nest, and be deleted without harming their nodes. See the MVP spec (`.scratch/podmesh-mvp/spec.md`), PRD US-03, `design.md` §4.3/§4.4/§6.3, and Lampiran C (nesting and manual resize gaps).

**Blocked by:** 05 — Editing, inspector, history & keyboard

**Status:** ready-for-agent

- [ ] Dragging the container from the palette creates an empty 320×210 group; nodes already inside become members
- [ ] Moving a node into or out of a group frame adds or removes membership; a node belongs to at most one group
- [ ] Group frame auto-resizes around members; an empty group keeps its last position; nested groups render with distinct boundaries and membership stays unambiguous
- [ ] Dragging a group moves all members together; group title editable inline and in the inspector
- [ ] Deleting a group removes only the group frame, keeping nodes and edges
- [ ] Manual resize of a group frame via selection handles works and persists bounds
- [ ] Inspector shows group title, member list, appearance/bounds, and separated delete
- [ ] Group changes participate in undo/redo and round-trip to `subgraph` in Mermaid
- [ ] E2E: create group, drop node in/out, move group, rename, resize, delete group keeps nodes
