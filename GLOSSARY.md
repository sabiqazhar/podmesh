# Podmesh

Podmesh is a visual diagram editor whose canonical model round-trips to Mermaid.

## Language

**Vault**:
The top-level container for **Board files** and **Folders**. On web it is a workspace; on desktop it is a real folder on disk.
_Avoid_: project, library

**Local vault**:
A desktop **Vault** backed by a folder on disk. It is the canonical store for its **Local boards**.
_Avoid_: workspace, cloud vault

**Folder**:
A nested container for **Board files** and **Folders** inside a **Vault**. It has no diagram of its own.
_Avoid_: directory tree node

**Board file**:
One versioned, self-contained document in a **Local vault** that owns a board's canonical diagram, positions, viewport, and settings. Its file name is the board title.
_Avoid_: `.mmd` file, diagram file

**Local board**:
A board stored only in a **Local vault**. A **Local board** never connects to cloud sync.
_Avoid_: offline board, local file

**Cloud board**:
A board owned by a server-side workspace and synchronized over the Podmesh sync protocol. Importing a **Local board** creates a new **Cloud board**; it does not convert the local board.
_Avoid_: synced local board, remote file

**Trash**:
Soft-deleted **Board files** and **Folders**, kept for 30 days before permanent removal.
_Avoid_: recycle bin, deleted items

**Desktop shell**:
The native Linux window built with Tauri 2 that hosts the same editor UI as the web app and provides local vault, file, and app-state services.
_Avoid_: native app, wrapper
