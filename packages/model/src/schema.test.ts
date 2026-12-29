import { describe, expect, it } from 'vitest';
import {
  ArrowSchema,
  BoardModelSchema,
  DirectionSchema,
  ShapeSchema,
  StrokeSchema,
  validateBoardModel,
} from './schema';
import {
  decodeEntities,
  decodeLineBreaks,
  encodeLineBreaks,
  escapeQuotedLabel,
  formatLabel,
  isValidMermaidId,
  needsQuoting,
  readQuotedString,
} from './quote';
import { CANONICAL_MODEL_VERSION } from './index';

describe('Zod schemas', () => {
  it('accepts the 11 canonical shapes only', () => {
    for (const s of [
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
    ]) {
      expect(ShapeSchema.safeParse(s).success).toBe(true);
    }
    expect(ShapeSchema.safeParse('doublecircle').success).toBe(false);
  });

  it('accepts the 4 directions and rejects TB as a stored value', () => {
    for (const d of ['TD', 'BT', 'LR', 'RL'])
      expect(DirectionSchema.safeParse(d).success).toBe(true);
    expect(DirectionSchema.safeParse('TB').success).toBe(false);
  });

  it('validates arrows and strokes', () => {
    for (const a of ['arrow_point', 'arrow_open', 'double_arrow_point']) {
      expect(ArrowSchema.safeParse(a).success).toBe(true);
    }
    for (const s of ['normal', 'dotted', 'thick']) {
      expect(StrokeSchema.safeParse(s).success).toBe(true);
    }
    expect(ArrowSchema.safeParse('circle').success).toBe(false);
  });

  it('validates a full board model and rejects wrong versions', () => {
    const model = {
      version: 1,
      direction: 'TD',
      nodes: [{ id: 'A', label: 'A', shape: 'rect', classes: [], styles: {} }],
      edges: [],
      groups: [],
      classDefs: [],
    };
    expect(() => validateBoardModel(model)).not.toThrow();
    expect(() => validateBoardModel({ ...model, version: 2 })).toThrow();
    expect(() => validateBoardModel({ ...model, direction: 'TB' })).toThrow();
    expect(() =>
      validateBoardModel({ ...model, nodes: [{ ...model.nodes[0], shape: 'blob' }] }),
    ).toThrow();
  });

  it('keeps the canonical model version constant in sync', () => {
    const parsed = BoardModelSchema.safeParse({
      version: CANONICAL_MODEL_VERSION,
      direction: 'LR',
      nodes: [],
      edges: [],
      groups: [],
      classDefs: [],
    });
    expect(parsed.success).toBe(true);
  });
});

describe('label quoting', () => {
  it('detects labels that need quoting', () => {
    for (const label of [
      'a[b',
      'a]b',
      'a{b',
      'a}b',
      'a(b',
      'a)b',
      'a|b',
      'a<b',
      'a>b',
      'a=b',
      'a;b',
      'a:b',
      'a"b',
      'a#b',
      ' pad ',
      'multi\nline',
    ]) {
      expect(needsQuoting(label)).toBe(true);
    }
    for (const label of ['plain', 'hello world', 'über', 'v1.2', "it's", 'x&y']) {
      expect(needsQuoting(label)).toBe(false);
    }
    expect(needsQuoting('')).toBe(false);
  });

  it('escapes quotes, backslashes and hashes as entities', () => {
    expect(escapeQuotedLabel('say "hi"')).toBe('say #quot;hi#quot;');
    expect(escapeQuotedLabel('back\\slash')).toBe('back#92;slash');
    expect(escapeQuotedLabel('a#b')).toBe('a#35;b');
    expect(escapeQuotedLabel('a\nb')).toBe('a<br/>b');
  });

  it('decodes entities in a single pass', () => {
    expect(decodeEntities('say #quot;hi#quot;')).toBe('say "hi"');
    expect(decodeEntities('back#92;slash')).toBe('back\\slash');
    expect(decodeEntities('a#35;b')).toBe('a#b');
    expect(decodeEntities('&amp;&lt;&gt;')).toBe('&<>');
    expect(decodeEntities('#35;quot;')).toBe('#quot;');
  });

  it('converts line breaks both ways', () => {
    expect(encodeLineBreaks('a\nb\rc')).toBe('a<br/>b<br/>c');
    expect(decodeLineBreaks('a<br>b<br/>c<br />d')).toBe('a\nb\nc\nd');
  });

  it('formats labels: bare text, quoted, or empty', () => {
    expect(formatLabel('')).toBe('');
    expect(formatLabel('plain')).toBe('plain');
    expect(formatLabel('need: quote')).toBe('"need: quote"');
    expect(formatLabel(' pad ')).toBe('" pad "');
  });

  it('reads quoted strings with escapes', () => {
    expect(readQuotedString('"hi"', 0)).toEqual({ label: 'hi', end: 4 });
    expect(readQuotedString('"a \\"b\\""', 0)).toEqual({ label: 'a "b"', end: 9 });
    expect(readQuotedString('"unterminated', 0)).toBeNull();
    expect(readQuotedString('nope', 0)).toBeNull();
  });
});

describe('mermaid id validation', () => {
  it('accepts valid identifiers', () => {
    for (const id of ['A', 'N1', 'my_node', 'my-node', '_x', 'a1B2-c3']) {
      expect(isValidMermaidId(id)).toBe(true);
    }
  });

  it('rejects invalid or reserved identifiers', () => {
    for (const id of [
      '1abc',
      'a b',
      'a.b',
      '',
      'a#',
      'end',
      'graph',
      'subgraph',
      'class',
      'style',
      'click',
      'o',
      'x',
      'default',
    ]) {
      expect(isValidMermaidId(id)).toBe(false);
    }
  });
});
