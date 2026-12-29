import { describe, expect, it } from 'vitest';
import { parseMermaid } from './parse';
import { serializeMermaid } from './serialize';
import { isValidMermaidId, GROUP_ID_PREFIX, NODE_ID_PREFIX } from './quote';
import { ROUNDTRIP_CORPUS } from './fixtures/corpus';
import type { Arrow, BoardModel, Direction, Shape, Stroke } from './types';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIRECTIONS: Direction[] = ['TD', 'BT', 'LR', 'RL'];
const SHAPES: Shape[] = [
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
];
const ARROWS: Arrow[] = ['arrow_point', 'arrow_open', 'double_arrow_point'];
const STROKES: Stroke[] = ['normal', 'dotted', 'thick'];

const ID_POOL = ['A', 'B', 'N1', 'N2', 'my_node', 'my-node', 'x', 'a1b2', '_p', 'q-9'];
const LABEL_POOL = [
  '',
  'plain',
  'two words',
  'with "quotes"',
  'with (parens)',
  'with [brackets]',
  'with {braces}',
  'with |pipe|',
  'key: value',
  'a=b',
  'semi;colon',
  'hash #1',
  'lt<gt',
  'back\\slash',
  '  padded  ',
  'line1\nline2',
  'über café',
  '🚀 deploy',
  'a<br/>b',
  'x&y',
  "it's",
  'v1.2.3',
  '100%',
];
const STYLE_KEYS = ['fill', 'stroke', 'color', 'stroke-width'];
const STYLE_VALUES = ['#ff0000', '#fff', '4px', 'url(#grad)', 'blue'];
const EXTRA_POOL = ['click A "http://example.com"', '%%{init: {"theme":"dark"}}%%'];

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)] as T;
}

function randomModel(rng: () => number): BoardModel {
  const nodeCount = 1 + Math.floor(rng() * 8);
  const seenIds = new Set<string>();
  const nodes = Array.from({ length: nodeCount }, (_, i) => {
    let id = pick(rng, ID_POOL) + (rng() < 0.3 ? `_${i}` : '');
    while (seenIds.has(id)) {
      id = `${id}x${i}`;
    }
    seenIds.add(id);
    const label = pick(rng, LABEL_POOL);
    return {
      id,
      label,
      shape: pick(rng, SHAPES),
      classes: rng() < 0.4 ? [pick(rng, ['primary', 'data', 'warn'])] : [],
      styles: rng() < 0.4 ? { [pick(rng, STYLE_KEYS)]: pick(rng, STYLE_VALUES) } : {},
    };
  });
  const ids = nodes.map((n) => n.id);
  const uniqueIds = [...new Set(ids)];
  const edgeCount = Math.floor(rng() * 10);
  const edges = Array.from({ length: edgeCount }, (_, i) => ({
    id: `e${i + 1}`,
    from: pick(rng, uniqueIds),
    to: pick(rng, uniqueIds),
    arrow: pick(rng, ARROWS),
    stroke: pick(rng, STROKES),
    label:
      rng() < 0.5
        ? pick(
            rng,
            LABEL_POOL.filter((l) => l !== ''),
          )
        : '',
    styles: rng() < 0.3 ? { [pick(rng, STYLE_KEYS)]: pick(rng, STYLE_VALUES) } : undefined,
  }));
  const groupCount = Math.floor(rng() * 3);
  const groupIds: string[] = [];
  const groups = Array.from({ length: groupCount }, (_, i) => {
    const id = `g${i + 1}`;
    groupIds.push(id);
    return {
      id,
      title:
        rng() < 0.5
          ? pick(
              rng,
              LABEL_POOL.filter((l) => l !== ''),
            )
          : '',
      nodes: [] as string[],
    };
  });
  for (const node of uniqueIds) {
    if (rng() < 0.5 && groupCount > 0) {
      const group = groups[Math.floor(rng() * groupCount)];
      if (group && !group.nodes.includes(node)) group.nodes.push(node);
    }
  }
  if (groupCount === 2 && rng() < 0.5) {
    const inner = groups[1];
    const outer = groups[0];
    if (inner && outer && !outer.nodes.includes(inner.id)) outer.nodes.push(inner.id);
  }
  const classDefs = Array.from({ length: Math.floor(rng() * 3) }, (_, i) => ({
    name: `c${i + 1}`,
    styles: { [pick(rng, STYLE_KEYS)]: pick(rng, STYLE_VALUES) },
  }));
  const extras = rng() < 0.3 ? [pick(rng, EXTRA_POOL)] : undefined;
  return {
    version: 1,
    direction: pick(rng, DIRECTIONS),
    nodes,
    edges,
    groups,
    classDefs,
    ...(extras ? { extras } : {}),
  };
}

/** Replicates the serializer's id remapping so fuzz comparisons can account for it. */
function remapIds(model: BoardModel): {
  nodeMap: Map<string, string>;
  groupMap: Map<string, string>;
} {
  const nodeMap = new Map<string, string>();
  const used = new Set<string>();
  let n = 0;
  for (const node of model.nodes) {
    if (isValidMermaidId(node.id) && !used.has(node.id)) {
      used.add(node.id);
      nodeMap.set(node.id, node.id);
    } else {
      let candidate = `${NODE_ID_PREFIX}${n + 1}`;
      n += 1;
      while (used.has(candidate)) {
        n += 1;
        candidate = `${NODE_ID_PREFIX}${n}`;
      }
      used.add(candidate);
      nodeMap.set(node.id, candidate);
    }
  }
  const groupMap = new Map<string, string>();
  let g = 0;
  for (const group of model.groups) {
    if (isValidMermaidId(group.id) && !used.has(group.id)) {
      used.add(group.id);
      groupMap.set(group.id, group.id);
    } else {
      let candidate = `${GROUP_ID_PREFIX}${g + 1}`;
      g += 1;
      while (used.has(candidate)) {
        g += 1;
        candidate = `${GROUP_ID_PREFIX}${g}`;
      }
      used.add(candidate);
      groupMap.set(group.id, candidate);
    }
  }
  return { nodeMap, groupMap };
}

function normalizeLabel(label: string): string {
  return label.replace(/<br\s*\/?>/gi, '\n');
}

function normalizeModel(model: BoardModel): BoardModel {
  const { nodeMap, groupMap } = remapIds(model);
  const nodes = model.nodes.map((node) => {
    const label =
      node.label.length === 0 || node.label === node.id
        ? (nodeMap.get(node.id) ?? node.id)
        : normalizeLabel(node.label);
    const shape = node.label.length === 0 || node.label === node.id ? 'rect' : node.shape;
    return { ...node, id: nodeMap.get(node.id) ?? node.id, label, shape };
  });
  // Emission order (outside nodes, then group members) differs from model order.
  nodes.sort((a, b) =>
    `${a.id}|${a.label}|${a.shape}`.localeCompare(`${b.id}|${b.label}|${b.shape}`),
  );
  const edges = model.edges.map((edge) => ({
    ...edge,
    from: nodeMap.get(edge.from) ?? edge.from,
    to: nodeMap.get(edge.to) ?? edge.to,
    label: normalizeLabel(edge.label),
  }));
  const groups = model.groups.map((group) => ({
    ...group,
    id: groupMap.get(group.id) ?? group.id,
    title: normalizeLabel(group.title),
    nodes: [...group.nodes]
      .map((member) => nodeMap.get(member) ?? groupMap.get(member) ?? member)
      .sort(),
  }));
  const classDefs = [...model.classDefs].sort((a, b) => a.name.localeCompare(b.name));
  return { ...model, nodes, edges, groups, classDefs };
}

describe('fuzz: random model -> serialize -> parse', () => {
  const ITERATIONS = 400;
  it.each(Array.from({ length: ITERATIONS }, (_, i) => [i] as const))(
    'iteration %i round-trips structurally and stays deterministic',
    (i) => {
      const rng = mulberry32(1000 + i);
      const model = randomModel(rng);

      const first = serializeMermaid(model);
      const reparsed = parseMermaid(first.text);
      const second = serializeMermaid(reparsed.model);

      expect(second.text).toBe(first.text);
      expect(normalizeModel(reparsed.model)).toEqual(normalizeModel(model));
      expect(serializeMermaid(model).text).toBe(first.text);
    },
  );

  it('covers all shapes, arrows, strokes and directions over the run', () => {
    const rng = mulberry32(42);
    const seen = new Set<string>();
    for (let i = 0; i < ITERATIONS; i++) {
      const model = randomModel(rng);
      for (const node of model.nodes) seen.add(`shape:${node.shape}`);
      for (const edge of model.edges) seen.add(`arrow:${edge.arrow}`);
      for (const edge of model.edges) seen.add(`stroke:${edge.stroke}`);
      seen.add(`dir:${model.direction}`);
    }
    for (const shape of SHAPES) expect(seen.has(`shape:${shape}`)).toBe(true);
    for (const arrow of ARROWS) expect(seen.has(`arrow:${arrow}`)).toBe(true);
    for (const stroke of STROKES) expect(seen.has(`stroke:${stroke}`)).toBe(true);
    for (const dir of DIRECTIONS) expect(seen.has(`dir:${dir}`)).toBe(true);
  });

  it('corpus parse output has no unexpected throw sources', () => {
    for (const src of ROUNDTRIP_CORPUS) {
      expect(() => parseMermaid(src)).not.toThrow();
    }
  });
});
