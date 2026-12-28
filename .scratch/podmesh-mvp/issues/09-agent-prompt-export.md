# 09: Agent prompt export

**What to build:** A product engineer can copy the diagram as a ready-to-paste prompt for Claude Code/Cursor, or copy the raw Mermaid, in one click from the editor, with a working fallback on older browsers. See the MVP spec (`.scratch/podmesh-mvp/spec.md`), PRD US-05, §1.9.2, and Lampiran A.

**Blocked by:** 02 — Canonical model, Mermaid codec & prompt builder, 08 — Auto layout UI, Mermaid panel, import & export `.mmd`

**Status:** ready-for-agent

- [ ] Agent prompt tab in the code panel shows the output of `buildAgentPrompt` (concise mode): fenced `mermaid` block + rules, read-only
- [ ] One-click copy of the prompt with a confirmation toast; prompt updates when the diagram changes
- [ ] `Copy Mermaid` action in the editor copies raw `.mmd` and shows a toast
- [ ] Clipboard fallback to `execCommand('copy')` when the async clipboard fails; toast on success/failure
- [ ] Prompt and Mermaid copy use the same serializer/prompt builder as API export (no duplicated formatting logic)
- [ ] E2E: build a diagram, copy Mermaid, copy prompt, assert clipboard content and toast
