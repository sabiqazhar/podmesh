import { describe, expect, it } from 'vitest';
import { MermaidParseError, parseMermaid } from './parse';
import { serializeMermaid } from './serialize';
import { sizeNode } from './size';
import type { BoardModel } from './types';

const emptyModel: BoardModel = {
  version: 1,
  direction: 'TD',
  nodes: [],
  edges: [],
  groups: [],
  classDefs: [],
};

describe('parseMermaid', () => {
  it('throws with line information on a bad header', () => {
    expect(() => parseMermaid('hello world')).toThrow(MermaidParseError);
    try {
      parseMermaid('hello world');
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(MermaidParseError);
      expect((e as MermaidParseError).line).toBe(1);
      expect((e as MermaidParseError).message).toContain('line 1');
    }
  });

  it('throws on empty source', () => {
    expect(() => parseMermaid('')).toThrow(MermaidParseError);
    expect(() => parseMermaid('%% only a comment\n')).toThrow(MermaidParseError);
  });

  it('auto-declares edge endpoints as bare nodes', () => {
    const { model } = parseMermaid('flowchart TD\nA --> B');
    expect(model.nodes.map((n) => n.id)).toEqual(['A', 'B']);
    expect(model.nodes[0]?.label).toBe('A');
    expect(model.nodes[0]?.shape).toBe('rect');
    expect(model.edges).toHaveLength(1);
  });

  it('parses all 11 shapes', () => {
    const { model } = parseMermaid(
      [
        'flowchart TD',
        'R[r]',
        'O(o)',
        'S([s])',
        'UB[[u]]',
        'CY[(c)]',
        'CI((ci))',
        'D{d}',
        'H{{h}}',
        'AS>a]',
        'P[/p/]',
        'T[/t\\]',
      ].join('\n'),
    );
    const shapes = model.nodes.map((n) => n.shape);
    expect(shapes).toEqual([
      'rect',
      'round',
      'stadium',
      'subroutine',
      'cylinder',
      'circle',
      'diamond',
      'hexagon',
      'asymmetric',
      'parallelogram',
      'trapezoid',
    ]);
  });

  it('parses quoted labels with escapes and entities', () => {
    const { model } = parseMermaid('flowchart TD\nA["say \\"hi\\"" ]\nB[#quot;raw#quot;]');
    expect(model.nodes[0]?.label).toBe('say "hi"');
    expect(model.nodes[1]?.label).toBe('"raw"');
  });

  it('decodes <br/> into newlines', () => {
    const { model } = parseMermaid('flowchart TD\nA["one<br/>two"]');
    expect(model.nodes[0]?.label).toBe('one\ntwo');
  });

  it('falls back to rect for unsupported shapes with a warning', () => {
    const { model, warnings } = parseMermaid('flowchart TD\nA((("weird")))');
    expect(warnings.some((w) => w.code === 'shape-fallback')).toBe(true);
    expect(model.nodes[0]?.shape).toBe('rect');
  });

  it('reports unsupported syntax as warnings and keeps extras in source order', () => {
    const { model, warnings } = parseMermaid(
      'flowchart TD\nA --> B\nclick A "http://x"\n%%{init: {"theme":"dark"}}%%',
    );
    expect(model.extras).toEqual(['click A "http://x"', '%%{init: {"theme":"dark"}}%%']);
    expect(warnings.filter((w) => w.code === 'unsupported-syntax')).toHaveLength(2);
    expect(warnings[0]?.line).toBe(3);
  });

  it('preserves a non-flowchart source entirely in extras with a warning', () => {
    const { model, warnings } = parseMermaid('sequenceDiagram\nA->>B: hi');
    expect(model.nodes).toHaveLength(0);
    expect(model.extras).toEqual(['sequenceDiagram', 'A->>B: hi']);
    expect(warnings[0]?.code).toBe('non-flowchart');
  });

  it('parses pipe and inline edge labels identically', () => {
    const a = parseMermaid('flowchart TD\nA -->|go| B');
    const b = parseMermaid('flowchart TD\nA -- go --> B');
    expect(a.model.edges[0]?.label).toBe('go');
    expect(b.model.edges[0]?.label).toBe('go');
    expect(a.model.edges[0]?.arrow).toBe(b.model.edges[0]?.arrow);
    expect(a.model.edges[0]?.stroke).toBe(b.model.edges[0]?.stroke);
  });

  it('parses all 9 edge operator combinations', () => {
    const src = [
      'flowchart TD',
      'a1 --> a2',
      'b1 --- b2',
      'c1 <--> c2',
      'd1 -.-> d2',
      'e1 -.- e2',
      'f1 <-.-> f2',
      'g1 ==> g2',
      'h1 === h2',
      'i1 <==> i2',
    ].join('\n');
    const { model } = parseMermaid(src);
    expect(model.edges.map((e) => `${e.arrow}/${e.stroke}`)).toEqual([
      'arrow_point/normal',
      'arrow_open/normal',
      'double_arrow_point/normal',
      'arrow_point/dotted',
      'arrow_open/dotted',
      'double_arrow_point/dotted',
      'arrow_point/thick',
      'arrow_open/thick',
      'double_arrow_point/thick',
    ]);
  });

  it('maps linkStyle indices onto edges and warns out of range', () => {
    const { model, warnings } = parseMermaid(
      'flowchart TD\nA --> B\nA --> C\nlinkStyle 1 stroke:#f00\nlinkStyle 7 stroke:#0f0',
    );
    expect(model.edges[0]?.styles).toBeUndefined();
    expect(model.edges[1]?.styles).toEqual({ stroke: '#f00' });
    expect(warnings.some((w) => w.code === 'link-style-index-out-of-range')).toBe(true);
  });

  it('applies linkStyle default to every edge', () => {
    const { model } = parseMermaid(
      'flowchart TD\nA --> B\nA --> C\nlinkStyle default stroke-width:2px',
    );
    expect(model.edges[0]?.styles).toEqual({ 'stroke-width': '2px' });
    expect(model.edges[1]?.styles).toEqual({ 'stroke-width': '2px' });
  });

  it('parses nested subgraphs into nested group membership', () => {
    const { model } = parseMermaid('flowchart TD\nsubgraph outer\nA\nsubgraph inner\nB\nend\nend');
    expect(model.groups).toHaveLength(2);
    const outer = model.groups.find((g) => g.id === 'outer');
    const inner = model.groups.find((g) => g.id === 'inner');
    expect(outer?.nodes).toEqual(['A', 'inner']);
    expect(inner?.nodes).toEqual(['B']);
    expect(model.nodes.find((n) => n.id === 'B')).toBeDefined();
  });

  it('generates ids for anonymous subgraphs', () => {
    const { model } = parseMermaid('flowchart TD\nsubgraph\nA\nend');
    expect(model.groups[0]?.id).toMatch(/^g\d+$/);
    expect(model.groups[0]?.nodes).toEqual(['A']);
  });

  it('keeps a later explicit label for a node declared bare first', () => {
    const { model } = parseMermaid('flowchart TD\nA --> B\nB[Named]');
    expect(model.nodes.find((n) => n.id === 'B')?.label).toBe('Named');
  });

  it('merges duplicate class assignments', () => {
    const { model } = parseMermaid(
      'flowchart TD\nclassDef a fill:#111\nclassDef b stroke:#222\nA\nclass A a\nclass A b',
    );
    expect(model.nodes[0]?.classes).toEqual(['a', 'b']);
    expect(model.classDefs).toHaveLength(2);
  });

  it('rolls back partial statements so failures leave no edges', () => {
    const { model } = parseMermaid('flowchart TD\nA --> B --o C');
    expect(model.edges).toHaveLength(0);
    expect(model.extras).toEqual(['A --> B --o C']);
  });

  it('does not create nodes when an edge references a subgraph id', () => {
    const { model } = parseMermaid('flowchart TD\nsubgraph s\nA\nend\ns --> B');
    expect(model.nodes.map((n) => n.id)).toEqual(['A']);
    expect(model.edges).toHaveLength(0);
    expect(model.extras).toEqual(['s --> B']);
  });

  it('splits multiple statements on semicolons', () => {
    const { model } = parseMermaid('flowchart TD\nA; B[label]; C --> D');
    expect(model.nodes.map((n) => n.id)).toEqual(['A', 'B', 'C', 'D']);
    expect(model.edges).toHaveLength(1);
  });

  it('ignores comments', () => {
    const { model } = parseMermaid('flowchart TD\n%% note\nA --> B %% trailing');
    expect(model.nodes).toHaveLength(2);
    expect(model.extras).toBeUndefined();
  });
});

describe('serializeMermaid', () => {
  it('emits bare ids for empty labels and labels equal to the id', () => {
    const model: BoardModel = {
      ...emptyModel,
      nodes: [
        { id: 'A', label: '', shape: 'rect', classes: [], styles: {} },
        { id: 'B', label: 'B', shape: 'diamond', classes: [], styles: {} },
        { id: 'C', label: 'Named', shape: 'rect', classes: [], styles: {} },
      ],
    };
    const text = serializeMermaid(model).text;
    expect(text).toContain('A');
    expect(text).toContain('B');
    expect(text).toContain('C[Named]');
    expect(text).not.toContain('C[C]');
  });

  it('quotes labels containing special characters and escapes quotes and backslashes', () => {
    const model: BoardModel = {
      ...emptyModel,
      nodes: [
        { id: 'A', label: 'a(b) [c] {d}', shape: 'rect', classes: [], styles: {} },
        { id: 'B', label: 'say "hi"', shape: 'rect', classes: [], styles: {} },
        { id: 'C', label: 'back\\slash', shape: 'rect', classes: [], styles: {} },
        { id: 'D', label: 'multi\nline', shape: 'rect', classes: [], styles: {} },
      ],
    };
    const text = serializeMermaid(model).text;
    expect(text).toContain('A["a(b) [c] {d}"]');
    expect(text).toContain('B["say #quot;hi#quot;"]');
    expect(text).toContain('C["back#92;slash"]');
    expect(text).toContain('D["multi<br/>line"]');
  });

  it('emits style keys in sorted order', () => {
    const model: BoardModel = {
      ...emptyModel,
      nodes: [
        {
          id: 'A',
          label: 'A',
          shape: 'rect',
          classes: [],
          styles: { 'stroke-width': '4px', fill: '#fff', color: '#000' },
        },
      ],
    };
    const text = serializeMermaid(model).text;
    expect(text).toContain('style A color:#000,fill:#fff,stroke-width:4px');
  });

  it('remaps invalid and reserved node ids with warnings', () => {
    const model: BoardModel = {
      ...emptyModel,
      nodes: [
        { id: 'ok_1', label: 'x', shape: 'rect', classes: [], styles: {} },
        { id: 'bad id', label: 'y', shape: 'rect', classes: [], styles: {} },
        { id: 'end', label: 'z', shape: 'rect', classes: [], styles: {} },
      ],
      edges: [
        { id: 'e1', from: 'ok_1', to: 'bad id', arrow: 'arrow_point', stroke: 'normal', label: '' },
      ],
    };
    const { text, warnings } = serializeMermaid(model);
    expect(text).toContain('N1');
    expect(text).toContain('N2');
    expect(text).toContain('ok_1 --> N1');
    expect(warnings.filter((w) => w.code === 'id-remapped')).toHaveLength(2);
  });

  it('re-emits extras at the end', () => {
    const model: BoardModel = {
      ...emptyModel,
      nodes: [{ id: 'A', label: 'A', shape: 'rect', classes: [], styles: {} }],
      extras: ['click A "http://x"', '%%{init: {"theme":"dark"}}%%'],
    };
    const text = serializeMermaid(model).text;
    const lines = text.split('\n');
    expect(lines[lines.length - 2]).toBe('click A "http://x"');
    expect(lines[lines.length - 1]).toBe('%%{init: {"theme":"dark"}}%%');
  });

  it('serializes edge styles as linkStyle lines in edge order', () => {
    const model: BoardModel = {
      ...emptyModel,
      nodes: [
        { id: 'A', label: 'A', shape: 'rect', classes: [], styles: {} },
        { id: 'B', label: 'B', shape: 'rect', classes: [], styles: {} },
        { id: 'C', label: 'C', shape: 'rect', classes: [], styles: {} },
      ],
      edges: [
        { id: 'e1', from: 'A', to: 'B', arrow: 'arrow_point', stroke: 'normal', label: '' },
        {
          id: 'e2',
          from: 'B',
          to: 'C',
          arrow: 'arrow_point',
          stroke: 'normal',
          label: '',
          styles: { stroke: '#f00' },
        },
      ],
    };
    const text = serializeMermaid(model).text;
    expect(text).toContain('linkStyle 1 stroke:#f00');
    expect(text).not.toContain('linkStyle 0');
  });

  it('uses the dotted/thick double-arrow syntax', () => {
    const mk = (
      arrow: BoardModel['edges'][number]['arrow'],
      stroke: BoardModel['edges'][number]['stroke'],
    ) =>
      serializeMermaid({
        ...emptyModel,
        nodes: [
          { id: 'A', label: 'A', shape: 'rect', classes: [], styles: {} },
          { id: 'B', label: 'B', shape: 'rect', classes: [], styles: {} },
        ],
        edges: [{ id: 'e1', from: 'A', to: 'B', arrow, stroke, label: '' }],
      }).text;
    expect(mk('double_arrow_point', 'dotted')).toContain('A <-.-> B');
    expect(mk('double_arrow_point', 'thick')).toContain('A <==> B');
    expect(mk('arrow_open', 'dotted')).toContain('A -.- B');
    expect(mk('arrow_open', 'thick')).toContain('A === B');
  });

  it('writes pipe labels for every edge kind', () => {
    const text = serializeMermaid({
      ...emptyModel,
      nodes: [
        { id: 'A', label: 'A', shape: 'rect', classes: [], styles: {} },
        { id: 'B', label: 'B', shape: 'rect', classes: [], styles: {} },
      ],
      edges: [
        { id: 'e1', from: 'A', to: 'B', arrow: 'arrow_point', stroke: 'dotted', label: 'async' },
      ],
    }).text;
    expect(text).toContain('A -.->|async| B');
  });

  it('is deterministic for identical models', () => {
    const model: BoardModel = {
      ...emptyModel,
      nodes: [
        { id: 'A', label: 'A', shape: 'rect', classes: [], styles: {} },
        { id: 'B', label: 'B', shape: 'rect', classes: [], styles: {} },
      ],
      edges: [{ id: 'e1', from: 'A', to: 'B', arrow: 'arrow_point', stroke: 'normal', label: '' }],
    };
    expect(serializeMermaid(model).text).toBe(serializeMermaid(model).text);
    expect(serializeMermaid({ ...model }).text).toBe(serializeMermaid(model).text);
  });

  it('serializes group titles with quoting when needed', () => {
    const text = serializeMermaid({
      ...emptyModel,
      nodes: [{ id: 'A', label: 'A', shape: 'rect', classes: [], styles: {} }],
      groups: [{ id: 'g1', title: 'My: Zone', nodes: ['A'] }],
    }).text;
    expect(text).toContain('subgraph g1["My: Zone"]');
  });

  it('remaps invalid group ids and nested groups consistently', () => {
    const text = serializeMermaid({
      ...emptyModel,
      nodes: [{ id: 'A', label: 'A', shape: 'rect', classes: [], styles: {} }],
      groups: [
        { id: 'outer zone', title: 'Outer', nodes: ['A'] },
        { id: 'g2', title: '', nodes: [] },
      ],
    });
    expect(text.text).toContain('subgraph g1[Outer]');
    expect(text.text).toContain('subgraph g2');
    expect(text.warnings.some((w) => w.code === 'id-remapped')).toBe(true);
  });

  it('emits classDef without styles when the style map is empty', () => {
    const text = serializeMermaid({
      ...emptyModel,
      classDefs: [{ name: 'bare', styles: {} }],
    }).text;
    expect(text).toContain('classDef bare');
  });
});

describe('sizeNode', () => {
  it('returns stable dimensions for the same input', () => {
    const a = sizeNode('Hello World', 'rect');
    const b = sizeNode('Hello World', 'rect');
    expect(a).toEqual(b);
  });

  it('respects minimum sizes per shape', () => {
    expect(sizeNode('', 'rect').width).toBeGreaterThanOrEqual(80);
    expect(sizeNode('', 'circle').width).toBeGreaterThanOrEqual(60);
    expect(sizeNode('', 'diamond').width).toBeGreaterThanOrEqual(100);
    expect(sizeNode('', 'cylinder').height).toBeGreaterThanOrEqual(54);
  });

  it('grows with longer labels', () => {
    const small = sizeNode('ab', 'rect');
    const big = sizeNode('a'.repeat(40), 'rect');
    expect(big.width).toBeGreaterThan(small.width);
    expect(big.height).toBeGreaterThan(small.height);
  });

  it('gives diamonds extra width and circles a square box', () => {
    const d = sizeNode('decision', 'diamond');
    const r = sizeNode('decision', 'rect');
    expect(d.width).toBeGreaterThan(r.width);
    const c = sizeNode('node', 'circle');
    expect(c.width).toBe(c.height);
  });

  it('wraps long single-word labels into multiple lines', () => {
    const long = sizeNode('x'.repeat(60), 'rect');
    const short = sizeNode('x'.repeat(10), 'rect');
    expect(long.height).toBeGreaterThan(short.height);
  });

  it('wraps multi-word labels and long words at the wrap column', () => {
    const words = sizeNode('alpha beta gamma delta epsilon zeta eta theta', 'rect');
    expect(words.height).toBeGreaterThan(sizeNode('alpha beta', 'rect').height);
    const longWord = sizeNode('x'.repeat(80), 'round');
    expect(longWord.height).toBeGreaterThan(sizeNode('short', 'round').height);
  });
});
