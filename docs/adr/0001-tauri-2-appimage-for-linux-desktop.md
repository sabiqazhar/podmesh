# Use Tauri 2 AppImage for the Linux desktop app

Podmesh needs a Linux desktop app that reuses the existing React editor, runs offline, keeps a small AppImage under 25 MB, and limits network and filesystem access. We chose Tauri 2 with WebKitGTK and a single x86_64 AppImage in a desktop app shell over Electron or a separate native UI. Electron is easier to ship but exceeds the size budget and broadens the runtime surface; a separate UI would fork editor behavior.
