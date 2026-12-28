# Podmesh — Design System

> **Direction:** Frappe-inspired, calm, compact, and functional.  
> **Status:** Initial implementation guide for the MVP.  
> **Scope:** Editor experience first. Authentication, billing, team administration, and realtime collaboration are intentionally out of scope for the first UI pass.

## 1. Design intent

Podmesh should feel like a focused engineering tool, not a playful sketching toy and not a marketing website.

The visual direction takes cues from Frappe's Espresso design system and Frappe UI:

- Neutral, monochrome foundations. Color is reserved for meaning and emphasis.
- Compact information density suitable for long working sessions.
- Clear hierarchy through spacing, typography, borders, and subtle elevation rather than decorative cards.
- Consistent component states: default, hover, active, focus, disabled, loading, and error.
- Predictable controls and familiar enterprise-app patterns.

This is an adaptation, not a pixel-perfect copy of Frappe. Keep the Frappe-like visual language while designing interactions specifically for a diagram editor.

### Product-specific design principle

The diagram canvas is the primary workspace. The surrounding interface should stay quiet and help users create, inspect, and export diagrams without competing with the diagram itself.

## 2. Design principles

1. **Canvas first.** Give the canvas the largest area. Toolbars and inspectors should remain compact.
2. **Neutral by default.** Use gray surfaces, dark text, and subtle borders. Use accent colors only for primary actions, selection, focus, and meaningful statuses.
3. **One clear primary action.** The most prominent action in the editor header is `Export` (or `Share` when sharing exists). Avoid multiple competing primary buttons.
4. **Dense, not cramped.** Prefer 13–14px interface text, consistent 4px spacing increments, and clear group separation.
5. **Progressive disclosure.** Show node properties when a node is selected. Keep advanced styling and export options out of the default path.
6. **Visible state.** Make selection, connection mode, unsaved changes, parsing errors, and export success obvious.
7. **Keyboard-friendly.** Every toolbar, palette, inspector, and dialog control must be keyboard reachable. Canvas operations need documented shortcuts.
8. **No ornamental UI.** Avoid gradients, glass effects, oversized shadows, excessive rounded cards, and decorative illustrations inside the editor.

## 3. Visual foundations

### 3.1 Color system

Use semantic tokens rather than raw colors in component styles. The token groups follow the Frappe convention:

- `surface-*`: backgrounds and component surfaces.
- `ink-*`: text and icons.
- `outline-*`: borders and dividers.
- `accent-*`: primary action, focus, and selected states.
- `status-*`: success, warning, danger, and information.

The values below are the initial Podmesh palette. They are inspired by Frappe's neutral-first approach, not copied as exact Frappe token values.

| Token | Light value | Usage |
|---|---:|---|
| `--surface-base` | `#FFFFFF` | Main panels, menus, dialogs |
| `--surface-page` | `#F7F8FA` | App background |
| `--surface-subtle` | `#F3F4F6` | Hover, pressed, secondary controls |
| `--surface-muted` | `#ECEEF1` | Disabled backgrounds, selected list rows |
| `--surface-canvas` | `#FAFBFC` | Diagram workspace |
| `--ink-primary` | `#1F272E` | Main text and icons |
| `--ink-secondary` | `#68737D` | Supporting text, hints |
| `--ink-disabled` | `#9AA2AA` | Disabled text and icons |
| `--outline-default` | `#E2E6EA` | Panel borders and dividers |
| `--outline-strong` | `#CDD3D9` | Strong separators and input borders |
| `--accent` | `#2490EF` | Primary button, focus, selected node outline |
| `--accent-subtle` | `#EAF4FE` | Selected row and soft accent background |
| `--success` | `#2EAD68` | Saved, successful export |
| `--warning` | `#E6A23C` | Unsaved or recoverable warning |
| `--danger` | `#E35B5B` | Delete, destructive errors |
| `--info` | `#3986D7` | Informational messages |

Rules:

- Do not use accent blue as a general decoration color.
- Red is reserved for destructive actions and errors.
- Status colors must always be paired with text or an icon; never communicate status by color alone.
- Keep diagram node colors neutral by default. Allow semantic node color customization through the inspector, not random preset colors.
- For dark mode, define equivalent semantic tokens. Do not invert every color mechanically; preserve contrast and selection visibility.

### 3.2 Typography

Use **Inter Variable** as the primary UI typeface. Use a monospace font for Mermaid source and keyboard shortcuts.

| Style | Size | Weight | Usage |
|---|---:|---:|---|
| `text-2xs` | 11px | 400–500 | Tiny metadata only |
| `text-xs` | 12px | 400–500 | Helper text, shortcut hints, timestamps |
| `text-sm` | 13px | 400–500 | Labels, menu items, secondary copy |
| `text-base` | 14px | 400–500 | Default interface text |
| `text-lg` | 16px | 500–600 | Dialog titles, section headings |
| `text-xl` | 17px | 600 | Page or board title when space allows |
| `text-2xl` | 18px | 600 | Rare emphasis, not routine panel headings |

Rules:

- Use 14px as the default UI size.
- Use 500 for control labels and 600 for headings or strong emphasis.
- Avoid bold body copy. Use weight and spacing to establish hierarchy.
- Mermaid source uses `ui-monospace`, `SFMono-Regular`, `Consolas`, or an equivalent monospace stack.
- Diagram node labels should remain readable at normal zoom. Do not inherit tiny UI label sizes into the canvas.

### 3.3 Spacing

Use a 4px base spacing scale:

`4, 8, 12, 16, 20, 24, 32, 40, 48`

- 4–8px: icon-to-label gaps and compact control spacing.
- 12–16px: form groups and panel sections.
- 20–24px: major panel padding.
- 32px and above: empty states and page-level separation.

Avoid arbitrary one-off spacing values unless required by canvas geometry.

### 3.4 Radius

Use restrained radii, following a compact scale:

| Token | Value | Usage |
|---|---:|---|
| `radius-none` | 0px | Canvas and full-bleed surfaces |
| `radius-sm` | 4px | Inputs, small controls, badges |
| `radius-md` | 6px | Buttons, menus, small panels |
| `radius-lg` | 8px | Dialogs, popovers, inspector sections |
| `radius-xl` | 12px | Large dialogs only |
| `radius-full` | 999px | Avatars and status dots |

Do not put every section inside a rounded card. Prefer flat panel sections separated by borders.

### 3.5 Borders and elevation

- Use 1px borders for panel boundaries, inputs, and separators.
- Use subtle elevation for dropdowns, context menus, popovers, and dialogs only.
- Keep the editor shell and inspector flat; their hierarchy should come from layout and borders.
- Selected controls use an accent outline or subtle accent background, not a large glow.
- Focus rings must be visible for keyboard navigation (`:focus-visible`).

## 4. Application layout

The editor is desktop-first. Target a comfortable working viewport of at least 1280 × 800.

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Top bar: brand / board title / save state / undo-redo / import / export      │
├────────────────┬──────────────────────────────────────┬─────────────────────┤
│                │                                      │                     │
│ Left palette   │                                      │ Right inspector     │
│ 224px          │            Canvas                    │ 280px               │
│ collapsible    │            flexible                  │ collapsible         │
│                │                                      │                     │
│                │                                      │                     │
├────────────────┴──────────────────────────────────────┴─────────────────────┤
│ Bottom panel: Mermaid source / Agent prompt / Validation                    │
├──────────────────────────────────────────────────────────────────────────────┤
│ Status bar: zoom / selection summary / keyboard hints                        │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 4.1 Top bar

Height: **52px**.

Contents, from left to right:

1. Product mark and compact workspace navigation/back action.
2. Board title, editable inline. Use a clear unsaved marker when dirty.
3. Save state: `Saved`, `Saving…`, `Unsaved changes`, or `Offline`.
4. Undo and redo icon buttons.
5. Import menu.
6. Primary `Export` button.
7. Overflow menu for secondary actions such as duplicate or board settings.

Behavior:

- Keep the title visually stronger than metadata but do not use a large page heading.
- Disable undo/redo when no history is available.
- Do not show a fake cloud-save indicator in local-only MVP mode. Use `Saved locally` or `Local changes` until cloud persistence exists.
- The primary action must remain visible at common desktop widths.

### 4.2 Left palette

Default width: **224px**. Collapsed width: **52px**.

Sections:

- Search shapes.
- Flowchart nodes: Start/End, Process, Decision, Input/Output, Database, Document, Subprocess.
- Connectors: straight, elbow, curved (only when supported by the model).
- Groups / containers.
- Optional templates or recently used items in a later phase.

Behavior:

- Shape items are compact rows with a small preview icon, label, and optional shortcut hint.
- Dragging a shape onto the canvas creates a node.
- Clicking a shape activates placement mode when drag is unavailable.
- Search filters palette items immediately.
- The active placement mode must be visually clear and cancellable with `Escape`.
- Do not create large colorful tiles for each shape.

### 4.3 Canvas

The canvas occupies all remaining space and has the strongest visual priority.

Visual treatment:

- Background: `--surface-canvas`.
- Use a very subtle dot grid or light grid at normal zoom. Grid must not compete with diagram edges.
- Node surfaces are white in light mode with neutral borders.
- Edges use a medium neutral stroke; arrowheads are clear at normal zoom.
- Group containers use a low-contrast tinted surface and border.
- Avoid shadows on every node. Use a subtle shadow only when needed to distinguish overlapping shapes.
- Keep a minimum readable label size at common zoom levels.

Canvas overlays:

- Floating zoom controls in the bottom-right corner.
- Optional minimap only when the board is large enough to need it.
- Selection handles and connection ports appear on hover or selection, not permanently on every node.
- Multi-selection uses one bounding box with clear handles.
- A small contextual toolbar may appear near the current selection for common actions. It must not cover the selected node or obscure nearby diagram content.

Canvas interaction states:

- **Idle:** no node is selected; canvas is ready for selection or pan.
- **Node selected:** accent outline and visible ports.
- **Connecting:** active source port and valid target ports are highlighted; invalid targets remain neutral or muted.
- **Dragging:** selected node follows pointer; connection geometry updates without flicker.
- **Placement:** ghost preview follows pointer until click or drop.
- **Multi-select:** shared bounding box and visible selection count.
- **Pan:** cursor communicates grab/grabbing state.
- **Read-only:** hide editing handles and disable mutation actions.

### 4.4 Right inspector

Default width: **280px**. Collapsible to a 52px rail if needed.

When nothing is selected:

- Show a concise `Board` panel with diagram direction, canvas settings, and a short usage hint.
- Do not show an empty form full of disabled controls.

When a node is selected:

- Node type and label.
- Shape (only if shape conversion is supported).
- Width and height, if manually adjustable.
- Fill, border, and text style under an advanced section.
- Delete action in a clearly separated destructive area or overflow menu.

When an edge is selected:

- Edge label.
- Connection type / routing style.
- Arrow direction.
- Line style and color under advanced options.
- Delete action.

When a group is selected:

- Group title.
- Member list or outline.
- Group appearance and bounds, when supported.

Behavior:

- Inspector updates contextually based on selection.
- Property fields commit on blur or Enter. Avoid updating the model on every intermediate keystroke unless the editor has a deliberate draft/commit model.
- Use native-looking controls with labels above fields.
- Keep destructive actions away from primary property controls.

### 4.5 Bottom code and agent panel

Initial height when expanded: **220–260px**. Collapsed by default after first-time onboarding, but easy to reopen.

Tabs:

1. `Mermaid` — read-only generated source for the current graph.
2. `Agent prompt` — generated prompt/context for a coding agent.
3. `Validation` — parser, serializer, and unsupported-feature messages.

Behavior:

- Mermaid source is generated from the canonical graph model, not stored as the editor's primary state.
- The source panel is read-only in the visual editing mode. A dedicated import action handles pasted Mermaid source.
- Provide `Copy` and `Download .mmd` actions.
- Show line numbers only if they improve scanning; do not add a full IDE chrome around a simple output panel.
- Validation errors must identify the issue and, when possible, the affected node or edge.

### 4.6 Status bar

Height: **28px**.

Show only useful, low-frequency information:

- Zoom percentage.
- Selection count or selected item type.
- Connection/placement mode hint.
- Keyboard shortcut hint where relevant.

Do not turn the status bar into a dashboard.

## 5. Component style rules

### 5.1 Buttons

Variants:

- `primary`: one main action in a screen or dialog.
- `secondary`: common actions such as Import or non-primary commands.
- `tertiary` / `ghost`: toolbar and low-emphasis actions.
- `danger`: destructive actions such as Delete board.

Rules:

- Standard control height: 32px. Use 28px for dense icon-only toolbar controls and 36px for prominent dialogs or onboarding actions.
- Icon-only buttons require accessible labels and tooltips.
- Use Lucide icons consistently; do not mix icon libraries.
- Loading buttons must prevent duplicate submission and show a clear loading state.

### 5.2 Inputs and selects

- Standard height: 32px.
- Use a 1px neutral border and a clear focus ring.
- Labels sit above fields, usually 12–13px.
- Placeholder text is secondary, not a replacement for labels.
- Validation messages appear directly below the related field.
- Keep form fields full-width inside the inspector unless a paired layout is genuinely useful.

### 5.3 Tabs

- Use compact text tabs with a clear active indicator.
- Avoid pill-shaped tabs for the main editor panels.
- Preserve tab state when switching between inspector and code panel views where practical.

### 5.4 Menus and dialogs

- Menus are compact, left-aligned, and use 32px rows.
- Destructive menu items use danger styling but should not dominate the menu.
- Dialogs have a clear title, concise description, content, and aligned footer actions.
- Use confirmation dialogs only for destructive or difficult-to-reverse actions. Do not ask for confirmation on ordinary node deletion if undo is available; use undo instead.

### 5.5 Badges and status

Use small badges for state such as `Saved`, `Read only`, or `Unsupported syntax`. Keep badges neutral by default. Apply semantic colors only when the status needs attention.

### 5.6 Toasts

- Use toasts for completed actions or non-blocking errors.
- Keep messages short and specific: `Mermaid copied`, `Board saved locally`, `Could not import Mermaid`.
- Do not use toast messages for persistent state. Persistent state belongs in the relevant panel or header.

## 6. Diagram visual language

The diagram should look clean and technical while remaining approachable.

### 6.1 Nodes

- Default fill: white.
- Default border: neutral outline.
- Default text: primary ink.
- Default corner radius: 6–8px depending on shape.
- Default node title weight: 500.
- Node labels should wrap naturally and preserve user text.
- Shape-specific geometry should remain recognizable at small sizes.

### 6.2 Edges

- Default stroke: neutral gray, 1.5–2px at 100% zoom.
- Arrowheads must remain visually distinct from the line.
- Edge labels use a small white or canvas-colored background only when needed to preserve legibility.
- Hover and selected edges use accent color; do not make every edge blue.
- Avoid unnecessary bezier curves. Prefer predictable routing that keeps diagrams readable.

### 6.3 Groups and subgraphs

- Use a subtle tinted fill and a slightly stronger border than the canvas.
- Group title is 12–13px, medium weight.
- Nested groups should have visibly distinct boundaries without adding strong colors.
- Keep group padding consistent and avoid excessive empty space.

### 6.4 Selection

- Selected node: 1.5–2px accent outline, subtle accent-tinted backing only if needed, visible ports.
- Hovered node: neutral stronger border or subtle shadow, not the full selection treatment.
- Focused node from keyboard navigation: focus ring distinct from pointer selection.
- Selected edge: accent stroke and endpoint handles where appropriate.

### 6.5 Semantic colors

If semantic colors are added, provide a restrained preset palette with accessible text contrast. Do not assign colors automatically based on node order or random selection. The user must understand why a node has a given color.

## 7. Interaction and keyboard behavior

The UI must support pointer and keyboard workflows.

| Action | Shortcut |
|---|---|
| Undo | `Ctrl/Cmd + Z` |
| Redo | `Ctrl/Cmd + Shift + Z` |
| Delete selected | `Delete` / `Backspace` |
| Duplicate selected | `Ctrl/Cmd + D` |
| Select all | `Ctrl/Cmd + A` |
| Copy | `Ctrl/Cmd + C` |
| Paste | `Ctrl/Cmd + V` |
| Cancel current mode / selection | `Escape` |
| Zoom in | `Ctrl/Cmd + +` |
| Zoom out | `Ctrl/Cmd + -` |
| Fit diagram | `Ctrl/Cmd + 0` |
| Pan canvas | `Space` + drag, or middle mouse button |

Rules:

- Do not capture browser shortcuts unless the editor has focus and the action is directly related to editing.
- Text inputs must retain normal text-editing shortcuts.
- Use `role="application"` on the canvas only when the keyboard interaction model is fully implemented. Also provide an accessible Outline view for navigating nodes and edges.
- Tab order should move predictably through shell controls, palette, canvas/outline, inspector, and code panel.
- Every icon-only control must have an accessible name.

## 8. Responsive behavior

The MVP is optimized for desktop diagram authoring.

- **≥1280px:** full shell with palette, canvas, inspector, and optional bottom panel.
- **1024–1279px:** allow palette and inspector to collapse independently; keep canvas usable.
- **<1024px:** prioritize read/view and simple edits. Move palette and inspector into drawers or sheets. Do not attempt to squeeze all three columns into the viewport.
- Mobile-native editing is not an MVP requirement. A read-only or limited viewer can be considered later.

## 9. Accessibility and usability baseline

- Meet WCAG AA contrast for text and interactive controls.
- Preserve a visible focus indicator for keyboard navigation.
- Do not rely on color alone for selected, invalid, or status states.
- Support reduced motion. Avoid animated panel transitions that affect canvas performance.
- Minimum practical pointer target: 28px for dense toolbar controls; aim for 32px or larger for regular controls.
- Respect browser zoom and avoid fixed-width layouts that break at 125% or 150% zoom.
- Provide an Outline/tree representation so the diagram is navigable without pointer-only interaction.

## 10. Frontend implementation guidance

The PRD specifies React, TypeScript, Vite, Zustand, and SVG rendering. Keep this design system framework-agnostic and implement it in the existing React stack.

Recommended component boundaries:

```text
EditorShell
├── EditorTopbar
├── EditorWorkspace
│   ├── ShapePalette
│   ├── DiagramCanvas
│   │   ├── CanvasViewport
│   │   ├── NodeShape
│   │   ├── EdgePath
│   │   ├── ConnectionPort
│   │   ├── SelectionOverlay
│   │   └── CanvasControls
│   └── InspectorPanel
├── CodePanel
│   ├── MermaidSourceTab
│   ├── AgentPromptTab
│   └── ValidationTab
└── EditorStatusbar
```

Implementation rules:

- Keep design tokens in one source of truth, for example `packages/ui/tokens.css`.
- Use semantic CSS variables in components; avoid hard-coded hex colors outside the token file.
- Keep editor shell components separate from SVG scene components.
- Use HTML controls for toolbars, menus, forms, and inspector UI. Use SVG for diagram geometry and canvas overlays.
- Keep selection, viewport, hover, and active tool state separate from the canonical graph document model.
- Do not make the canvas renderer responsible for persistence, Mermaid parsing, or export formatting.
- Use a single icon set (Lucide) with consistent stroke width and sizing.
- Avoid introducing a second component framework solely to obtain Frappe's visual style. Frappe UI is built for Vue; this project remains React-based per the PRD.

## 11. MVP screen states to design and test

1. **New empty board:** palette visible, empty canvas, helpful first-action hint, inspector showing board settings.
2. **Diagram in progress:** multiple nodes and edges, one node selected, inspector populated, Mermaid panel updated.
3. **Edge selected:** edge handles and edge-specific inspector fields visible.
4. **Mermaid panel open:** generated source, copy/download actions, validation indicator.
5. **Import Mermaid:** paste/import dialog with parse result and actionable error display.
6. **Read-only board:** editing controls disabled or hidden, clear read-only status.
7. **Narrow viewport:** palette and inspector available through drawers; canvas remains primary.

## 12. Definition of done for visual implementation

- [ ] Layout matches the editor shell defined in this document.
- [ ] All colors, radii, typography, spacing, and elevation come from shared tokens.
- [ ] Light theme is implemented; dark theme token mapping is defined before public release.
- [ ] Buttons, inputs, tabs, menus, dialogs, badges, and toasts include all relevant states.
- [ ] Canvas has clear idle, hover, selected, connecting, dragging, placement, and read-only states.
- [ ] Palette and inspector work at supported desktop widths.
- [ ] Mermaid and Agent Prompt panels are readable and have copy/export actions.
- [ ] Keyboard navigation and visible focus states are implemented.
- [ ] Empty, loading, error, and success states are designed.
- [ ] Visual regression screenshots cover the MVP states in Section 11.

## 13. References

These references inform the visual direction. Podmesh should adapt the principles rather than depend on Frappe's Vue components.

- [Frappe Espresso Design System](https://frappe.io/design/espresso) — neutral-first foundations, consistent components, and shared product language.
- [Frappe UI Introduction](https://ui.frappe.io/docs/introduction) — component library and design-token overview.
- [Frappe UI Colors](https://ui.frappe.io/docs/foundations/colors) — semantic `surface`, `ink`, and `outline` token model.
- [Frappe UI Typography](https://ui.frappe.io/docs/foundations/typography) — Inter Variable and compact interface type scale.
- [Frappe UI Radius](https://ui.frappe.io/docs/foundations/radius) — restrained radius scale.
- [Frappe UI Elevation](https://ui.frappe.io/docs/foundations/elevation) — subtle elevation and surface pairing.
- [Frappe UI Focus Ring](https://ui.frappe.io/docs/foundations/focus-ring) — visible keyboard focus treatment.

---

**Design summary:** Build a quiet, dense, Frappe-inspired application shell around a spacious diagram canvas. Use neutral surfaces and consistent controls for the product UI; reserve stronger color for selection, focus, statuses, and deliberate diagram semantics.
