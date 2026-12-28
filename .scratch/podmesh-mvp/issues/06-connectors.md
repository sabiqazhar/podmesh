# 06: Connectors

**What to build:** An engineer can connect two shapes by dragging from a port, label the connection, choose arrow ends and stroke style, select/swap/delete the edge, and see it follow nodes as they move. See the MVP spec (`.scratch/podmesh-mvp/spec.md`), PRD US-02, §1.9.1, `design.md` §4.3/§4.4/§6.2, and `design.md` §7.

**Blocked by:** 05 — Editing, inspector, history & keyboard

**Status:** ready-for-agent

- [ ] Hovering or selecting a node shows 4 ports (top, right, bottom, left); dragging from a port shows a live preview and highlights valid targets; dropping on empty space cancels
- [ ] Dropping on another node creates an edge; the edge renders with predictable smooth routing, a clear arrowhead, and a label at the curve midpoint with a legibility halo
- [ ] Edge label editable inline and via the inspector; 3 arrow ends (arrow, open line, double arrow) and 3 strokes (solid, dotted, thick) selectable
- [ ] Edge selection highlights endpoints/stroke; inspector shows label, arrow, stroke, swap direction, and separated delete; swap reverses `from`/`to`
- [ ] Edges re-route automatically on node move and group move; edge style changes appear in the canonical model/Mermaid output
- [ ] All edge mutations participate in undo/redo and multi-select delete
- [ ] E2E: drag port-to-node, label edge, change arrow/stroke, swap, delete, move node and confirm re-route
