import { sizeNode } from '@podmesh/model';
import type {
  Arrow,
  BoardEdge,
  BoardGroup,
  BoardModel,
  BoardNode,
  ClassDef,
  Direction,
  Shape,
  Stroke,
} from '@podmesh/model';
import * as Y from 'yjs';

export interface AddNodeInput {
  id?: string;
  label: string;
  shape: Shape;
  x: number;
  y: number;
}

export interface AddGroupInput {
  id?: string;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SceneNode extends BoardNode {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SceneGroup extends BoardGroup {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BoardScene {
  model: BoardModel;
  nodes: SceneNode[];
  groups: SceneGroup[];
}

const DIRECTIONS: ReadonlySet<string> = new Set(['TD', 'BT', 'LR', 'RL']);
const SHAPES: ReadonlySet<string> = new Set([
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
const ARROWS: ReadonlySet<string> = new Set(['arrow_point', 'arrow_open', 'double_arrow_point']);
const STROKES: ReadonlySet<string> = new Set(['normal', 'dotted', 'thick']);

function readString(map: Y.Map<unknown>, key: string, fallback = ''): string {
  const value = map.get(key);
  return typeof value === 'string' ? value : fallback;
}

function readNumber(map: Y.Map<unknown>, key: string, fallback = 0): number {
  const value = map.get(key);
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function readShape(value: unknown): Shape {
  return typeof value === 'string' && SHAPES.has(value) ? (value as Shape) : 'rect';
}

function readArrow(value: unknown): Arrow {
  return typeof value === 'string' && ARROWS.has(value) ? (value as Arrow) : 'arrow_point';
}

function readStroke(value: unknown): Stroke {
  return typeof value === 'string' && STROKES.has(value) ? (value as Stroke) : 'normal';
}

function readStringArray(value: unknown): string[] {
  if (!(value instanceof Y.Array)) return [];
  return value.toArray().filter((item): item is string => typeof item === 'string');
}

function readStringMap(value: unknown): Record<string, string> {
  if (!(value instanceof Y.Map)) return {};
  const result: Record<string, string> = {};
  for (const [key, item] of value.entries()) {
    if (typeof key === 'string' && typeof item === 'string') {
      result[key] = item;
    }
  }
  return result;
}

function orderedIds<T>(order: Y.Array<string>, map: Y.Map<T>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const id of order.toArray()) {
    if (typeof id === 'string' && !seen.has(id) && map.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }
  for (const id of map.keys()) {
    if (!seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }
  return result;
}

function nextPrefixedId(prefix: string, existing: Iterable<string>): string {
  let max = 0;
  for (const id of existing) {
    if (!id.startsWith(prefix)) continue;
    const suffix = id.slice(prefix.length);
    if (!/^\d+$/.test(suffix)) continue;
    const parsed = Number.parseInt(suffix, 10);
    if (parsed > max) max = parsed;
  }
  return `${prefix}${max + 1}`;
}

export function createBoardDoc(options: { direction?: Direction; title?: string } = {}): Y.Doc {
  const doc = new Y.Doc();
  const meta = doc.getMap<unknown>('meta');
  meta.set('direction', options.direction ?? 'TD');
  if (options.title !== undefined) meta.set('title', options.title);
  return doc;
}

export function getBoardDirection(doc: Y.Doc): Direction {
  const value = doc.getMap<unknown>('meta').get('direction');
  return typeof value === 'string' && DIRECTIONS.has(value) ? (value as Direction) : 'TD';
}

export function setBoardDirection(doc: Y.Doc, direction: Direction): void {
  doc.transact(() => {
    doc.getMap<unknown>('meta').set('direction', direction);
  });
}

export function addNode(doc: Y.Doc, input: AddNodeInput): string {
  const nodes = doc.getMap<Y.Map<unknown>>('nodes');
  const order = doc.getArray<string>('nodeOrder');
  const id = input.id ?? nextPrefixedId('N', nodes.keys());

  doc.transact(() => {
    const node = new Y.Map<unknown>();
    const classes = new Y.Array<string>();
    const styles = new Y.Map<string>();
    const pos = new Y.Map<number>();
    pos.set('x', Math.round(input.x));
    pos.set('y', Math.round(input.y));
    node.set('label', input.label);
    node.set('shape', input.shape);
    node.set('classes', classes);
    node.set('styles', styles);
    node.set('pos', pos);
    nodes.set(id, node);
    if (!order.toArray().includes(id)) order.push([id]);
  });

  return id;
}

export function moveNode(doc: Y.Doc, id: string, x: number, y: number): void {
  const node = doc.getMap<Y.Map<unknown>>('nodes').get(id);
  if (!node) return;
  const pos = node.get('pos');
  doc.transact(() => {
    if (pos instanceof Y.Map) {
      pos.set('x', Math.round(x));
      pos.set('y', Math.round(y));
    } else {
      const next = new Y.Map<number>();
      next.set('x', Math.round(x));
      next.set('y', Math.round(y));
      node.set('pos', next);
    }
  });
}

export function removeNode(doc: Y.Doc, id: string): void {
  const nodes = doc.getMap<Y.Map<unknown>>('nodes');
  const nodeOrder = doc.getArray<string>('nodeOrder');
  const edges = doc.getMap<Y.Map<unknown>>('edges');
  const edgeOrder = doc.getArray<string>('edgeOrder');
  const groups = doc.getMap<Y.Map<unknown>>('groups');

  doc.transact(() => {
    nodes.delete(id);
    const order = nodeOrder.toArray();
    for (let index = order.length - 1; index >= 0; index -= 1) {
      if (order[index] === id) nodeOrder.delete(index, 1);
    }

    const removedEdges: string[] = [];
    for (const [edgeId, edge] of edges.entries()) {
      if (readString(edge, 'from') === id || readString(edge, 'to') === id) {
        removedEdges.push(edgeId);
      }
    }
    for (const edgeId of removedEdges) {
      edges.delete(edgeId);
      const ids = edgeOrder.toArray();
      for (let index = ids.length - 1; index >= 0; index -= 1) {
        if (ids[index] === edgeId) edgeOrder.delete(index, 1);
      }
    }

    for (const group of groups.values()) {
      const members = group.get('nodes');
      if (!(members instanceof Y.Array)) continue;
      const ids = members.toArray();
      for (let index = ids.length - 1; index >= 0; index -= 1) {
        if (ids[index] === id) members.delete(index, 1);
      }
    }
  });
}

export function addGroup(doc: Y.Doc, input: AddGroupInput): string {
  const groups = doc.getMap<Y.Map<unknown>>('groups');
  const id = input.id ?? nextPrefixedId('g', groups.keys());

  doc.transact(() => {
    const group = new Y.Map<unknown>();
    const members = new Y.Array<string>();
    const bounds = new Y.Map<number>();
    bounds.set('x', Math.round(input.x));
    bounds.set('y', Math.round(input.y));
    bounds.set('w', Math.round(input.w));
    bounds.set('h', Math.round(input.h));
    group.set('title', input.title);
    group.set('nodes', members);
    group.set('bounds', bounds);
    groups.set(id, group);
  });

  return id;
}

export function materializeModel(doc: Y.Doc): BoardModel {
  const nodesMap = doc.getMap<Y.Map<unknown>>('nodes');
  const nodeOrder = doc.getArray<string>('nodeOrder');
  const nodes: BoardNode[] = orderedIds(nodeOrder, nodesMap).map((id) => {
    const node = nodesMap.get(id)!;
    return {
      id,
      label: readString(node, 'label'),
      shape: readShape(node.get('shape')),
      classes: readStringArray(node.get('classes')),
      styles: readStringMap(node.get('styles')),
    };
  });

  const edgesMap = doc.getMap<Y.Map<unknown>>('edges');
  const edgeOrder = doc.getArray<string>('edgeOrder');
  const edges: BoardEdge[] = orderedIds(edgeOrder, edgesMap).map((id) => {
    const edge = edgesMap.get(id)!;
    const styles = readStringMap(edge.get('styles'));
    const entry: BoardEdge = {
      id,
      from: readString(edge, 'from'),
      to: readString(edge, 'to'),
      arrow: readArrow(edge.get('arrow')),
      stroke: readStroke(edge.get('stroke')),
      label: readString(edge, 'label'),
    };
    if (Object.keys(styles).length > 0) entry.styles = styles;
    return entry;
  });

  const groupsMap = doc.getMap<Y.Map<unknown>>('groups');
  const groups: BoardGroup[] = [];
  for (const [id, group] of groupsMap.entries()) {
    groups.push({
      id,
      title: readString(group, 'title'),
      nodes: readStringArray(group.get('nodes')),
    });
  }

  const classDefsMap = doc.getMap<Y.Map<unknown>>('classDefs');
  const classDefs: ClassDef[] = [];
  for (const [name, styles] of classDefsMap.entries()) {
    classDefs.push({ name, styles: readStringMap(styles) });
  }

  const extras = doc
    .getArray<string>('extras')
    .toArray()
    .filter((item): item is string => typeof item === 'string');

  return {
    version: 1,
    direction: getBoardDirection(doc),
    nodes,
    edges,
    groups,
    classDefs,
    ...(extras.length > 0 ? { extras } : {}),
  };
}

export function materializeScene(doc: Y.Doc): BoardScene {
  const model = materializeModel(doc);
  const nodesMap = doc.getMap<Y.Map<unknown>>('nodes');
  const nodes: SceneNode[] = model.nodes.map((node) => {
    const stored = nodesMap.get(node.id);
    const pos = stored?.get('pos');
    const x = pos instanceof Y.Map ? readNumber(pos, 'x') : 0;
    const y = pos instanceof Y.Map ? readNumber(pos, 'y') : 0;
    const size = sizeNode(node.label, node.shape);
    return { ...node, x, y, width: size.width, height: size.height };
  });

  const groupsMap = doc.getMap<Y.Map<unknown>>('groups');
  const groups: SceneGroup[] = model.groups.map((group) => {
    const stored = groupsMap.get(group.id);
    const bounds = stored?.get('bounds');
    return {
      ...group,
      x: bounds instanceof Y.Map ? readNumber(bounds, 'x') : 0,
      y: bounds instanceof Y.Map ? readNumber(bounds, 'y') : 0,
      w: bounds instanceof Y.Map ? readNumber(bounds, 'w', 320) : 320,
      h: bounds instanceof Y.Map ? readNumber(bounds, 'h', 210) : 210,
    };
  });

  return { model, nodes, groups };
}
