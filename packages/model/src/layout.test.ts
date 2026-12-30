import { describe, expect, it } from 'vitest';
import { autoLayout } from './index';
import type { BoardEdge, BoardGroup, BoardModel, BoardNode, Direction } from './types';

function node(id: string, label = '', shape: BoardNode['shape'] = 'rect'): BoardNode {
  return { id, label, shape, classes: [], styles: {} };
}

function edge(from: string, to: string, id = `${from}-${to}`): BoardEdge {
  return { id, from, to, arrow: 'arrow_point', stroke: 'normal', label: '' };
}

function group(id: string, nodes: string[]): BoardGroup {
  return { id, title: id, nodes };
}

function model(
  direction: Direction,
  nodes: BoardNode[],
  edges: BoardEdge[] = [],
  groups: BoardGroup[] = [],
): BoardModel {
  return { version: 1, direction, nodes, edges, groups, classDefs: [] };
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

describe('autoLayout', () => {
  it('lays out a diamond top-to-bottom with 84 px rank gaps, 52 px sibling gaps, and 56 px margins', () => {
    const diagram = model(
      'TD',
      [node('A'), node('B'), node('C')],
      [edge('A', 'B'), edge('A', 'C')],
    );
    const result = autoLayout(diagram);

    // Blank rect nodes are 80x40. Layer 0 has A; layer 1 has B and C.
    expect(result.nodes.A).toEqual({ x: 122, y: 56 });
    expect(result.nodes.B).toEqual({ x: 56, y: 180 });
    expect(result.nodes.C).toEqual({ x: 188, y: 180 });
  });

  it('lays out left-to-right with ranks on the x axis and centered layers on the y axis', () => {
    const diagram = model(
      'LR',
      [node('A'), node('B'), node('C')],
      [edge('A', 'B'), edge('A', 'C')],
    );
    const result = autoLayout(diagram);

    expect(result.nodes.A).toEqual({ x: 56, y: 102 });
    expect(result.nodes.B).toEqual({ x: 220, y: 56 });
    expect(result.nodes.C).toEqual({ x: 220, y: 148 });
  });

  it('mirrors bottom-to-top on the primary axis', () => {
    const nodes = [node('A'), node('B')];
    const edges = [edge('A', 'B')];
    const td = autoLayout(model('TD', nodes, edges));
    const bt = autoLayout(model('BT', nodes, edges));

    expect(td.nodes.A).toEqual({ x: 56, y: 56 });
    expect(td.nodes.B).toEqual({ x: 56, y: 180 });
    expect(bt.nodes.A).toEqual({ x: 56, y: 180 });
    expect(bt.nodes.B).toEqual({ x: 56, y: 56 });
  });

  it('mirrors right-to-left on the primary axis', () => {
    const nodes = [node('A'), node('B')];
    const edges = [edge('A', 'B')];
    const lr = autoLayout(model('LR', nodes, edges));
    const rl = autoLayout(model('RL', nodes, edges));

    expect(lr.nodes.A).toEqual({ x: 56, y: 56 });
    expect(lr.nodes.B).toEqual({ x: 220, y: 56 });
    expect(rl.nodes.A).toEqual({ x: 220, y: 56 });
    expect(rl.nodes.B).toEqual({ x: 56, y: 56 });
  });

  it('handles a cycle deterministically without broken layering', () => {
    const diagram = model(
      'TD',
      [node('A'), node('B'), node('C')],
      [edge('A', 'B'), edge('B', 'C'), edge('C', 'A')],
    );
    const first = autoLayout(diagram);
    const second = autoLayout(diagram);

    expect(first).toEqual(second);
    expect(first.nodes.A).toEqual({ x: 56, y: 56 });
    expect(first.nodes.B).toEqual({ x: 56, y: 180 });
    expect(first.nodes.C).toEqual({ x: 56, y: 304 });
  });

  it('ignores self-loops when assigning layers', () => {
    const nodes = [node('A'), node('B')];
    const withoutLoop = autoLayout(model('TD', nodes, [edge('A', 'B')]));
    const withLoop = autoLayout(model('TD', nodes, [edge('A', 'B'), edge('A', 'A')]));

    expect(withLoop).toEqual(withoutLoop);
  });

  it('returns empty results for an empty diagram', () => {
    expect(autoLayout(model('TD', []))).toEqual({ nodes: {}, groups: {} });
  });

  it('places disconnected nodes in one centered layer with sibling gaps', () => {
    const result = autoLayout(model('TD', [node('A'), node('B'), node('C')]));

    expect(result.nodes.A).toEqual({ x: 56, y: 56 });
    expect(result.nodes.B).toEqual({ x: 188, y: 56 });
    expect(result.nodes.C).toEqual({ x: 320, y: 56 });
  });

  it('returns bounds around group members and default bounds for empty groups', () => {
    const diagram = model(
      'TD',
      [node('A'), node('B')],
      [edge('A', 'B')],
      [group('service', ['A', 'B']), group('empty', [])],
    );
    const result = autoLayout(diagram);

    expect(result.nodes.A).toEqual({ x: 56, y: 56 });
    expect(result.nodes.B).toEqual({ x: 56, y: 180 });
    expect(result.groups.service).toEqual({ x: 32, y: 32, w: 128, h: 212 });
    expect(result.groups.empty).toEqual({ x: 56, y: 56, w: 320, h: 210 });
  });

  it('does not mutate the canonical model', () => {
    const diagram = deepFreeze(
      model(
        'TD',
        [node('A'), node('B')],
        [edge('A', 'B'), edge('A', 'A')],
        [group('g', ['A', 'B'])],
      ),
    );
    const before = JSON.stringify(diagram);

    autoLayout(diagram);

    expect(JSON.stringify(diagram)).toBe(before);
  });
});
