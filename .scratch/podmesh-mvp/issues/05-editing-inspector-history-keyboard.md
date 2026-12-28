# 05: Editing, inspector, history & keyboard

**What to build:** A user can edit labels inline, inspect and change properties contextually, undo/redo at least 50 steps of any diagram mutation, and operate the editor from the keyboard with multi-select and clipboard actions. See the MVP spec (`.scratch/podmesh-mvp/spec.md`), PRD US-01/US-03, `design.md` §4.4, §7, §9, and PRD §2.4 for `Y.UndoManager`.

**Blocked by:** 04 — Editor shell + canvas core

**Status:** ready-for-agent

- [ ] Double-click a node opens an inline edit overlay at the item; double-click empty canvas creates a node and enters edit mode; `N` creates a node and enters edit mode
- [ ] Inspector shows the Board panel when nothing is selected (direction, canvas settings, hint) and the Node panel when a node is selected (label, shape conversion, classes, advanced fill/border/text styles, separated delete); no empty disabled form
- [ ] Property fields commit on blur or Enter, not on every keystroke; `Escape` cancels edit/selection
- [ ] Undo/redo (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`) via `Y.UndoManager` tracks local origin, covers add/delete/move/label/shape/color/style changes for ≥50 steps; buttons disabled when unavailable
- [ ] Shortcuts: `Delete`/`Backspace`, `Ctrl/Cmd+D` duplicate, `Ctrl/Cmd+A` select all, `Ctrl/Cmd+C`/`V` copy/paste, `Escape`, zoom in/out, fit (`0`), pan (Space+drag / middle mouse); shortcuts do not fire while a text input is focused
- [ ] Multi-select with shared bounding box and count; copy/paste/duplicate operate on the selection
- [ ] Outline view lists nodes and supports keyboard navigation (Tab/arrows), Enter edit, Delete
- [ ] Status bar shows selection type/count and active mode hint; keyboard reachability and focus rings verified
- [ ] E2E: edit label, change shape/style, undo/redo chain, duplicate/copy/paste, multi-select move, keyboard-only outline edit
