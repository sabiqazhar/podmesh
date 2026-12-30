# 03: Auto layout engine

**What to build:** A pure layered auto-layout function in the shared model package that takes a diagram model and returns positions for all nodes and groups so a messy diagram becomes readable in one action, for all four directions, without changing the diagram's structure or Mermaid output. See the MVP spec (`.scratch/podmesh-mvp/spec.md`), PRD §1.9.3, and US-01/Flow A.

**Blocked by:** 02 — Canonical model, Mermaid codec & prompt builder

**Status:** ready-for-agent

- [x] Layered Sugiyama-style layout: longest-path layering, centered cross-axis ordering, rank gap 84 px, sibling gap 52 px, margin 56 px
- [x] TD/TB, LR, BT, and RL supported; BT/RL mirrored on the primary axis
- [x] Cycles handled with invisible seed nodes; self-loops do not affect layering
- [x] Output includes positions for nodes and bounds for groups; layout is deterministic for the same model
- [x] Layout never mutates the canonical model (positions only); nodes, edges, classes, and groups are unchanged
- [x] Unit tests cover each direction, a cycle, a self-loop, an empty diagram, disconnected nodes, and a group with members
