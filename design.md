# Podmesh — Design System

> **Direction:** Frappe-inspired, calm, compact, and functional.  
> **Status:** Initial implementation guide for the MVP, extended with Obsidian-style vault and file management for board sessions.  
> **Scope:** Editor experience and the board vault first. Authentication, billing, team administration, and realtime collaboration UI are intentionally out of scope for the first UI pass.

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
9. **Files are the unit of work.** Every board session is encapsulated in one board file inside a nested vault tree. Folders are the only grouping mechanism; there are no tags, boards-inside-boards, or hidden containers.
10. **The vault mirrors the filesystem.** On desktop the vault is a local folder and the tree mirrors disk exactly; on web a workspace folder tree mirrors the same shape. Tree operations map one-to-one to file or record operations, and every file operation has a keyboard alternative to drag-and-drop.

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
- Vault tree rows stay neutral. The active board row uses `--accent-subtle` and an inset `--accent` marker; drop targets use `--accent-subtle` fill with an `--accent` outline. Drag targets that cannot accept a drop stay neutral and muted.
- Session markers in the tree and session tabs use semantic colors only for real state: `--warning` for unsaved changes, `--success` for saved or synced, `--info` for a live shared session, and `--danger` for errors. Each marker is paired with an icon or text, never a bare colored dot.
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
- File tree rows use 13px (`text-sm`); folder names use weight 500, board file names weight 400, and open or active sessions weight 600. Folder paths, counts, and metadata use `text-2xs` or `text-xs`.
- Session tab titles use 13px weight 500 and truncate with an ellipsis; the quick switcher input uses 14px (`text-base`).

### 3.3 Spacing

Use a 4px base spacing scale:

`4, 8, 12, 16, 20, 24, 32, 40, 48`

- 4–8px: icon-to-label gaps and compact control spacing.
- 12–16px: form groups and panel sections.
- 20–24px: major panel padding.
- 32px and above: empty states and page-level separation.

Avoid arbitrary one-off spacing values unless required by canvas geometry.

Vault spacing:

- Tree rows are 28px tall with 12px indentation per nesting level and an 8px icon-to-label gap.
- Session tabs are 36px tall. Explorer toolbar controls use the 28px dense icon-button height.
- On touch layouts, tree rows, session tab close buttons, and explorer controls meet the 44px minimum tap target.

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

Use `radius-sm` for tree rows, inline rename inputs, and filter fields; `radius-md` for context menus and session tabs; `radius-lg` for the quick switcher and move-to dialogs.

### 3.5 Borders and elevation

- Use 1px borders for panel boundaries, inputs, and separators.
- Use subtle elevation for dropdowns, context menus, popovers, and dialogs only.
- Keep the editor shell and inspector flat; their hierarchy should come from layout and borders.
- Selected controls use an accent outline or subtle accent background, not a large glow.
- Focus rings must be visible for keyboard navigation (`:focus-visible`).
- Context menus, the quick switcher, the move-to dialog, and the drag preview are the only vault elements that use `--shadow-popover`. The tree itself stays flat.

## 4. Application layout

The editor is desktop-first. Target a comfortable working viewport of at least 1280 × 800.

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Top bar: vault switcher / board title / save state / undo-redo / export     │
├──────────────────────────────────────────────────────────────────────────────┤
│ Session tabs: open board sessions, active board, dirty markers, + new board │
├────────────────┬──────────────────────────────────────┬─────────────────────┤
│                │                                      │                     │
│ Left sidebar   │                                      │ Right inspector     │
│ Files | Shapes │            Canvas                    │ 280px               │
│ 224px          │            flexible                  │ collapsible         │
│ collapsible    │                                      │                     │
│                │                                      │                     │
├────────────────┴──────────────────────────────────────┴─────────────────────┤
│ Bottom panel: Mermaid source / Agent prompt / Validation                    │
├──────────────────────────────────────────────────────────────────────────────┤
│ Status bar: zoom / selection summary / keyboard hints                        │
└──────────────────────────────────────────────────────────────────────────────┘
```

Session tabs appear whenever at least one board session is open. Closing the last session returns to the vault view with the `Files` tab focused.

### 4.1 Top bar

Height: **52px**.

Contents, from left to right:

1. Product mark, compact vault/workspace switcher (shows the current vault name), and a back-to-vault action.
2. Board title, editable inline. The title is the active board file's name. Use a clear unsaved marker when dirty.
3. Save state: `Saved locally`, `Saving…`, `Unsaved changes`, or `Offline`.
4. Undo and redo icon buttons.
5. Quick switcher icon button (`Ctrl/Cmd + O`).
6. Import menu.
7. Primary `Export` button.
8. Overflow menu for secondary actions such as duplicate or board settings.

Behavior:

- Keep the title visually stronger than metadata but do not use a large page heading.
- Renaming the board title in the topbar renames the active board file; renaming the file in the vault explorer updates the title.
- Show the active file's folder path in the explorer, session tab tooltip, and quick switcher; do not duplicate it in the topbar.
- Disable undo/redo when no history is available.
- Do not show a fake cloud-save indicator in local-only MVP mode. Use `Saved locally` or `Local changes` until cloud persistence exists.
- The primary action must remain visible at common desktop widths.
- The vault switcher opens a compact menu of vaults/workspaces. Switching vaults swaps the explorer and session tabs for that vault.

### 4.2 Left sidebar: Files and Shapes

Default width: **224px**. Collapsed width: **52px**.

The left sidebar has two compact text tabs at the top: `Files` (vault explorer, see §4.7) and `Shapes` (palette). Restore the last active tab per vault. In the collapsed 52px rail, show two icon buttons (`Files`, `Shapes`) that expand the sidebar directly to that tab; each keeps an accessible name. Below 1024px the sidebar becomes a drawer with the same two tabs.

`Shapes` tab sections:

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

- Show a concise `Board` panel with diagram direction, canvas settings, file location (folder path with a `Show in Files` action), and a short usage hint.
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

### 4.7 Vault and file management

The vault is the Obsidian-style file layer around board sessions. It keeps the editor canvas-first while making boards easy to organize, move, and reopen.

#### Model and terminology

- **Vault:** the top-level container. On desktop it is a folder on disk chosen by the user; on web it is a workspace. The topbar vault switcher changes the active vault and restores that vault's session tabs.
- **Folder:** a nested container for board files and other folders. Folder depth is unlimited. Folders have no diagram of their own. The vault root is also a valid drop target.
- **Board file:** one encapsulated board session. It owns the canonical diagram, viewport, and board settings, and its file name is the board title. Opening a file opens or focuses one session tab; duplicating copies the file; exporting writes `.mmd`; importing creates a new board file in the current folder.
- **Trash:** soft-deleted files and folders, kept for 30 days to match the product trash rule. Deleting a folder moves the folder and its contents to Trash as one unit; restoring returns the whole subtree to its original parent when available.

#### Explorer layout

The `Files` tab fills the 224px left sidebar:

- **Toolbar:** a compact header row with `New board`, `New folder`, and `Collapse all` icon buttons, each with an accessible label and tooltip. `New board` and `New folder` create inside the selected folder, or at the vault root when a file is selected.
- **Filter field:** a visible `Filter files` label above a 32px search input. Filtering hides non-matching branches and auto-expands folders that contain matches. An empty result shows `No boards match "<query>"` with a `Clear` action.
- **Tree:** rows are 28px tall (44px on touch layouts) and indented 12px per depth. Folders show a chevron and folder icon; board files show a diagram file icon. Rows sort folders first, then board files, alphabetically by name unless the vault sort is changed.
- **Tree states:**
  - Hover: `--surface-subtle` row background.
  - Active board session: `--accent-subtle` row background, primary ink, and a 2px inset `--accent` marker on the left edge.
  - Open but inactive session: primary ink at weight 600; no accent.
  - Drag target: `--accent-subtle` fill with a 1px `--accent` outline. Folders that cannot accept the dragged item stay neutral and muted.
  - Inline rename: the name cell becomes a 32px text input with `radius-sm` and the standard focus ring. `Enter` or blur commits; `Escape` cancels. Names are trimmed, 1 to 80 characters, cannot contain `/` or `\`, and cannot duplicate a sibling name. Errors appear inline below the row with danger text and an icon.
- **Status slot:** only meaningful state appears on the right of a row or tab: unsaved (`--warning` icon), saved or synced (`--success` icon), live shared session (`--info` icon or presence count), offline or error (`--danger` icon). Pair every marker with an icon or text, never a bare dot.
- **Empty, loading, and error states:** an empty vault shows `No boards yet. Create a board to start a session.` with a primary `New board` action; an empty folder shows `This folder is empty.` with a `New board` action; loading shows skeleton rows; a load failure names what failed and offers `Retry`.

#### Creating, opening, and renaming

- `New board` creates a board file in the selected folder, opens it in a new session tab, and focuses the title for inline rename.
- Clicking or pressing `Enter` on a board file opens it. If a tab for that file already exists, focus that tab instead of opening a duplicate.
- Renaming in the tree, session tab, or topbar title updates the same file name everywhere. Renaming a folder updates paths in tooltips and the quick switcher.
- Deleting a file or folder moves it to Trash without a confirmation dialog. Show a toast (`Moved to Trash`) with an `Undo` action. Permanent deletion inside Trash requires a confirmation dialog with a danger action.

#### Moving files and folders

- Drag a board file or folder onto a folder row to move it inside. Drag onto the vault root or empty tree space to move it to the root. Auto-expand a collapsed folder after hovering over it briefly during a drag.
- The drag ghost shows the file or folder icon, name, and a count for multi-item drags. Dropping a folder into itself or any descendant is invalid and must stay visibly muted.
- Do not offer manual sibling ordering; the tree keeps the vault sort order.
- Every drag move has a keyboard equivalent: the row context menu's `Move to…` action opens a folder-picker dialog. Touch layouts use the same dialog.

#### Context menu

Right-click, the `Menu` key, `Shift + F10`, or a row overflow button opens a compact 32px-row menu aligned to the row:

- Board file: `Open`, `Rename`, `Duplicate`, `Move to…`, `Export .mmd`, then a separated danger `Delete`.
- Folder: `New board here`, `New folder here`, `Rename`, `Move to…`, then a separated danger `Delete`.

#### Quick switcher

`Ctrl/Cmd + O` or the topbar quick-switcher button opens a centered dialog (max width 560px, `radius-lg`, `--shadow-popover`, dimmed backdrop):

- The input is a combobox labeled `Go to board` with placeholder `Search boards by name or folder…`.
- Results list board files with an icon, title, and folder path. Recent boards appear when the query is empty.
- `Arrow Up` and `Arrow Down` move the active option; `Enter` opens the board; `Escape` closes the dialog and returns focus to the trigger.
- When the query matches no board, show `Create board "<query>" in <folder>` as an explicit action; never create silently.
- Opening a result closes the dialog, opens or focuses the session tab, and moves focus to the canvas.

#### Trash view

`Trash` sits at the bottom of the `Files` tab. It replaces the tree with a `Trash` header, a back action to return to the vault, and rows showing the original path and deletion date. Each row has `Restore`; permanent deletion requires confirmation. An empty trash shows `Trash is empty.` Deleting a folder with contents shows the child count in the confirmation and restores the whole subtree together.

#### Desktop and web mapping

- On desktop, the vault is a real folder. The tree mirrors the folder on disk; external changes refresh the tree without losing selection, and board files can be opened from the OS file manager.
- On web, the vault is the current workspace and folders are virtual records with the same tree semantics and operations.
- Plan limits (for example the Free plan board cap) are enforced through the existing upgrade dialog when creating a board or folder; do not hide or silently disable the create action.

### 4.8 Session tabs

Open board sessions live in a 36px horizontal tab strip directly below the topbar. Each tab represents one open board file and encapsulates its editing session.

- **Tab content:** board file icon, truncated title, optional dirty marker (`--warning` icon), optional live-session presence count, and a 28px close button (44px on touch layouts). Icon-only controls have accessible labels.
- **Active tab:** `--surface-base` background connected to the workspace border, primary ink at weight 600, and a 2px `--accent` top marker. Inactive tabs use secondary ink and `--surface-subtle` on hover.
- **Overflow:** the tab strip scrolls horizontally when tabs overflow; a compact overflow menu lists hidden sessions. Keep the active tab scrolled into view when switching.
- **New board:** `+` at the end of the strip opens a new board in the active file's folder (or the vault root when no file is active) and focuses its tab.
- **Closing:** closing the active tab activates the nearest remaining tab. Closing the last tab returns to the vault view with the explorer focused and the canvas showing `Select a board or create one.`
- **Persistence:** open tabs and the active tab are UI state restored per vault and browser; they are not shared with collaborators.
- **Safety:** closing a tab never deletes a file. If a board has unsaved changes, autosave still runs before the session closes; the close button does not prompt.
- **Pointer:** middle-click closes a tab when the pointer is over the tab strip. Do not capture the browser's `Ctrl/Cmd + W`.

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

### 5.7 File tree, session tabs, and vault controls

- Tree rows are compact, flat rows. Do not wrap them in cards or add per-row borders; indentation and chevrons carry hierarchy.
- Inline rename uses the standard 32px text input and commits on `Enter` or blur. Never mutate a file name on every keystroke.
- Context menus follow §5.4, open at the pointer or below the overflow button, and keep the destructive `Delete` item separated at the bottom.
- Session tabs use compact text tabs. Active state uses background, weight, and an accent marker, never color alone.
- Drag previews and drop targets must be visible without motion. Respect reduced motion and avoid animated list reflow.
- Explorer toolbar buttons and session tab close buttons are icon-only controls with accessible labels and tooltips.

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
| Quick switcher | `Ctrl/Cmd + O` |
| Rename selected file or folder | `F2` |
| Move selected file or folder to Trash | `Delete` / `Backspace` |
| Open selected file or folder | `Enter` |
| Navigate tree | `↑` / `↓`, `Home` / `End` |
| Collapse or expand folder | `←` / `→` |
| Open row context menu | `Shift + F10` or `Menu` key |

Rules:

- Do not capture browser shortcuts unless the editor has focus and the action is directly related to editing.
- Text inputs must retain normal text-editing shortcuts.
- The vault tree uses a roving tabindex: one tree row is tabbable at a time, arrow keys move between visible rows, and `Tab` leaves the tree for the next shell region.
- Every drag-and-drop file move has a keyboard path through `Move to…`; do not make pointer drag the only way to organize the vault.
- Inline rename inputs keep normal text-editing shortcuts; `Escape` cancels without renaming.
- Do not capture `Ctrl/Cmd + W` or other browser tab shortcuts; session tabs close via their close button or middle-click.
- Use `role="application"` on the canvas only when the keyboard interaction model is fully implemented. Also provide an accessible Outline view for navigating nodes and edges.
- Tab order should move predictably through shell controls, palette, canvas/outline, inspector, and code panel.
- Every icon-only control must have an accessible name.

## 8. Responsive behavior

The MVP is optimized for desktop diagram authoring.

- **≥1280px:** full shell with the Files/Shapes sidebar, session tabs, canvas, inspector, and optional bottom panel.
- **1024–1279px:** allow the left sidebar and inspector to collapse independently; keep the session tab strip horizontally scrollable and the canvas usable.
- **<1024px:** prioritize read/view and simple edits. Move the left sidebar (Files/Shapes) and inspector into drawers or sheets. Keep the session tab strip above the canvas and horizontally scrollable; quick switcher and move-to dialogs become full-width sheets. Do not attempt to squeeze all three columns into the viewport.
- On touch layouts, tree rows, session tab close buttons, and explorer controls meet the 44px minimum tap target. Drag-and-drop remains available where practical, but `Move to…` and row context menus are the primary touch path.
- Mobile-native editing is not an MVP requirement. A read-only or limited viewer can be considered later.

## 9. Accessibility and usability baseline

- Meet WCAG AA contrast for text and interactive controls.
- Preserve a visible focus indicator for keyboard navigation.
- Do not rely on color alone for selected, invalid, or status states.
- Support reduced motion. Avoid animated panel transitions that affect canvas performance.
- Minimum practical pointer target: 28px for dense toolbar controls; aim for 32px or larger for regular controls.
- Respect browser zoom and avoid fixed-width layouts that break at 125% or 150% zoom.
- Provide an Outline/tree representation so the diagram is navigable without pointer-only interaction.
- The vault tree uses `role="tree"` and `role="treeitem"` with `aria-expanded`, `aria-level`, and `aria-selected`. Folders and files have accessible names that include their path when ambiguous.
- Announce moves, renames, deletes, restores, and sync errors through a polite live region. Move focus to the renamed row or the next logical row after deletion.
- The quick switcher follows the combobox/listbox pattern with `aria-activedescendant`. Context menus use `role="menu"` and `menuitem` and return focus to the trigger when closed.
- Drag-and-drop is never the only way to move or organize a board; `Move to…` provides the keyboard and touch path.

## 10. Frontend implementation guidance

The PRD specifies React, TypeScript, Vite, Zustand, and SVG rendering. Keep this design system framework-agnostic and implement it in the existing React stack.

Recommended component boundaries:

```text
EditorShell
├── EditorTopbar
│   └── VaultSwitcher
├── SessionTabs
├── EditorWorkspace
│   ├── VaultSidebar
│   │   ├── FileExplorer
│   │   │   ├── ExplorerToolbar
│   │   │   ├── FileTree
│   │   │   └── FileTreeNode
│   │   ├── ShapePalette
│   │   └── TrashView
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
├── EditorStatusbar
├── QuickSwitcher
├── ContextMenu
└── MoveToDialog
```

Implementation rules:

- Keep design tokens in one source of truth, for example `packages/ui/tokens.css`.
- Use semantic CSS variables in components; avoid hard-coded hex colors outside the token file.
- Keep editor shell components separate from SVG scene components.
- Use HTML controls for toolbars, menus, forms, and inspector UI. Use SVG for diagram geometry and canvas overlays.
- Keep selection, viewport, hover, and active tool state separate from the canonical graph document model.
- Keep vault and file operations in a vault layer separate from the canonical diagram model. A board file is a container for a board model, not part of it; the canvas renderer never lists, moves, or deletes files.
- Keep tree state (expanded folders, filter, selected row), session tabs, and drag state as UI state, separate from persisted vault metadata and the active board document.
- On desktop, perform file moves and renames against the local vault and refresh the tree from filesystem events; on web, use the same commands against workspace APIs so the UI stays identical.
- Do not make the canvas renderer responsible for persistence, Mermaid parsing, or export formatting.
- Use a single icon set (Lucide) with consistent stroke width and sizing.
- Avoid introducing a second component framework solely to obtain Frappe's visual style. Frappe UI is built for Vue; this project remains React-based per the PRD.

## 11. MVP screen states to design and test

1. **New empty board:** left sidebar with Files/Shapes visible, session tab active, empty canvas, helpful first-action hint, inspector showing board settings.
2. **Diagram in progress:** multiple nodes and edges, one node selected, inspector populated, Mermaid panel updated.
3. **Edge selected:** edge handles and edge-specific inspector fields visible.
4. **Mermaid panel open:** generated source, copy/download actions, validation indicator.
5. **Import Mermaid:** paste/import dialog with parse result and actionable error display.
6. **Read-only board:** editing controls disabled or hidden, clear read-only status.
7. **Narrow viewport:** left sidebar and inspector available through drawers; session tabs scroll; canvas remains primary.
8. **Vault explorer:** nested folders and board files, active session row, open inactive row, unsaved marker, and an applied filter.
9. **Drag move:** a file hovering a valid folder target and an invalid descendant target.
10. **Inline rename:** validation error below a duplicate or invalid name.
11. **Quick switcher:** results with folder paths, empty-query recent list, and no-match create action.
12. **Multiple sessions:** several session tabs with active, inactive, dirty, and overflow states.
13. **Trash:** deleted file and folder rows with restore and permanent-delete confirmation.
14. **Vault states:** empty vault, empty folder, loading skeleton, and load error with retry.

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
- [ ] Vault explorer matches the Files/Shapes left sidebar with nested folders, board files, filter, sort order, and tree states.
- [ ] Create, open, rename, duplicate, move (drag and `Move to…`), delete to Trash, and restore work with inline validation and toasts.
- [ ] Session tabs show open board sessions with active, inactive, dirty, close, and overflow states; closing the last session returns to the vault view.
- [ ] Quick switcher opens with `Ctrl/Cmd + O`, filters boards by name and path, and creates only through an explicit action.
- [ ] Vault tree, session tabs, context menus, and dialogs are keyboard accessible with visible focus and announced results.
- [ ] Empty, loading, error, and trash states are designed for the vault.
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
