# 02: Canonical model, Mermaid codec & prompt builder

**What to build:** A pure shared model package that is the single source of truth for diagram structure and its Mermaid representation. A diagram model can be serialized to deterministic Mermaid, parsed back from Mermaid without losing structure, sized for rendering, and converted into an agent prompt; the supported subset and normalization rules from PRD §1.9.1/§2.6 are enforced and proven by a round-trip corpus and fuzz tests. The package has no DOM dependency. See the MVP spec (`.scratch/podmesh-mvp/spec.md`), PRD §1.9.1, §1.9.2, §2.6, and Lampiran A.

**Blocked by:** 01 — Walking skeleton & monorepo foundation

**Status:** ready-for-agent

- [x] Canonical `BoardModel` type plus Zod schemas for Direction, Shape (11 shapes), Arrow, Stroke, nodes, edges, groups, and classDefs
- [x] Canonical parser for the supported subset: `flowchart`/`graph` header, TD/TB/BT/LR/RL, nodes + shapes, edges with 3 arrow ends × 3 strokes + labels (pipe and inline), `subgraph` (including empty), `classDef`, `class`, `style`, `linkStyle`
- [x] Serializer: header `flowchart <DIR>` (`TB`→`TD`, `graph`→`flowchart`); output order `classDef` → nodes outside groups → subgraphs → edges → `class` → node `style` → `linkStyle`; deterministic style key order; positions never serialized
- [x] Label quoting/escaping for `[]{}()|<>=;:"#`, `<br/>`/newlines, edge whitespace, backslash, and quotes; empty label or label equal to id emits a bare id; valid ids preserved, new ids `N1, N2, ...` / `g1, g2, ...`
- [x] Unsupported syntax preserved in `extras`, reported as warnings, and re-emitted at the end on export; unsupported shapes fall back to the nearest supported shape with a warning
- [x] `serialize(parse(x))` idempotent across a corpus of ≥150 snippets including brackets, quotes, newlines, unicode, emoji, self-loops, multi-edges, nested subgraphs, bare ids, and many classDefs
- [x] Fuzz test: random model → serialize → canonical parse → compare; output is deterministic
- [x] `sizeNode(label, shape)` returns stable dimensions; `buildAgentPrompt(model, opts)` returns the concise prompt (fenced `mermaid` block + rules: id = node name, edge label = condition, dotted = async, classDef = role, respect subgraph) deterministically
- [x] Package has no DOM dependency; ≥90% coverage; tests green in CI
