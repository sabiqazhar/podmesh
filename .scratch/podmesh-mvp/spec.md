# Podmesh MVP — Spec

**Status:** ready-for-agent
**Scope:** Phase 0 (foundation) + Phase 1 (MVP, F-01 to F-09) from `PRD-podmesh.md`, with UI implementation following `design.md`.
**Tracker:** Local markdown (`.scratch/podmesh-mvp/`).

---

## Problem Statement

Coding agents (Claude Code, Cursor, Codex) need compact, current maps of system structure. Long text prompts go stale and are hard for humans to review; diagrams made in draw.io or Figma are dead images that agents cannot consume. Writing Mermaid by hand works as an output format but is a poor thinking medium: changing structure means editing text and imagining the layout, while people think by dragging, placing, and connecting shapes.

Podmesh's prototype (`whiteboard.html`) proved the canvas + Mermaid round-trip in a single offline HTML file, but it stores boards only in `localStorage` and lacks undo/redo, accounts, cloud persistence, sharing, and a production UI. A user cannot rely on it across devices, cannot share a diagram with a teammate, and cannot trust it as a day-to-day tool.

The MVP must turn that prototype into a real web application where one user can visually draw a diagram, have it saved to their account, share it with a link (view or edit), and export it as Mermaid or an agent-ready prompt in under 60 seconds from an empty board.

## Solution

Ship the Podmesh web MVP: a calm, Frappe-inspired, canvas-first diagram editor backed by a canonical graph model that round-trips deterministically to Mermaid.

- **Editor:** 11 flowchart shapes plus group containers, 4-port connectors with labels/arrows/line styles, inline label editing, contextual inspector, undo/redo (50+ steps), keyboard shortcuts, multi-select/clipboard, auto layout (TD/LR/BT/RL), pan/zoom/fit, and an Outline view for keyboard users.
- **Mermaid contract:** canonical `BoardModel` in a pure shared package; deterministic serializer and parser; round-trip corpus and fuzz tests; Mermaid 11 import in the browser with line-aware errors and warnings for unsupported syntax; read-only Mermaid source panel with Copy and Download `.mmd`.
- **Agent export:** `Copy Mermaid`, `.mmd` download, and an Agent prompt tab built by one pure `buildAgentPrompt(model, opts)` function (concise mode by default) with one-click copy and clipboard fallback.
- **Accounts & cloud:** GitHub/Google OAuth and email magic link, 30-day httpOnly sessions, auto-created personal workspace, board dashboard with title/thumbnail/updated_at/search, autosave via Yjs over Hocuspocus WebSocket (debounce ≤ 2 s), soft delete 30 days with trash restore, Free plan limit of 1 workspace and 3 active boards per workspace with an upgrade dialog.
- **Share links:** owner creates viewer or editor links with optional expiry (1/7/30 days) and optional password; anonymous viewer is strictly read-only (pan/zoom, view/copy Mermaid); anonymous editor edits persist as `Guest`; revoking a link disconnects active WebSocket sessions within 5 seconds.
- **Platform:** bun + Turborepo monorepo; React 19 + TypeScript + Vite + Zustand + SVG on the client; Node 24 + Fastify 5 + Zod + Drizzle on the server; Hocuspocus 3 + Yjs for sync/persistence; SQLite (better-sqlite3, WAL) as the single datastore; single-node deployment with Litestream WAL replication to Cloudflare R2.

Realtime collaboration UX (cursors, presence, multi-user conflict UX) is Phase 2 (F-10). The CRDT sync/persistence foundation is built in the MVP because cloud save and editor share links depend on it.

## User Stories

### Drawing on the canvas

1. As a new user, I want an empty board to show a helpful first-action hint and the shape palette, so that I know how to start drawing immediately.
2. As a tech lead, I want to drag a shape from the palette onto the canvas and have it land at the drop point, so that placing components feels direct.
3. As a tech lead, I want to click a palette item to place a shape at the center of the viewport, so that I can add shapes without dragging.
4. As a user, I want the palette to offer the 11 canonical flowchart shapes (rect, round, stadium, subroutine, cylinder, circle, diamond, hexagon, asymmetric, parallelogram, trapezoid) plus a group container, so that every supported Mermaid shape is available.
5. As a user, I want to filter palette items with a search field, so that I can find a shape quickly.
6. As a user, I want an active placement mode to be visually obvious and cancellable with `Escape`, so that I never place a shape by accident.
7. As a user, I want to pan the canvas with space+drag, middle-mouse drag, or dragging empty space, so that I can navigate large diagrams.
8. As a user, I want to zoom with the wheel/pinch or zoom controls between 20% and 350% toward the pointer position, so that I can work at any scale.
9. As a user, I want a Fit action (`0` / button) that frames all nodes and groups in the viewport, so that I can recover orientation after panning away.
10. As a user, I want to select a node by clicking it, see an accent outline and visible connection ports, and see its properties in the inspector, so that selection state is unmistakable.
11. As a user, I want to drag a node to reposition it and have its edges follow smoothly without flicker, so that arranging diagrams stays fluid.
12. As a user, I want to select multiple nodes with a shared bounding box and see the selection count, so that I can move or delete a group of items together.
13. As a user, I want to delete selected nodes with `Delete`/`Backspace` without a confirmation dialog, so that editing stays fast and undo covers mistakes.
14. As a user, I want undo and redo (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`) to cover adding, deleting, moving, label edits, shape/color changes, connector changes, and imports for at least 50 steps per session, so that I can experiment safely.
15. As a user, I want `Ctrl/Cmd+A` to select all, `Ctrl/Cmd+D` to duplicate, and `Ctrl/Cmd+C`/`V` to copy and paste selected items, so that repeated structures are fast to build.
16. As a user, I want double-clicking empty canvas to create a new node and immediately enter label editing, so that quick capture does not require the palette.
17. As a user, I want to press `N` to create a new node at a sensible position and start editing its label, so that keyboard-first capture works.
18. As a user, I want node labels to wrap naturally, preserve my text exactly, and remain readable at normal zoom, so that diagrams stay legible.
19. As a user, I want text inputs to keep their normal editing shortcuts and browser shortcuts to be captured only while the editor is focused, so that the app never steals typing behavior.
20. As a user on a 500-node / 750-edge diagram, I want drag interactions to stay at 50 fps or better on a mid-range laptop at 1440×900, so that large boards remain usable.
21. As a user on a 2,000-node diagram, I want rendering to stay at 30 fps or better with viewport culling, so that very large boards degrade gracefully.
22. As a user, I want a warning when a board approaches 2,000 nodes / 4,000 edges and a clear limit when the 5 MB document cap is reached, so that I understand performance boundaries.

### Connectors

23. As an engineer, I want hovering or selecting a node to reveal four ports (top, right, bottom, left), so that connection targets are obvious.
24. As an engineer, I want to drag from a port to another node to create an edge, with a live preview and highlighted valid targets, so that connecting components feels natural.
25. As an engineer, I want releasing a connection drag over empty space to cancel without creating an edge, so that near-misses are harmless.
26. As an engineer, I want each edge to support an optional label, three arrow ends (arrow, open line, double arrow), and three strokes (solid, dotted, thick), so that I can express direction, conditions, and async flows.
27. As an engineer, I want to select an edge, see its endpoints highlighted, edit its label, swap its direction, and delete it, so that mistakes are easy to fix.
28. As an engineer, I want edge labels to render at the midpoint of the curve with a legibility halo, so that labels stay readable over lines.
29. As an engineer, I want edges to re-route automatically when a node moves, so that the diagram never looks broken while arranging.
30. As an engineer, I want the default edge routing to be predictable and clean rather than gratuitous bezier flourishes, so that diagrams remain readable.
31. As an engineer, I want edge style edits to appear in the canonical model and therefore in the generated Mermaid, so that visual and code views never drift.

### Groups and containers

32. As a tech lead, I want to drag a container from the palette to create an empty group of 320×210, so that I can outline service or domain boundaries.
33. As a tech lead, I want nodes already inside a new group frame to become members automatically, so that drawing the boundary after the nodes works.
34. As a tech lead, I want moving a node into or out of a group frame to add or remove membership, so that membership follows spatial intuition.
35. As a tech lead, I want a group frame to resize around its members and an empty group to keep its last position, so that boundaries always look tidy.
36. As a tech lead, I want a node to belong to at most one group, so that group semantics stay unambiguous.
37. As a tech lead, I want to drag a group to move all members together, edit its title, and delete the group without deleting its nodes, so that reorganizing is safe.
38. As a tech lead, I want nested groups to render with distinct boundaries, so that layered systems (for example, a service inside an environment) can be expressed.
39. As a tech lead, I want to manually resize a group frame, so that I can control whitespace around members.

### Editing, inspector, accessibility

40. As a user, I want to double-click a node, edge, or group title to edit its label inline in an overlay at that position, so that editing feels direct.
41. As a user, I want the inspector to show board settings when nothing is selected, node properties when a node is selected, edge properties when an edge is selected, and group properties when a group is selected, so that it always reflects context.
42. As a user, I want node properties to include label, shape conversion, classes, and advanced fill/border/text styles, so that I can express semantic roles.
43. As a user, I want edge properties to include label, arrow ends, stroke style, swap direction, and delete, so that connectors are fully editable.
44. As a user, I want group properties to include title, member list, and delete, so that group management is possible without hunting on the canvas.
45. As a user, I want property fields to commit on blur or Enter rather than on every keystroke, so that typing does not create a flood of undo steps.
46. As a user, I want destructive actions visually separated from primary property controls, so that I do not delete by accident.
47. As a user, I want the board panel to expose diagram direction (TD/LR/BT/RL) and a short usage hint, so that I can control layout direction.
48. As a keyboard user, I want predictable tab order through shell controls, palette, canvas/outline, inspector, and code panel, with visible focus rings, so that I can operate the editor without a pointer.
49. As a keyboard user, I want an accessible Outline view listing nodes and edges that I can navigate with Tab/arrows, edit with Enter, and delete with Delete, so that the diagram is not pointer-only.
50. As a user with a screen reader, I want icon-only buttons to have accessible names and tooltips, so that controls are understandable.
51. As a user, I want `Escape` to cancel the current mode and clear selection, so that I can always return to idle.
52. As a user, I want `Ctrl/Cmd +`/`-` to zoom in/out and `Ctrl/Cmd+0` to fit, so that keyboard zoom matches the on-screen controls.
53. As a user, I want a status bar showing zoom percentage, selection count/type, active mode hint, and relevant shortcut hints, so that I always know the current state.

### Auto layout

54. As a user, I want an Auto layout action (`L` / button) to arrange nodes in layers for the current direction, so that messy diagrams become readable in one click.
55. As a tech lead, I want layered layout to place nodes by longest-path layers, center each layer on the cross axis, and use 84 px rank gaps, 52 px sibling gaps, and 56 px margins, so that output is consistent.
56. As a tech lead, I want BT and RL directions to mirror the primary axis, cycles to be handled without breaking layout, and self-loops not to affect layers, so that every diagram type lays out sensibly.
57. As a user, I want auto layout to change only positions and never the canonical model, so that Mermaid output is unaffected.
58. As a user, I want to keep dragging nodes after auto layout, so that layout is a starting point rather than a lock-in.

### Mermaid round-trip and code panel

59. As an engineer, I want the canonical model to support `flowchart`/`graph` with TD/TB/BT/LR/RL, the 11 shapes, edges with 3 arrow ends × 3 strokes + labels, `classDef`, `class`, `style`, `linkStyle`, and `subgraph` (including empty), so that the supported subset is explicit.
60. As an engineer, I want `TB` normalized to `TD`, `graph` normalized to `flowchart`, and whitespace/labels normalized consistently, so that round-tripping is stable.
61. As an engineer, I want `serialize(parse(x))` to be idempotent across a corpus of at least 150 snippets, so that diffs in git/PRs stay clean.
62. As an engineer, I want labels containing `[]{}()|<>=;:"#`, newlines (`<br/>`), or leading/trailing spaces to be quoted and escaped automatically, so that user text never breaks Mermaid.
63. As an engineer, I want nodes with an empty label or a label equal to their id to serialize as a bare id (`N1`, not `N1[]`), so that output matches idiomatic Mermaid.
64. As an engineer, I want the serializer to be deterministic — node, edge, and class order follows the model's explicit order arrays, and style keys are emitted in a stable order, so that identical models produce identical output.
65. As an engineer, I want positions and layout never serialized, so that moving nodes does not change code.
66. As an engineer, I want valid Mermaid ids preserved as-is and new canvas ids generated as `N1, N2, ...` for nodes and `g1, g2, ...` for groups, so that imported diagrams keep their vocabulary.
67. As an engineer, I want the serializer to write `classDef` first, then nodes outside groups, then subgraphs, then edges, then `class`, node `style`, and `linkStyle`, so that output order is predictable.
68. As an engineer, I want unsupported syntax (`click`, complex `classDef` font families, markdown strings, ELK, `%%{init}%%`, non-flowchart diagram types) to be preserved in `extras` and reported as warnings, so that round-trip does not silently drop content.
69. As a user, I want a Mermaid source tab that mirrors the current canonical model read-only, with Copy and Download `.mmd`, so that I can always see the code behind my drawing.
70. As a user, I want the code panel to include a Validation tab that lists parser, serializer, and unsupported-feature messages tied to the affected node or edge, so that problems are actionable.
71. As a user, I want to import a `.mmd`, `.txt`, or `.md` file (first `mermaid` block), or paste Mermaid in an Import dialog, so that existing diagrams come into the canvas.
72. As a user, I want an import with invalid syntax to show a clear error with line information and leave the canvas unchanged, so that a bad paste cannot destroy my work.
73. As a user, I want an import with unsupported syntax to succeed with a yellow "partially ignored" warning listing affected lines, so that I know what was not represented.
74. As a user, I want a valid import to rebuild the model, run auto layout, and fit the viewport, so that the imported diagram is immediately usable.
75. As a user, I want imports larger than 1 MB rejected with a clear message, so that the editor stays responsive.
76. As a user, I want the Mermaid tab to stay read-only while editing visually, and all code changes to happen through the Import dialog's Apply action, so that there is one source of truth and no lost unapplied edits.
77. As a user, I want the code panel to be collapsed by default after first use and toggleable with `C`, so that the canvas keeps maximum space.

### Agent export

78. As a product engineer, I want a Copy Mermaid button that copies raw `.mmd` text and shows a confirmation toast, so that pasting into an agent is one click.
79. As a product engineer, I want an Export button that downloads `diagram.mmd`, so that I can save the file or attach it to a prompt.
80. As a product engineer, I want an Agent prompt tab that shows a fenced `mermaid` block plus rules (id = node name, edge label = condition, dotted = async, classDef = role, respect subgraph), built by one shared pure function, so that the prompt is consistent across UI and API.
81. As a product engineer, I want the prompt builder's default concise mode, so that prompts stay compact.
82. As a product engineer, I want one-click copy of the agent prompt, so that I can paste it into Claude Code or Cursor.
83. As a user on an older browser where the async clipboard API fails, I want a `execCommand('copy')` fallback, so that copying still works.
84. As an API consumer, I want `GET /boards/:id/export?format=mmd|prompt|json` to return the same serializer/prompt/model output, so that UI and API never diverge.

### Accounts, workspaces, and cloud save

85. As a user, I want to sign in with GitHub OAuth, Google OAuth, or an email magic link, so that I can choose my preferred login.
86. As a user, I want my session to last 30 days in an httpOnly, SameSite=Lax, Secure cookie, so that I stay logged in safely.
87. As a new user, I want a personal workspace created automatically on signup, so that I can create a board immediately.
88. As a user, I want to see my workspaces and switch between them, so that I know where my boards live.
89. As a user, I want a board dashboard listing title, thumbnail, and updated_at, with title search, so that I can find boards quickly.
90. As a user, I want to create a new board, open it, rename it inline, and see an unsaved marker when dirty, so that board management feels immediate.
91. As a user, I want changes saved automatically within 2 seconds of the last edit and to survive a page reload, so that I never need a Save button.
92. As a user, I want the topbar to show `Saved`, `Saving…`, `Unsaved changes`, or `Offline`, so that save state is always visible.
93. As a user, I want the editor to reconnect automatically with exponential backoff after a connection loss, so that transient network issues are invisible.
94. As a Free plan user, I want at most 1 workspace and 3 active boards per workspace, with an upgrade dialog when I hit the limit instead of a silent failure, so that limits are clear.
95. As a user, I want deleting a board to soft-delete it for 30 days and appear in a trash view where I can restore it, so that accidental deletion is recoverable.
96. As a user, I want deleted boards permanently purged after 30 days by a daily job, so that old data does not linger.
97. As a user, I want board cards to show a thumbnail generated from the diagram on idle, so that the dashboard is visually scannable.
98. As a user, I want my board's canonical Mermaid projection stored alongside the Yjs state, so that list/export endpoints are fast.

### Share links

99. As a board owner, I want to create a share link with role `viewer` or `editor`, so that I can control what recipients can do.
100. As a board owner, I want optional expiry of 1, 7, or 30 days on a share link, so that access does not last forever.
101. As a board owner, I want an optional password on a share link, so that I can add a second factor for sensitive diagrams.
102. As a board owner, I want a Share dialog that copies the link and lists existing links, so that sharing is one place.
103. As a recipient, I want to open `/share/:token` without an account, so that I do not need to sign up to view a diagram.
104. As a viewer, I want to pan, zoom, view the Mermaid source read-only, and copy it, but not mutate anything, so that I can read and reuse the diagram without risking edits.
105. As a viewer, I want editing controls hidden or disabled and a clear read-only badge, so that the mode is obvious.
106. As an anonymous editor, I want my edits through an editor link to persist and be attributed as `Guest` in audit/last-edited metadata, so that guests can collaborate without accounts.
107. As a board owner, I want revoking a share link to immediately block new access and close active WebSocket connections within 5 seconds, so that revoked access really ends.
108. As a recipient, I want expired, revoked, or wrong-password links to show a clear message instead of a broken editor, so that failures are understandable.
109. As a board owner, I want share link creation and revocation recorded in the audit log, so that I can see who shared what.

### Interface, states, and responsive behavior

110. As a user, I want a Frappe-inspired, neutral, compact UI with semantic tokens, Inter Variable, Lucide icons, 13–14 px interface text, and 4 px spacing increments, so that the tool feels calm and professional.
111. As a user, I want the editor shell laid out as a 52 px topbar, 224 px collapsible palette, flexible canvas, 280 px collapsible inspector, 220–260 px collapsible bottom code panel, and 28 px status bar, so that the canvas stays the primary workspace.
112. As a user, I want one clear primary action in the topbar (`Export`), so that the interface does not compete with itself.
113. As a user, I want empty, loading, error, and success states designed for every major screen, so that the app never looks broken.
114. As a user, I want short, specific toasts for completed actions and non-blocking errors (`Mermaid copied`, `Could not import Mermaid`), and persistent state kept in panels/headers, so that messages are not noisy.
115. As a user on a 1024–1279 px viewport, I want palette and inspector to collapse independently while keeping the canvas usable, so that smaller laptops still work.
116. As a user below 1024 px, I want palette and inspector in drawers/sheets and a read/view-first experience, so that the app is still usable on narrow windows.
117. As a user, I want the canvas to have distinct idle, hover, selected, connecting, dragging, placement, multi-select, pan, and read-only visual states, so that I always know what mode I am in.
118. As a user, I want a visible dot grid on the canvas that does not compete with diagram edges, neutral node styling with semantic colors only on selection/focus/status, and restrained radius/elevation, so that diagrams stay readable.
119. As a user, I want the UI localized in Indonesian and English with code/format identifiers untranslated, so that I can use the app in my language.
120. As a user with reduced-motion preference, I want animations avoided or reduced, so that the interface respects my settings.

### Security, privacy, observability, and quality

121. As a user, I want all API and WS inputs validated with Zod at the boundary, with body/file limits (1 MB), WS frame limit (256 KB), and document limit (5 MB), so that malformed or abusive input is rejected safely.
122. As a user, I want user labels rendered as SVG text nodes, never via `innerHTML`, with a strict CSP, so that labels cannot execute scripts.
123. As a workspace member, I want every board query scoped by workspace and role checked on every API handler and WS auth, so that another tenant cannot access my boards (IDOR tested in CI).
124. As a user, I want share tokens stored hashed (SHA-256), passwords hashed with argon2, and sessions/JWT secrets kept out of the repo, so that leaks of the database do not hand over access.
125. As a user, I want auth endpoints rate limited (10/min per IP) and general API/WS abuse rate limited, so that brute force and spam are mitigated.
126. As an operator, I want structured pino logs with `request_id`/`conn_id`, OpenTelemetry spans for API and WS connect/persist, Sentry for client/server errors, and Prometheus metrics for WS connections, persist duration/failures, room load duration, and HTTP durations, so that incidents are diagnosable.
127. As an operator, I want 4 dashboards and alerts (error rate > 1% for 5 min, persist failures > 0, WS reconnect spike > 20%/min, disk space > 80%, API p95 > 500 ms), so that problems are noticed quickly.
128. As a product owner, I want analytics events for `board_created`, `node_added`, `edge_added`, `group_created`, `layout_applied`, `code_applied`, `export_clicked{format}`, `prompt_copied`, `share_link_created`, and `share_link_opened`, so that the MVP funnel is measurable.
129. As an operator, I want a `/healthz` endpoint checking SQLite and disk health, migrations run at release/startup, and graceful shutdown on a single-node deploy, so that restarts are safe and quick.
130. As an operator, I want Litestream WAL replication to R2 enabled with one successful restore drill, plus a one-page status page and incident runbook, so that recovery is proven.
131. As a user, I want WCAG 2.1 AA contrast, visible focus, non-color-only status cues, 28 px minimum dense targets, and axe-core reporting zero serious violations, so that the editor is accessible.
132. As a developer, I want CI running typecheck, lint, unit tests, Playwright E2E, axe, visual screenshots, and build on every PR, with deploy after green, so that main stays releasable.
133. As a developer, I want `bun run test` to run green from a clean checkout with no external services required (SQLite temp files only), so that local setup is one command.
134. As a developer, I want every MVP feature to ship with unit + E2E happy path and one error path, telemetry event where relevant, and a short `docs/` note, so that definition of done is consistent.

## Implementation Decisions

### Monorepo and tooling

- bun workspaces + Turborepo. Apps: `web`, `server`. Packages: `model`, `ui`, `client`, `config`. The PRD's separate `api`, `realtime`, and `worker` apps are merged into one `server` process (Fastify REST + Hocuspocus `/sync` + in-process scheduler) for the single-node SQLite MVP.
- TypeScript strict (`noUncheckedIndexedAccess`), Zod for every runtime boundary (API, WS payload, file import). Rust is not part of the MVP.
- `packages/model` is pure TypeScript with no DOM dependency; shared by client and server.
- `packages/ui` holds React shell components and the single source of truth for design tokens (`tokens.css`); `packages/client` holds Hocuspocus client wiring, local-store adapter interface (IndexedDB/SQLite adapters are Phase 2), and platform API interface.
- `apps/web` is the React 19 + Vite + Zustand + SVG editor. `apps/desktop` is not part of the MVP.
- Local dev requires no Docker or external services: the SQLite database file is created automatically (better-sqlite3, WAL mode); `bun install` + `bun dev` starts the web app and server. Docker is used only for the production image (server + Litestream) deployed to Fly.io; a dev `docker compose` service for the web app is optional and not part of the MVP path.

### Canonical model and Mermaid codec

- The canonical model is the shared type shape below (from PRD §1.9.1). It is a deterministic projection of the Yjs document, never stored separately as the source of truth.

```ts
type Direction = 'TD' | 'BT' | 'LR' | 'RL';
type Shape = 'rect' | 'round' | 'stadium' | 'subroutine' | 'cylinder' | 'circle'
           | 'diamond' | 'hexagon' | 'asymmetric' | 'parallelogram' | 'trapezoid';
type Arrow = 'arrow_point' | 'arrow_open' | 'double_arrow_point';
type Stroke = 'normal' | 'dotted' | 'thick';

interface BoardModel {
  version: 1;
  direction: Direction;
  nodes: { id: string; label: string; shape: Shape; classes: string[]; styles: Record<string, string> }[];
  edges: { id: string; from: string; to: string; arrow: Arrow; stroke: Stroke; label: string; styles?: Record<string, string> }[];
  groups: { id: string; title: string; nodes: string[] }[];
  classDefs: { name: string; styles: Record<string, string> }[];
}
```

- The MVP shape set is the 11 shapes in the type above. The PRD's "13 shapes" wording is resolved to these 11; any other Mermaid shape encountered on import falls back to the nearest supported shape (default `rect`) and emits an unsupported-syntax warning.
- Serialization contract: header `flowchart <DIR>` with `TB` normalized to `TD`; output order is `classDef` lines, nodes outside groups, subgraphs, edges, `class`, node `style`, `linkStyle`; labels quoted when they contain `[]{}()|<>=;:"#`, `<br/>`/newlines, or edge whitespace; backslash and quotes escaped; empty label or label equal to id emits a bare id; edge syntax per PRD §1.9.1 rule 5; positions never serialized; ids preserved when they match `[A-Za-z_][A-Za-z0-9_-]*`, otherwise new ids `N1, N2, ...` / `g1, g2, ...`.
- Style map keys are emitted in a stable sorted order so diffs are deterministic.
- Unsupported syntax is preserved in `extras` on import, reported as warnings, and re-emitted at the end of the file on export so round-trip does not lose it.
- Client import uses official Mermaid 11 via `mermaidAPI.getDiagramFromText` (lazy-loaded only when import is used). Server-side/API import and CI validation use the pure canonical parser for the supported subset. Mermaid runtime is not needed for export.
- Limits: import text ≤ 1 MB; UI warning above 2,000 nodes / 4,000 edges; hard WS document limit 5 MB.
- Round-trip corpus lives in the model package test fixtures: ≥ 150 snippets including edge cases (labels with brackets, quotes, newlines, unicode, emoji, self-loops, multi-edges, nested subgraphs, bare ids, many classDefs) plus a light fuzz generator (random model → serialize → canonical parse → compare).

### Auto layout

- Lightweight Sugiyama: layer = longest path from roots; nodes in a layer centered on the cross axis; rank gap 84 px, sibling gap 52 px, margin 56 px; BT/RL mirrored on the primary axis; cycles handled with invisible seed nodes; self-loops do not affect layering.
- Auto layout only writes positions to the scene/Yjs document; it never mutates the canonical model.

### Yjs document and scene projection

- One `Y.Doc` per board is the runtime source of truth. Structure: `meta` map (`direction`, `title`), `nodes` map (`label`, `shape`, `classes` array, `styles` map, `pos` map), `edges` map (`from`, `to`, `arrow`, `stroke`, `label`, `styles` map), `groups` map (`title`, `nodes` array, `bounds` map), `classDefs` map, `extras` map, plus `nodeOrder` and `edgeOrder` arrays for deterministic serialization.
- `materializeModel(doc)` returns the canonical `BoardModel` (no positions); `materializeScene(doc)` adds positions/bounds. Both are pure and memoized with `observeDeep` + rAF throttling.
- Node size is computed from label/shape (`sizeNode`) and not stored; position lives on the node so it is removed with the node.
- Undo/redo uses `Y.UndoManager` scoped to local origin (`trackedOrigins: new Set([localOrigin])`, `captureTimeout: 500`, scope all root types), at least 50 steps, per user.
- MVP does not ship awareness/presence UI or IndexedDB/SQLite local stores; those belong to F-10/F-13. The client still keeps the Y.Doc in memory for reconnect/resync.

### Frontend architecture and design system

- Shell per `design.md`: 52 px topbar; 224 px left palette (52 px collapsed); flexible SVG canvas; 280 px right inspector (collapsible); 220–260 px bottom code/agent panel (collapsed by default after onboarding, toggled with `C`); 28 px status bar.
- Design tokens from `design.md` are the only source of colors, radii, typography, spacing, and elevation; components use semantic CSS variables only. Light theme is implemented; dark-theme token mapping is documented but not shipped in MVP.
- Typography: Inter Variable; monospace stack for Mermaid source and shortcuts. Icons: Lucide only. Component boundaries follow `design.md` §10 (`EditorShell`, `EditorTopbar`, `EditorWorkspace`, `ShapePalette`, `DiagramCanvas` with `CanvasViewport`/`NodeShape`/`EdgePath`/`ConnectionPort`/`SelectionOverlay`/`CanvasControls`, `InspectorPanel`, `CodePanel` tabs, `EditorStatusbar`).
- Canvas rendering: React renders SVG; node/edge components are memoized per id; drag uses rAF and commits position updates to Yjs on pointerup (with intermediate commits at most every 50 ms); viewport culling applies when zoom < 100% or nodes > 800.
- Zustand holds only ephemeral UI state (selection, viewport, hover, active tool, inspector draft, panel state); it is never synced.
- **Conflict resolution (PRD §1.9.2 vs `design.md`):** `design.md` is authoritative for editor UX. The code/agent panel is the bottom panel with tabs `Mermaid`, `Agent prompt`, `Validation`. The Mermaid tab is a read-only mirror of the canonical model; editing/importing Mermaid happens through the Import dialog (paste or file) with an Apply action. This supersedes PRD §1.9.2's editable right-side Mermaid tab and dirty-draft flow.
- **Conflict resolution (connector routing):** `BoardModel` has no routing-style field, and positions/routing are not semantic. MVP uses one predictable smooth routing with arrowheads and label halo; palette connector routing choices (straight/elbow/curved) are deferred until the model can represent them.
- Keyboard behavior follows `design.md` §7: undo/redo, delete, duplicate, select all, copy/paste, Escape, zoom in/out, fit, pan with Space+drag/middle mouse, plus `N` (new node), `L` (auto layout), `C` (code panel). Browser shortcuts are captured only when the editor has focus and the action is editing-related; text inputs keep native shortcuts.
- Accessibility: canvas gets `role="application"` only once the keyboard model is complete, paired with an accessible Outline view; every icon-only control has an accessible name; WCAG 2.1 AA contrast and visible `:focus-visible` rings.
- Responsive: ≥ 1280 px full shell; 1024–1279 px palette/inspector collapse independently; < 1024 px palette/inspector become drawers/sheets with read/view-first priority.
- i18n: lightweight dictionary (`id.ts`/`en.ts`) for Indonesian and English; code/identifiers are never translated.

### REST API (prefix `/v1`, JSON, session cookie or share token where noted)

- MVP endpoints: `GET /me`; `POST /auth/magic-link`; `GET /auth/oauth/:provider`; `GET/POST /workspaces`; `GET /workspaces/:wid/boards?q=&trash=`; `POST /workspaces/:wid/boards`; `GET /boards/:id`; `PATCH /boards/:id` (title/visibility, optimistic concurrency via `version`); `DELETE /boards/:id` (soft delete); `POST /boards/:id/restore` (added to satisfy trash restore in US-06); `POST /boards/:id/import`; `GET /boards/:id/export?format=mmd|prompt|json`; `POST /boards/:id/ws-token`; `GET/POST /boards/:id/share-links`; `DELETE /share-links/:id`; `GET /share/:token`; `GET /healthz`.
- Snapshot, template, and API-key endpoints from PRD §2.8 are Phase 2 and not built in the MVP.
- Error envelope: `{ error: { code, message, details? } }`; cursor pagination for lists; auth rate limit 10/min per IP; general per-user/workspace rate limits; sensitive actions (share create/revoke, board delete/restore) write `audit_logs`.
- `POST /workspaces/:wid/boards` accepts `{ title, mermaid? }`; when `mermaid` is present it is parsed with the canonical parser and the board is created with a laid-out scene.
- `GET /boards/:id/export` returns `text/plain` for `mmd`, `text/plain` for `prompt`, and the canonical `BoardModel` JSON for `json`, all produced by `@podmesh/model` functions.
- Export file download in the UI is named `diagram.mmd`.

### Auth, accounts, workspaces, boards

- Auth via better-auth: GitHub OAuth, Google OAuth, email magic link (Resend). Session cookie `httpOnly`, `SameSite=Lax`, `Secure`, 30 days. Short-lived JWT (5 min, EdDSA/HS256) only for WebSocket handshake upgrade.
- Signup auto-creates a personal workspace. Free plan: 1 workspace, 3 active (non-deleted) boards per workspace; hitting either limit shows an upgrade dialog, not a silent failure.
- Board dashboard: title, thumbnail, `updated_at`, title search; create/open/rename inline; trash view; restore within 30 days; daily in-process scheduled job permanently purges soft-deleted boards and related data after 30 days.
- Board thumbnail is generated client-side when idle as `{ svg: string }`, truncated to 4 KB, stored in `boards.thumbnail` as TEXT JSON.
- `boards.yjs_state` (BLOB) and `boards.mermaid` (TEXT projection) are written in the same SQLite transaction by the sync persist handler; `boards.version` increments each persist and is used for optimistic concurrency on REST `PATCH`.
- IDs are UUID v7 stored as TEXT; timestamps are INTEGER epoch milliseconds (`timestamp_ms` in Drizzle).

### Realtime sync and persistence (MVP: single-user cloud save + share-link editing)

- Hocuspocus 3 + Yjs binary protocol over WebSocket at `/sync`, hosted in the same single `server` process as the REST API (production `wss://api.podmesh.dev/sync`, local `ws://localhost:3001/sync`). No cross-instance fan-out, no sticky sessions, no Redis extension.
- Client obtains a 5-minute WS JWT from `POST /boards/:id/ws-token` using session cookie or share token. Claims: `sub`, `bid`, `role`, `sid`, `jti`, `iat`, `exp`, `typ: "ws"`. Token is sent in the first `Auth` frame, never in the query string; no Auth within 5 s → close `4001`.
- `onAuthenticate` verifies signature/exp/aud/bid, checks share link `revoked_at`/expiry directly in SQLite, checks in-memory rate limits, and stores connection context `{ connId, userId/guestId, role, color, boardId }`.
- Roles: owner > editor > viewer. Viewer receives sync but any update frame from a viewer is rejected and repeated violations close the connection.
- Sync initial handshake: server `SyncStep1` → client `SyncStep2` + `SyncStep1` → server `SyncStep2` → synced.
- Persist pipeline: debounce 2 s after last update; force flush every 30 s while dirty; flush when the last connection leaves the room; flush on graceful shutdown (max 10 s). Single `better-sqlite3` transaction (WAL, `BEGIN IMMEDIATE`) updates `yjs_state`, `mermaid` (via `serializeMermaid(materializeModel(doc))`), `version = version + 1`, `updated_at`; no advisory lock is needed because there is one writer process. Retry 3× with 200 ms → 1 s → 5 s backoff on `SQLITE_BUSY`/I/O errors; room stays dirty on failure and alerts fire.
- Room lifecycle: single-flight `loadPromise` reading `boards.yjs_state` from SQLite; LRU max 500 rooms or 5 min idle after last disconnect, evict only after successful persist; load timeout 5 s → close `1013`; missing board → close `4004`. No Redis owner heartbeat or handoff.
- Failure behavior: SQLite write failure keeps the room dirty in memory and retries; reads continue under WAL. On process restart, clients reconnect and re-sync from SQLite; a crash before persist can lose at most the last debounce window for clients that also disconnected (no local store in MVP).
- Limits/close codes per PRD §2.7.7: frame 256 KB (`4009`), 50 updates/s burst 100 (`4008`), document 5 MB (`4010` with `limit_warning`), 50 connections/room (`1013`), heartbeat ping 25 s/timeout 60 s, outbound buffer 1 MB for > 2 s (`1013`), auth timeout (`4001`), forbidden/revoked (`4003`), board missing (`4004`), normal (`1000`), going away (`1001`), try later (`1013`). Backpressure priority: Sync/Update > control; awareness/presence is deferred to F-10.
- Control events `BroadcastStateless`: `revoked`, `role_changed`, `board_deleted`, `board_renamed`, `limit_warning`, delivered via an in-process event bus to local connections (snapshot event is Phase 2).
- Reconnect: exponential backoff 0.5 → 1 → 2 → 4 → 8 → 10 s with ±20% jitter, unlimited while tab is active; always fetch a new ws-token on reconnect; do not retry on `4003`/`4004`/`1000`; reset on synced. No offline local store in MVP (F-13 is Phase 2).
- The `server` process runs in-process scheduled jobs (no queue/Redis): daily purge of soft-deleted boards older than 30 days; magic-link email is sent directly via Resend.

### Share links

- Token is 32 random bytes (base64url), stored as SHA-256 hash only; password is optional and hashed with argon2; role is `viewer` or `editor`; expiry optional 1/7/30 days; `revoked_at` for revocation.
- Share resolve `GET /share/:token` (public) returns board metadata and role (after password check) without requiring an account; web route `/share/:token` renders the board in viewer or guest-editor mode.
- Viewer mode: read-only WS role, mutation controls hidden/disabled, read-only badge, can pan/zoom, view and copy Mermaid source.
- Guest editor: anonymous identity with a generated guest id, displayed/recorded as `Guest` in audit/last-edited metadata; edits persist through the same Yjs persist pipeline. Version history attribution is Phase 2 (F-11).
- Revoke: `DELETE /share-links/:id` sets `revoked_at`, writes the audit log, and emits an in-process revoke event; the server closes matching local WS connections with `4003` immediately (well within 5 s), and `onAuthenticate` rejects the link from SQLite.

### Database (SQLite, MVP tables)

- Single SQLite file (production: persistent Fly volume, e.g. `data/podmesh.db`) accessed via `better-sqlite3` + Drizzle SQLite; WAL mode, `synchronous=NORMAL`, `busy_timeout=5000`, foreign keys on.
- `users`, `workspaces`, `workspace_members`, `boards`, `share_links`, `audit_logs` plus better-auth-managed auth/session tables.
- `board_snapshots` and `api_keys` tables are deferred to Phase 2 (F-11/F-14).
- Columns: UUID v7 stored as TEXT; timestamps as INTEGER epoch ms; `boards.yjs_state` BLOB; `boards.mermaid` TEXT; `boards.thumbnail` TEXT (JSON `{svg}`); `boards.version` INTEGER; `boards.deleted_at` INTEGER NULL; `share_links.password_hash` TEXT NULL.
- Indexes: partial index `boards(workspace_id, updated_at desc) where deleted_at is null`; unique index `share_links(token_hash)`.
- Soft-deleted boards are excluded from normal queries; trash query includes `deleted_at is not null` within 30 days.
- Migrations via drizzle-kit; run at startup/release (single node, brief restart accepted).

### Security and privacy

- Zod validation on all boundaries; body limit 1 MB; import limit 1 MB; WS frame 256 KB; document 5 MB.
- XSS: labels rendered via SVG text nodes/textContent; no `innerHTML` from user input; strict CSP `default-src 'self'`; export escapes `"` and `\`.
- Tenant isolation: every board query scoped by `workspace_id` and role checked in service layer + WS `onAuthenticate`; IDOR tests in CI.
- Rate limits: auth 10/min per IP; per-user/workspace/API abuse limits via an in-memory token bucket (single process; counters reset on restart); share password attempts limited.
- Secrets in environment/Fly secrets; never in repo. PII minimal (email, name). TLS in transit; provider at-rest encryption.
- Audit logs for login, share create/revoke, board delete/restore.

### Observability, deployment, analytics

- pino JSON logs with `request_id`/`conn_id`; OpenTelemetry spans for API requests and WS connect/persist (attributes `board_id`, `role`, never tokens); Sentry client/server; Prometheus metrics (`ws_connections_active`, `ws_connect_duration_ms`, `ws_auth_failures_total`, `ws_disconnect_reason_total`, `ws_message_bytes`, `ws_outbound_queue_depth`, `persist_duration_ms`, `persist_failures_total`, `room_load_duration_ms`, `room_evictions_total`, `export_requests_total{format}`, `http_request_duration_seconds`).
- Alerts: error rate > 1% for 5 min; persist failures > 0; WS reconnect spike > 20%/min; disk space > 80%; API p95 > 500 ms.
- Analytics events: `board_created`, `node_added`, `edge_added`, `group_created`, `layout_applied`, `code_applied`, `export_clicked{format}`, `prompt_copied`, `share_link_created`, `share_link_opened`.
- Deploy: Fly.io region `sin` (Singapore), 1 machine running the single `server` process with a persistent volume for the SQLite file; web static build served via Cloudflare Pages (or the same server); Litestream runs alongside the app in the container and replicates WAL to Cloudflare R2; brief restart downtime on deploy is accepted for MVP; `/healthz` (SQLite + disk); migrations at startup; graceful shutdown flushes dirty rooms (≤10 s). No Neon/Upstash.
- Environments: local (SQLite file, no external services), staging, production. CI: GitHub Actions typecheck/lint/vitest/playwright/build; preview per PR; deploy after green.
- Backup: Litestream continuous WAL replication to R2 (RPO seconds, retention 30 days), one documented restore drill (RTO 1 h, RPO 5 min), Fly volume snapshots optional. Status page + one-page incident runbook.
- **Scale-out trigger (SQLite → Postgres/Turso):** revisit when any of: need for a second app instance/HA, >300 concurrent WS connections, persist p95 >500 ms or SQLite write contention, database >5 GB or >10k boards. Migration target: Postgres (or Turso/LiteFS) behind the same Drizzle/service boundaries; keep SQL portable to contain the port. 99.9% monthly availability, multi-instance, rolling deploys, and 300 WS/instance load targets are GA goals, not MVP acceptance.

### Performance budgets

- 500 nodes / 750 edges: ≥ 50 fps drag at 1440×900 in Chrome on a mid-range laptop; 2,000 nodes: ≥ 30 fps; tab memory < 250 MB.
- Initial bundle < 250 KB gzip; editor lazy-loaded; Mermaid runtime loaded only when import/parse is needed.
- Server target: 1 vCPU / 512 MB Node handles ~300 active WS connections and ~150 aggregate updates/s; persist one board < 20 ms; SQLite WAL local write < 5 ms typical.

## Testing Decisions

A good test asserts observable behavior at a public boundary, not implementation details: given an input (model, HTTP request, WS session, browser action), assert the output or side effect (Mermaid text, API response, persisted board state, visible UI state). Tests should fail when behavior changes, not when internal structure is refactored.

### Seams (highest seam possible; preferred order)

1. **`@podmesh/model` public API seam** — pure functions (`parseCanonical`, `serializeMermaid`, `autoLayout`, `buildAgentPrompt`, `sizeNode`). Unit tests, round-trip corpus ≥ 150 snippets, fuzz generator, layout determinism tests, prompt snapshot tests; ≥ 90% coverage. This is the primary correctness seam for the Mermaid contract.
2. **REST API seam** — Fastify HTTP/inject against a real SQLite temp file per test (WAL mode); no testcontainers. Covers auth flows (session cookie, OAuth callback, magic link), RBAC, IDOR/tenant isolation, board CRUD/soft delete/restore/limit, share links (create/resolve/expire/password/revoke), export formats, rate limits, error envelope, audit logs.
3. **WebSocket sync seam** — real Hocuspocus clients against the single server process with a temp SQLite file. Covers auth frame/JWT/expiry, SyncStep1/2, viewer write rejection, persist debounce/version increment/projection, room load, revoke close within 5 s, close codes, reconnect/resync, SQLite write-failure dirty retention, process restart recovery, and no-lost-update after reconnect.
4. **Browser E2E seam** — Playwright against the built web app + single server + temp SQLite file. Covers Flow A (drag 3 shapes → connect → label → Copy Mermaid / export), Flow B (import valid, import invalid leaves canvas unchanged, unsupported-syntax warning), undo/redo, groups, auto layout, share viewer read-only, share editor guest, auth/board dashboard/trash, a11y axe (0 serious violations), and visual regression screenshots for the MVP states in `design.md` §11 (new empty board, diagram in progress, edge selected, Mermaid panel open, import dialog, read-only board, narrow viewport).
5. **Load/restart seam** — k6 + synthetic Yjs clients against the single-node server: 50 concurrent WS clients, 50 updates/s aggregate, persist p95 within budget, reconnect storm, process kill/restart recovery; Litestream restore drill script verifies RPO/RTO. The 300 WS/instance and 99.9% availability targets are deferred to GA.

No new seams below these are needed; component-level tests are allowed only for isolated UI logic that is awkward to reach through Playwright (for example keyboard shortcut mapping), and should not duplicate E2E coverage.

### Modules to test

- `packages/model`: codec, normalization, quoting/escaping, extras, layout, prompt builder, sizing, Zod schemas.
- `apps/server`: API handlers, auth/session, RBAC, board CRUD/trash/limit, share links, export, rate limits, audit; sync auth/room manager/persist pipeline/limits/close codes/revocation/graceful shutdown; scheduled jobs (email, purge) via integration tests.
- `apps/web`: Playwright E2E, axe, visual regression; unit tests for pure UI helpers only.
- Cross-cutting: IDOR suite in CI, XSS label suite, Litestream backup restore drill (manual/scripted runbook).

### Prior art

There is no test code in the repo yet (greenfield; only `PRD-podmesh.md` and `design.md`). The prototype's `mermaid-codec.js`/`layout.js` behavior described in the PRD is the reference for round-trip and layout expectations, but the prototype file is not in this repo. Tests are new and follow the table above.

## Out of Scope

- Phase 2/3 features: realtime collaboration UX and presence/cursors/selection (F-10), version history and snapshots (F-11), template gallery (F-12), offline mode with IndexedDB/SQLite local store (F-13), public REST API keys (F-14), comments (F-15), MCP server and CLI (F-16), other Mermaid diagram types (F-17), billing/SSO/audit-log UI (F-18), AI assist (F-19), Tauri Linux desktop AppImage (F-20).
- P1 sub-features inside F-07: prompt builder `detail` mode, export dialog filename rename, `.svg`/`.png`/`.json` file downloads (API `json` export remains).
- Dark theme implementation (light theme only; token mapping documented for pre-release), mobile-native editing, Windows/macOS desktop.
- Connector routing-style palette options (straight/elbow/curved) until the canonical model can represent them; manual node resizing (group resize is included); nested group membership beyond one parent per group; multi-window/desktop behavior.
- Server-side image rendering (Playwright worker pool), user-facing R2 asset storage, and arbitrary Mermaid import on the server (API import accepts canonical Mermaid only).
- Multi-instance deployment, high availability/rolling deploys, 99.9% monthly availability, and the 300 WS/instance load target (GA goals; see the scale-out trigger above).
- Presence/awareness UI, offline local persistence, and cross-device conflict UX beyond Yjs CRDT correctness.

## Further Notes

- **MVP datastore decision:** SQLite single-node (`better-sqlite3` + Drizzle, WAL) replaces PRD §2.3/§2.5/§2.7/§2.11's Postgres + Redis + multi-instance design for the MVP; Redis and Postgres are not part of the MVP stack. The `server` app merges PRD's api/realtime/worker. Litestream → R2 provides backups; the scale-out trigger and GA targets are recorded above.
- **Authoritative UI source:** `design.md` governs layout and interaction where it conflicts with `PRD-podmesh.md`. Resolved conflicts: bottom code/agent panel (not right panel), read-only Mermaid tab with Import dialog Apply (not editable tab), 11 canonical shapes (not 13), single deterministic edge routing.
- **No domain glossary or ADRs exist yet.** Vocabulary follows the PRD (`board`, `node`, `edge`, `group`, `canonical model`, `share link`, `snapshot`, `workspace`). Future ADRs should record the codec contract, Yjs schema, and realtime persistence decisions.
- **Prototype:** `whiteboard.html` referenced by the PRD is not present in this repo; implementation ports its codec/layout behavior from the PRD descriptions and test corpus.
- **Open product questions** from PRD §1.14 (comments at GA, sequence/ER timing, self-host realtime, data residency, public embed boards) do not block the MVP.
- **Release gate:** Phase 1 exit criteria are 10 design partners creating and exporting diagrams without help, `bun run test` green, and the Lampiran B MVP checklist satisfied for the in-scope items.
- **Tracker note:** No `docs/agents/issue-tracker.md` setup exists yet; this spec and its tickets use the local-markdown convention (`.scratch/podmesh-mvp/spec.md` and `.scratch/podmesh-mvp/issues/NN-slug.md`). Run `/setup-matt-pocock-skills` later to codify the tracker for future skills.
