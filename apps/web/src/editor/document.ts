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

export interface AddEdgeInput {
  id?: string;
  from: string;
  to: string;
  label?: string;
  arrow?: Arrow;
  stroke?: Stroke;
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

export const LOCAL_ORIGIN = 'podmesh-local';

export interface NodePosition {
  id: string;
  x: number;
  y: number;
}

export interface NodeClipboardItem {
  dx: number;
  dy: number;
  label: string;
  shape: Shape;
  classes: string[];
  styles: Record<string, string>;
}

export interface NodeClipboard {
  originX: number;
  originY: number;
  nodes: NodeClipboardItem[];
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
  if (getBoardDirection(doc) === direction) return;
  doc.transact(() => {
    doc.getMap<unknown>('meta').set('direction', direction);
  }, LOCAL_ORIGIN);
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
  }, LOCAL_ORIGIN);

  return id;
}

function setNodePosition(node: Y.Map<unknown>, x: number, y: number): void {
  const pos = node.get('pos');
  if (pos instanceof Y.Map) {
    pos.set('x', Math.round(x));
    pos.set('y', Math.round(y));
  } else {
    const next = new Y.Map<number>();
    next.set('x', Math.round(x));
    next.set('y', Math.round(y));
    node.set('pos', next);
  }
}

export function moveNodes(doc: Y.Doc, positions: readonly NodePosition[]): void {
  if (positions.length === 0) return;
  const nodes = doc.getMap<Y.Map<unknown>>('nodes');
  doc.transact(() => {
    for (const position of positions) {
      const node = nodes.get(position.id);
      if (node) setNodePosition(node, position.x, position.y);
    }
  }, LOCAL_ORIGIN);
}

export function moveNode(doc: Y.Doc, id: string, x: number, y: number): void {
  moveNodes(doc, [{ id, x, y }]);
}

function removeIdFromYArray(array: Y.Array<string>, id: string): void {
  const ids = array.toArray();
  for (let index = ids.length - 1; index >= 0; index -= 1) {
    if (ids[index] === id) array.delete(index, 1);
  }
}

export function removeNodes(doc: Y.Doc, ids: readonly string[]): void {
  const targetIds = new Set(ids);
  if (targetIds.size === 0) return;
  const nodes = doc.getMap<Y.Map<unknown>>('nodes');
  const nodeOrder = doc.getArray<string>('nodeOrder');
  const edges = doc.getMap<Y.Map<unknown>>('edges');
  const edgeOrder = doc.getArray<string>('edgeOrder');
  const groups = doc.getMap<Y.Map<unknown>>('groups');

  doc.transact(() => {
    for (const id of targetIds) {
      nodes.delete(id);
      removeIdFromYArray(nodeOrder, id);
    }

    const removedEdges: string[] = [];
    for (const [edgeId, edge] of edges.entries()) {
      if (targetIds.has(readString(edge, 'from')) || targetIds.has(readString(edge, 'to'))) {
        removedEdges.push(edgeId);
      }
    }
    for (const edgeId of removedEdges) {
      edges.delete(edgeId);
      removeIdFromYArray(edgeOrder, edgeId);
    }

    for (const group of groups.values()) {
      const members = group.get('nodes');
      if (!(members instanceof Y.Array)) continue;
      for (const id of targetIds) removeIdFromYArray(members, id);
    }
  }, LOCAL_ORIGIN);
}

export function removeNode(doc: Y.Doc, id: string): void {
  removeNodes(doc, [id]);
}

export function addEdge(doc: Y.Doc, input: AddEdgeInput): string | null {
  const nodes = doc.getMap<Y.Map<unknown>>('nodes');
  if (!nodes.has(input.from) || !nodes.has(input.to)) return null;
  const edges = doc.getMap<Y.Map<unknown>>('edges');
  const order = doc.getArray<string>('edgeOrder');
  const id = input.id ?? nextPrefixedId('e', edges.keys());

  doc.transact(() => {
    const edge = new Y.Map<unknown>();
    const styles = new Y.Map<string>();
    edge.set('from', input.from);
    edge.set('to', input.to);
    edge.set('arrow', input.arrow ?? 'arrow_point');
    edge.set('stroke', input.stroke ?? 'normal');
    edge.set('label', input.label ?? '');
    edge.set('styles', styles);
    edges.set(id, edge);
    if (!order.toArray().includes(id)) order.push([id]);
  }, LOCAL_ORIGIN);

  return id;
}

export function removeEdges(doc: Y.Doc, ids: readonly string[]): void {
  const targetIds = new Set(ids);
  if (targetIds.size === 0) return;
  const edges = doc.getMap<Y.Map<unknown>>('edges');
  const order = doc.getArray<string>('edgeOrder');

  doc.transact(() => {
    for (const id of targetIds) {
      edges.delete(id);
      removeIdFromYArray(order, id);
    }
  }, LOCAL_ORIGIN);
}

export function removeSelection(
  doc: Y.Doc,
  nodeIds: readonly string[],
  edgeIds: readonly string[],
): void {
  if (nodeIds.length === 0 && edgeIds.length === 0) return;
  doc.transact(() => {
    if (nodeIds.length > 0) removeNodes(doc, nodeIds);
    if (edgeIds.length > 0) removeEdges(doc, edgeIds);
  }, LOCAL_ORIGIN);
}

export function updateEdgeLabel(doc: Y.Doc, id: string, label: string): void {
  const edge = doc.getMap<Y.Map<unknown>>('edges').get(id);
  if (!edge || readString(edge, 'label') === label) return;
  doc.transact(() => {
    edge.set('label', label);
  }, LOCAL_ORIGIN);
}

export function updateEdgeArrow(doc: Y.Doc, id: string, arrow: Arrow): void {
  const edge = doc.getMap<Y.Map<unknown>>('edges').get(id);
  if (!edge || readArrow(edge.get('arrow')) === arrow) return;
  doc.transact(() => {
    edge.set('arrow', arrow);
  }, LOCAL_ORIGIN);
}

export function updateEdgeStroke(doc: Y.Doc, id: string, stroke: Stroke): void {
  const edge = doc.getMap<Y.Map<unknown>>('edges').get(id);
  if (!edge || readStroke(edge.get('stroke')) === stroke) return;
  doc.transact(() => {
    edge.set('stroke', stroke);
  }, LOCAL_ORIGIN);
}

export function swapEdgeDirection(doc: Y.Doc, id: string): void {
  const edge = doc.getMap<Y.Map<unknown>>('edges').get(id);
  if (!edge) return;
  const from = readString(edge, 'from');
  const to = readString(edge, 'to');
  if (from === to) return;
  doc.transact(() => {
    edge.set('from', to);
    edge.set('to', from);
  }, LOCAL_ORIGIN);
}

export function updateNodeLabel(doc: Y.Doc, id: string, label: string): void {
  const node = doc.getMap<Y.Map<unknown>>('nodes').get(id);
  if (!node || readString(node, 'label') === label) return;
  doc.transact(() => {
    node.set('label', label);
  }, LOCAL_ORIGIN);
}

export function updateNodeShape(doc: Y.Doc, id: string, shape: Shape): void {
  const node = doc.getMap<Y.Map<unknown>>('nodes').get(id);
  if (!node || readShape(node.get('shape')) === shape) return;
  doc.transact(() => {
    node.set('shape', shape);
  }, LOCAL_ORIGIN);
}

export function updateNodeClasses(doc: Y.Doc, id: string, classes: readonly string[]): void {
  const node = doc.getMap<Y.Map<unknown>>('nodes').get(id);
  if (!node) return;
  const next = classes.map((item) => item.trim()).filter((item) => item.length > 0);
  const current = readStringArray(node.get('classes'));
  if (current.length === next.length && current.every((item, index) => item === next[index])) {
    return;
  }
  doc.transact(() => {
    const existing = node.get('classes');
    if (existing instanceof Y.Array) {
      existing.delete(0, existing.length);
      existing.push(next);
    } else {
      const created = new Y.Array<string>();
      created.push(next);
      node.set('classes', created);
    }
  }, LOCAL_ORIGIN);
}

function setStyleEntry(doc: Y.Doc, target: Y.Map<unknown>, key: string, value: string): void {
  if (key.length === 0) return;
  const trimmed = value.trim();
  const current = readStringMap(target.get('styles'));
  const currentValue = current[key] ?? '';
  if (currentValue === trimmed) return;
  doc.transact(() => {
    const existing = target.get('styles');
    let styles: Y.Map<string>;
    if (existing instanceof Y.Map) {
      styles = existing as Y.Map<string>;
    } else {
      styles = new Y.Map<string>();
      target.set('styles', styles);
    }
    if (trimmed.length === 0) {
      styles.delete(key);
    } else {
      styles.set(key, trimmed);
    }
  }, LOCAL_ORIGIN);
}

export function setNodeStyle(doc: Y.Doc, id: string, key: string, value: string): void {
  const node = doc.getMap<Y.Map<unknown>>('nodes').get(id);
  if (!node) return;
  setStyleEntry(doc, node, key, value);
}

export function setEdgeStyle(doc: Y.Doc, id: string, key: string, value: string): void {
  const edge = doc.getMap<Y.Map<unknown>>('edges').get(id);
  if (!edge) return;
  setStyleEntry(doc, edge, key, value);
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
  }, LOCAL_ORIGIN);

  return id;
}

export function copyNodes(doc: Y.Doc, ids: readonly string[]): NodeClipboard | null {
  const idSet = new Set(ids);
  const selected = materializeScene(doc).nodes.filter((node) => idSet.has(node.id));
  if (selected.length === 0) return null;
  const originX = Math.min(...selected.map((node) => node.x));
  const originY = Math.min(...selected.map((node) => node.y));
  return {
    originX,
    originY,
    nodes: selected.map((node) => ({
      dx: node.x - originX,
      dy: node.y - originY,
      label: node.label,
      shape: node.shape,
      classes: [...node.classes],
      styles: { ...node.styles },
    })),
  };
}

export function pasteNodes(
  doc: Y.Doc,
  clipboard: NodeClipboard,
  offset: { x: number; y: number } = { x: 24, y: 24 },
): string[] {
  if (clipboard.nodes.length === 0) return [];
  const created: string[] = [];
  doc.transact(() => {
    for (const item of clipboard.nodes) {
      const id = addNode(doc, {
        label: item.label,
        shape: item.shape,
        x: clipboard.originX + item.dx + offset.x,
        y: clipboard.originY + item.dy + offset.y,
      });
      if (item.classes.length > 0) updateNodeClasses(doc, id, item.classes);
      for (const [key, value] of Object.entries(item.styles)) {
        setNodeStyle(doc, id, key, value);
      }
      created.push(id);
    }
  }, LOCAL_ORIGIN);
  return created;
}

export function duplicateNodes(doc: Y.Doc, ids: readonly string[], offset = 24): string[] {
  const clipboard = copyNodes(doc, ids);
  if (!clipboard) return [];
  return pasteNodes(doc, clipboard, { x: offset, y: offset });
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
