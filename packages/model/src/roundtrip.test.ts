import { describe, expect, it } from 'vitest';
import { parseMermaid } from './parse';
import { serializeMermaid } from './serialize';
import { ROUNDTRIP_CORPUS } from './fixtures/corpus';
import type { BoardModel } from './types';

function canonical(src: string): { text: string; model: BoardModel } {
  const first = parseMermaid(src);
  const text = serializeMermaid(first.model).text;
  return { text, model: first.model };
}

describe('round-trip corpus', () => {
  it('has at least 150 snippets', () => {
    expect(ROUNDTRIP_CORPUS.length).toBeGreaterThanOrEqual(150);
  });

  it.each(ROUNDTRIP_CORPUS.map((src, i) => [i, src] as const))(
    'snippet %i is idempotent under serialize(parse(x))',
    (_i, src) => {
      const once = canonical(src).text;
      const twice = canonical(once).text;
      expect(twice).toBe(once);
    },
  );

  it('normalizes graph to flowchart and TB to TD', () => {
    expect(canonical('graph TB\nA --> B').text.startsWith('flowchart TD')).toBe(true);
  });

  it('preserves direction variants', () => {
    expect(canonical('flowchart LR\nA').text).toContain('flowchart LR');
    expect(canonical('flowchart BT\nA').text).toContain('flowchart BT');
    expect(canonical('flowchart RL\nA').text).toContain('flowchart RL');
  });

  it('never serializes positions or layout data', () => {
    const { model } = canonical('flowchart TD\nA --> B');
    const extended = { ...model, nodes: model.nodes } as BoardModel;
    const text = serializeMermaid(extended).text;
    expect(text).not.toContain('pos');
    expect(text).not.toContain('x:');
    expect(text).not.toContain('y:');
  });

  it('emits canonical section order', () => {
    const text = canonical(
      [
        'flowchart TD',
        'subgraph s',
        'N',
        'end',
        'A --> B',
        'class A c1',
        'style A fill:#fff',
        'classDef c1 fill:#fff',
        'linkStyle 0 stroke:#000',
      ].join('\n'),
    ).text;
    const lines = text.split('\n');
    const indexOf = (predicate: (l: string) => boolean) => lines.findIndex(predicate);
    const classDefIdx = indexOf((l) => l.startsWith('classDef'));
    const nodeIdx = indexOf((l) => l === 'A[Node]' || l === 'B' || l.startsWith('A['));
    const subgraphIdx = indexOf((l) => l.startsWith('subgraph'));
    const edgeIdx = indexOf((l) => l.includes('-->'));
    const classIdx = indexOf((l) => l.startsWith('class '));
    const styleIdx = indexOf((l) => l.startsWith('style '));
    const linkStyleIdx = indexOf((l) => l.startsWith('linkStyle'));
    expect(classDefIdx).toBeLessThan(nodeIdx);
    expect(nodeIdx).toBeLessThan(subgraphIdx);
    expect(subgraphIdx).toBeLessThan(edgeIdx);
    expect(edgeIdx).toBeLessThan(classIdx);
    expect(classIdx).toBeLessThan(styleIdx);
    expect(styleIdx).toBeLessThan(linkStyleIdx);
  });
});
