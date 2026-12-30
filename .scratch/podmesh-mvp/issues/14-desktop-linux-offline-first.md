# 14: Desktop Linux offline-first app (Tauri 2, AppImage)

**Status:** ready-for-agent

**Roadmap:** Offline-first desktop slice after MVP web editor and export (issues 01–09). Cloud offline cache and cloud sync follow in a later ticket.

## Problem Statement

Engineers on Linux want to use Podmesh as a normal desktop application without a browser, a running Podmesh server, or an internet connection. The current web editor stores vault data in browser localStorage, depends on the development or hosted web app, cannot open `.mmd` or board files from the Linux file manager, and cannot reliably save diagrams to a folder the user owns. Local diagram work is therefore tied to browser state and is not a dependable offline artifact.

## Solution

Ship an offline-first Linux desktop app using Tauri 2 and a single x86_64 AppImage. The desktop shell hosts the same React editor build as the web app and reuses the canonical model, Mermaid codec, layout, prompt builder, and editor UI.

In local mode, the app requires no account, no Podmesh server, and no network. The user chooses or creates a **Local vault**, which is a real folder on disk. Each **Local board** is a self-contained versioned **Board file** in that folder. The editor autosaves changes atomically, mirrors the vault folder tree, restores sessions after restart, opens `.mmd` files into new local boards from the file manager or drag-and-drop, exports `.mmd`, and copies Mermaid or the agent prompt to the clipboard. A second launch or file-open request focuses the existing app instance.

Cloud login, cloud board cache and merge, deep links, and signed auto-updates are deferred to the next desktop milestone.

## User Stories

1. As a Linux engineer, I want to run one x86_64 `.AppImage` with `chmod +x` and no root access, so that installing Podmesh is simple and portable.
2. As a Linux engineer, I want Podmesh to start without the Podmesh server or an internet connection, so that local diagram work is never blocked by network or backend state.
3. As a privacy-conscious user, I want local mode to send no network requests and load no remote content, so that my diagrams stay on my machine.
4. As a returning user, I want to choose an existing folder or create a new folder as a **Local vault**, so that I control where my diagrams live.
5. As a returning user, I want Podmesh to reopen the last active **Local vault** and list recent vaults, so that I can resume work quickly.
6. As a user with a moved or deleted vault folder, I want a clear error and a way to choose another folder, so that missing storage never causes a crash or silent data loss.
7. As a user, I want the vault tree to mirror the real folder on disk, including nested **Folders** and **Board files**, so that the app and the filesystem show the same structure.
8. As a user editing files outside Podmesh, I want external folder and file changes to refresh the tree without losing my active selection or tabs, so that disk and app stay in sync.
9. As a user, I want to create a **Local board** or **Folder** in the selected folder or at the vault root, so that organization follows my current context.
10. As a user, I want to rename a **Board file** or **Folder** inline from the tree, tab, or topbar, with the file name and display name staying consistent, so that names never drift.
11. As a user, I want clear inline validation for empty, duplicate, or invalid names, so that I cannot create broken filesystem paths.
12. As a user, I want to move **Board files** and **Folders** by drag-and-drop or a keyboard `Move to…` action, so that reorganization works with mouse or keyboard.
13. As a user, I want Podmesh to prevent moving a **Folder** into itself or a descendant, so that the vault tree stays valid.
14. As a user, I want deleting a **Board file** or **Folder** to move it to **Trash** with an undo toast, and a **Folder** with contents to move as one unit, so that deletion is safe.
15. As a user, I want **Trash** items kept for 30 days with restore and confirmed permanent deletion, so that accidental deletion is recoverable.
16. As a user, I want to open a **Board file** by click or `Enter`, reusing an existing tab when the board is already open, so that I never get duplicate sessions.
17. As a user, I want open session tabs, the active tab, expanded folders, and panel state restored per vault, so that reopening the app feels continuous.
18. As a user, I want to open a **Board file** from the Linux file manager or command line, so that Podmesh behaves like a normal document app.
19. As a user, I want a quick switcher (`Ctrl/Cmd + O`) to find and open **Board files** by name or folder path, so that large vaults stay fast to navigate.
20. As a user, I want all web MVP editor features to work in the desktop app, including the palette, connectors, groups, inline editing, inspector, auto layout, undo/redo, multi-select, clipboard, and validation, so that desktop has editor parity.
21. As a user, I want creating, editing, moving, and deleting diagram items to save into the **Board file**, including node positions, group bounds, direction, grid setting, and viewport, so that my diagram looks the same after restart.
22. As a user, I want edits to autosave to the **Board file** within 2 seconds and on tab switch or app close, so that normal quitting never loses work.
23. As a user, I want the topbar to show `Saved locally`, `Saving…`, `Unsaved changes`, or `Local save failed`, so that save state is always clear.
24. As a user, I want saves to be atomic so that a crash or power loss never leaves a half-written or corrupted **Board file**, so that previous valid data survives.
25. As a user, I want a failed local save to keep my edits in memory, show a clear error, allow retry, and preserve a recovery draft, so that disk errors do not silently destroy work.
26. As a user, I want a corrupt, malformed, or newer-version **Board file** to show a clear error and stay untouched, while other boards still open, so that one bad file does not break the vault.
27. As a user, I want an externally changed open board to reload when I have no unsaved local edits, and to show a keep-local-or-reload choice when I do, so that external edits never silently overwrite my work.
28. As a user, I want to open a `.mmd` file from the file manager, command line, or by dragging it onto the window and get a new **Local board** in the active or selected folder, so that Mermaid files enter my vault directly.
29. As a user opening an invalid `.mmd` file, I want a line-aware error and no new board or changed vault state, so that failed imports are harmless.
30. As a user importing unsupported Mermaid syntax, I want the new board to keep supported content, preserve unsupported lines in extras, and show warnings, so that the import is transparent.
31. As a user, I want a unique file name when importing a `.mmd` whose name already exists, so that existing boards are never overwritten.
32. As a user dragging a `.podmesh` board file onto the window, I want it to open in Podmesh, activating its parent vault when needed, so that external board files open directly.
33. As a user, I want to export the current board as `.mmd` through a native save dialog with a default name based on the board title, so that export works offline and I choose the destination.
34. As a user, I want Copy Mermaid and Copy agent prompt to work offline through the clipboard with a fallback and clear toast, so that agent export works without a network.
35. As a user, I want auto layout, Mermaid validation, import, export, and prompt generation to work fully offline with the same canonical model behavior as web, so that output is consistent across platforms.
36. As a user, I want **Local boards** to never show login prompts, sync badges, or WebSocket connection attempts, so that offline mode is predictable and private.
37. As a user, I want launching Podmesh a second time or opening a file while it is running to focus the existing window and handle the request, so that only one app instance owns my vault.
38. As a user, I want `.podmesh` and `.mmd` file associations declared by the app package, with documented registration where the desktop environment does not integrate AppImages automatically, so that opening files from the file manager works when the OS supports it.
39. As a user, I want Podmesh to use native dialogs for choosing a vault, importing, and exporting, with cancel and `Escape` leaving state unchanged, so that file operations feel native and safe.
40. As a user, I want window bounds, active vault, tabs, and panel state restored after restart, so that the desktop session feels stable.
41. As a user, I want the AppImage to stay under 25 MB, start in under 2 seconds on an SSD, and use under 150 MB idle memory, so that the desktop app stays lightweight.
42. As a Linux user on Ubuntu 22.04+, Debian 12+, or Fedora 38+, I want documented WebKitGTK 4.1 and FUSE requirements plus an `--appimage-extract-and-run` fallback, so that I can run Podmesh across supported distros.
43. As a security-conscious user, I want the desktop shell to host only local assets with a strict CSP and filesystem access limited to the chosen vault and app data, so that the app cannot read or send arbitrary files.
44. As a user, I want board files to remain portable when I copy or back up the vault folder or remove app state, so that my diagrams do not depend on hidden application storage.
45. As a user, I want keyboard navigation, focus rings, accessible names, and keyboard alternatives for vault actions to work in the desktop shell, so that the desktop app matches web accessibility.
46. As a developer, I want AppImage builds and smoke tests in CI on the Linux baseline, so that every change is verified as a runnable desktop artifact.
47. As a developer, I want a short `docs/` note for Linux build dependencies, local development, AppImage packaging, file associations, and FUSE fallback, so that setup is repeatable.
48. As a developer, I want tests for vault and board file behavior against real temporary folders and app-level smoke tests for the packaged app, so that desktop behavior is proven at high seams.

## Implementation Decisions

- **Shell and reuse:** Add a desktop shell app using Tauri 2 (Rust) and WebKitGTK. It hosts the same editor build and UI as the web app; editor behavior is not forked. Tauri provides window lifecycle, native dialogs, filesystem access for the vault, SQLite app state, single-instance handling, file open arguments, and clipboard integration where needed.
- **Packaging:** Build one x86_64 AppImage on an Ubuntu 22.04 baseline. Declare `.podmesh` and `.mmd` associations in bundle metadata. Document WebKitGTK 4.1, FUSE 2/3, AppImage integration limits, and the `--appimage-extract-and-run` fallback.
- **Domain boundary:** **Local boards** and **Cloud boards** are distinct board types sharing the canonical editor model. A **Local board** never opens a cloud sync connection. Importing a local board to a workspace later copies its content into a new cloud board. Cloud authentication, workspaces, cloud board storage, offline cache, and merge are out of scope for this ticket.
- **Local vault storage:** A **Local vault** is a real folder chosen by the user. **Board file** content is the canonical store for a **Local board**; SQLite is not the source of truth for local board content. The vault tree mirrors disk and shows folders plus `.podmesh` board files; hidden app-managed directories are excluded.
- **Board file format:** A versioned UTF-8 JSON document with a validation schema. It embeds the canonical `BoardModel` data (direction, nodes, edges, groups, class definitions, extras, styles) plus scene-only data (node positions, group bounds), viewport, and grid setting. The board title comes from the file name, not a duplicated field. Unknown newer format versions and invalid data are rejected with a clear error and never rewritten automatically.
- **Runtime projection:** Opening a board file validates it, seeds the Yjs editor document deterministically with preserved ids and ordering, and restores positions and viewport. Saving materializes the canonical model and scene back to the board file schema. The existing `@podmesh/model` codec stays the single Mermaid serializer, parser, layout, prompt, and size authority.
- **Atomic local save:** Writes go to a temporary file in the same directory, flush, then atomically replace the target file. Keep the previous valid file until replacement succeeds. Autosave is debounced to at most 2 seconds and flushes on tab switch, board close, window close, and app quit. Save state transitions through `Unsaved changes`, `Saving…`, `Saved locally`, and `Local save failed`.
- **Recovery drafts:** App-state SQLite stores recent vault paths, active vault, per-vault session UI state (open tabs, active board, expanded folders, panel state), window bounds, and short-lived recovery drafts for dirty boards. A recovery draft clears after a successful board file write and is offered when a previous save failed or the app exited before writing.
- **Filesystem synchronization:** Watch the active vault recursively with debounced events. Refresh the tree without dropping selection or tabs. Ignore the app's own save events. For an open board changed externally, reload when clean; when dirty, keep local state and show a conflict choice instead of overwriting.
- **Vault operations:** Create, rename, move, delete, restore, and purge operations run against the real vault folder. Rename commits on `Enter` or blur and cancels on `Escape`, with existing validation rules (trim, 1–80 characters, no `/` or `\`, no duplicate siblings). Moving a folder into itself or a descendant is rejected. **Trash** is an app-managed hidden folder inside the vault with metadata for original path and deletion time; folder deletion and restore apply to the whole subtree, and purge runs after 30 days. Unsupported files are ignored and never modified.
- **Platform adapter seam:** Move vault and session storage behind a platform interface in the shared client layer instead of direct browser localStorage calls in the editor. The web adapter preserves existing localStorage behavior; the desktop adapter calls the Tauri vault, board file, app-state, dialog, and clipboard services. The editor shell consumes the interface and stays platform-neutral.
- **Native dialogs and paths:** Choosing a vault, creating a vault folder, choosing an export destination, and error dialogs use native dialogs. Filesystem commands accept only paths inside the selected vault or the app data directory. App startup accepts an optional vault path and file arguments so OS file opens and automated tests work without native dialogs.
- **Mermaid import and export:** `.mmd` open from file manager, command line, or drag-and-drop uses the same Mermaid import pipeline as web (lazy Mermaid 11 parsing in the webview, canonical validation and `extras` preservation). A new board file is created only after successful parse; invalid input shows a line-aware error and changes nothing. Unique names use a numeric suffix. Export uses the native save dialog and the shared deterministic serializer, defaulting to `<board-title>.mmd`.
- **OS integration:** Use single-instance handling so a second launch or file-open request focuses the existing window and is processed by the same app. `.podmesh` opens its board and activates the containing vault when needed. `.mmd` imports into the active selected folder or prompts for a vault when none is active. `podmesh://` deep links and updater integration are deferred.
- **Security:** Local assets only, strict CSP (`default-src 'self'`), no remote content, no network calls in local mode, and narrow Tauri capabilities. Enable only the filesystem/scoped commands needed for vault operations and app state; do not expose a broad shell or unrestricted filesystem plugin.
- **Clipboard:** Reuse the web copy paths for Mermaid and agent prompt and add a desktop clipboard adapter when browser clipboard access fails, preserving the confirmation/error toasts.

## Testing Decisions

- **Good tests:** Test observable behavior at public boundaries: board files on disk, vault tree operations, save/restore/recovery behavior, Mermaid import/export results, window/session state, and the packaged app flow. Do not assert internal React state, tauri command names, SQLite table layout, or implementation structure.
- **Proposed seam 1 — desktop storage and vault service:** Exercise the desktop platform adapter through a temporary vault folder and temporary app-state SQLite database. Cover board file schema validation, canonical model plus positions/viewport round-trip, atomic save and failed-save recovery draft, corrupt/newer files, tree mirroring and external changes, rename/move validation, trash/restore/purge, session state, and `.mmd`/`.podmesh` open resolution. This is the highest seam below the UI and covers filesystem semantics without driving native dialogs.
- **Proposed seam 2 — packaged app flow:** Run the built AppImage under `xvfb` in CI and drive it through WebDriver/Tauri driver (or reuse the Playwright/webdriver harness once issue 13 lands). Start with no server running and a temporary vault, then verify offline launch, board create/open, node/edge/group editing, save, restart restore, `.mmd` import, export/copy, single-instance file open, and no outbound network access. Measure AppImage size, cold start, and idle memory against the budget.
- **Existing tests to preserve:** Keep `packages/model` tests as the codec/layout/prompt contract, existing web editor tests green after the platform adapter refactor, and add a web adapter test proving localStorage vault behavior is unchanged.
- **Prior art:** Reuse the temporary SQLite integration style from server tests, the pure-model corpus/fuzz tests from the model package, and the existing Vitest/SSR rendering tests for web shell behavior.
- **CI:** Add a Linux job on the Ubuntu 22.04 baseline that installs Tauri/WebKitGTK build dependencies, runs Rust tests, builds the AppImage, and runs the packaged-app smoke test under `xvfb`. The artifact check fails if the AppImage is 25 MB or larger. Cold start and idle memory are recorded in the smoke output and checked against the budget.

## Out of Scope

- Cloud login, accounts, workspaces, board dashboard, share links, realtime collaboration, and server API changes.
- **Cloud board** offline cache, Yjs merge on reconnect, WebSocket sync, and importing a **Local board** into a workspace.
- `podmesh://board/<id>` deep links, which depend on cloud board identity.
- Signed opt-in auto-updates, update endpoints, and release signing.
- Windows, macOS, arm64 AppImage, Flatpak, deb, rpm, snap, or other Linux formats.
- Moving or migrating existing browser localStorage vaults into a **Local vault**.
- New diagram types, features beyond MVP editor/export parity, or server-side Mermaid import.

## Further Notes

- This ticket covers the offline-first subset of PRD US-12 and F-20. Remaining US-12 acceptance items (cloud cache/merge, deep link, signed opt-in updates) belong to the follow-up desktop cloud milestone.
- ADR 0002 supersedes the PRD wording that local boards are stored permanently in SQLite. SQLite remains the app-state and later cloud-cache store; local board content lives in **Board files** in the **Local vault**.
- The current machine lacks `webkit2gtk-4.1`, so local Tauri builds need Linux build dependencies installed and documented.
- File associations on AppImage depend on desktop integration. Drag-and-drop and command-line file opens must work even when automatic MIME registration is unavailable.
- Coordinate with issue 13 if its Playwright/CI harness lands before this ticket; reuse it rather than adding a second E2E stack.
