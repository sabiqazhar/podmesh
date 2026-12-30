import { sizeNode } from './size';
import type { BoardModel, NodeSize } from './types';

export const LAYOUT_RANK_GAP = 84;
export const LAYOUT_SIBLING_GAP = 52;
export const LAYOUT_MARGIN = 56;

const GROUP_PADDING = 24;
const EMPTY_GROUP_WIDTH = 320;
const EMPTY_GROUP_HEIGHT = 210;

export interface LayoutPoint {
  x: number;
  y: number;
}

export interface LayoutBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LayoutResult {
  nodes: Record<string, LayoutPoint>;
  groups: Record<string, LayoutBounds>;
}

function edgeKey(from: string, to: string): string {
  return `${from}\u0000${to}`;
}

/**
 * Longest-path layering. Self-loops and edges with unknown endpoints do not
 * take part. When a cycle blocks topological progress, an invisible seed node
 * at layer -1 feeds the first remaining node in model order, and edges from
 * unprocessed predecessors into that node are dropped for layering.
 */
function assignLayers(model: BoardModel): Map<string, number> {
  const nodeIds = model.nodes.map((node) => node.id);
  const known = new Set(nodeIds);
  const incoming = new Map<string, string[]>();
  const outgoing = new Map<string, string[]>();
  for (const id of nodeIds) {
    incoming.set(id, []);
    outgoing.set(id, []);
  }

  const seenEdges = new Set<string>();
  for (const edge of model.edges) {
    if (edge.from === edge.to) continue;
    if (!known.has(edge.from) || !known.has(edge.to)) continue;
    const key = edgeKey(edge.from, edge.to);
    if (seenEdges.has(key)) continue;
    seenEdges.add(key);
    incoming.get(edge.to)!.push(edge.from);
    outgoing.get(edge.from)!.push(edge.to);
  }

  const indegree = new Map<string, number>();
  const layer = new Map<string, number>();
  for (const id of nodeIds) {
    indegree.set(id, incoming.get(id)!.length);
    layer.set(id, 0);
  }

  const processed = new Set<string>();
  const droppedEdges = new Set<string>();
  let seedCounter = 0;

  while (processed.size < nodeIds.length) {
    const next = nodeIds.find((id) => !processed.has(id) && indegree.get(id) === 0);
    if (next === undefined) {
      const target = nodeIds.find((id) => !processed.has(id));
      if (target === undefined) break;

      const seedId = `\u0000seed-${seedCounter}`;
      seedCounter += 1;
      const seedLayer = -1;
      layer.set(seedId, seedLayer);
      layer.set(target, Math.max(layer.get(target) ?? 0, seedLayer + 1));

      for (const pred of incoming.get(target) ?? []) {
        if (processed.has(pred)) continue;
        const key = edgeKey(pred, target);
        if (droppedEdges.has(key)) continue;
        droppedEdges.add(key);
        indegree.set(target, (indegree.get(target) ?? 0) - 1);
      }
      continue;
    }

    processed.add(next);
    const nextLayer = layer.get(next) ?? 0;
    for (const child of outgoing.get(next) ?? []) {
      if (processed.has(child)) continue;
      if (droppedEdges.has(edgeKey(next, child))) continue;
      layer.set(child, Math.max(layer.get(child) ?? 0, nextLayer + 1));
      indegree.set(child, (indegree.get(child) ?? 0) - 1);
    }
  }

  for (const id of [...layer.keys()]) {
    if (!known.has(id)) layer.delete(id);
  }
  return layer;
}

interface LayerMetrics {
  members: string[];
  crossSpan: number;
  primarySpan: number;
}

function groupMemberIds(
  groupId: string,
  model: BoardModel,
  groupById: Map<string, BoardModel['groups'][number]>,
  nodeIds: Set<string>,
): string[] {
  const visited = new Set<string>();
  const stack = [groupId];
  const members = new Set<string>();

  while (stack.length > 0) {
    const currentId = stack.pop();
    if (currentId === undefined || visited.has(currentId)) continue;
    visited.add(currentId);
    const current = groupById.get(currentId);
    if (!current) continue;
    for (const ref of current.nodes) {
      if (nodeIds.has(ref)) members.add(ref);
      else if (groupById.has(ref)) stack.push(ref);
    }
  }

  return model.nodes.filter((node) => members.has(node.id)).map((node) => node.id);
}

/**
 * Pure layered layout for the canonical model. Returns top-left positions for
 * nodes and enclosing bounds for groups. Never mutates the input model.
 */
export function autoLayout(model: BoardModel): LayoutResult {
  const vertical = model.direction === 'TD' || model.direction === 'BT';
  const layers = assignLayers(model);

  const sizes = new Map<string, NodeSize>();
  for (const node of model.nodes) {
    sizes.set(node.id, sizeNode(node.label, node.shape));
  }

  const layerGroups = new Map<number, string[]>();
  for (const node of model.nodes) {
    const layerIndex = layers.get(node.id) ?? 0;
    const members = layerGroups.get(layerIndex);
    if (members) members.push(node.id);
    else layerGroups.set(layerIndex, [node.id]);
  }

  const sortedLayerIndices = [...layerGroups.keys()].sort((a, b) => a - b);
  const metrics: LayerMetrics[] = sortedLayerIndices.map((layerIndex) => {
    const members = layerGroups.get(layerIndex) ?? [];
    let crossSpan = 0;
    let primarySpan = 0;
    members.forEach((id, index) => {
      const size = sizes.get(id);
      if (!size) return;
      crossSpan += vertical ? size.width : size.height;
      if (index > 0) crossSpan += LAYOUT_SIBLING_GAP;
      primarySpan = Math.max(primarySpan, vertical ? size.height : size.width);
    });
    return { members, crossSpan, primarySpan };
  });

  const maxCrossSpan = metrics.reduce((max, metric) => Math.max(max, metric.crossSpan), 0);
  const rawPositions = new Map<string, LayoutPoint>();
  let primaryCursor = LAYOUT_MARGIN;
  let contentPrimaryEnd = LAYOUT_MARGIN;

  for (const metric of metrics) {
    let crossCursor = LAYOUT_MARGIN + (maxCrossSpan - metric.crossSpan) / 2;
    for (const id of metric.members) {
      const size = sizes.get(id);
      if (!size) continue;
      const nodeCross = vertical ? size.width : size.height;
      const nodePrimary = vertical ? size.height : size.width;
      const primaryCoordinate = primaryCursor + (metric.primarySpan - nodePrimary) / 2;
      if (vertical) rawPositions.set(id, { x: crossCursor, y: primaryCoordinate });
      else rawPositions.set(id, { x: primaryCoordinate, y: crossCursor });
      crossCursor += nodeCross + LAYOUT_SIBLING_GAP;
    }
    contentPrimaryEnd = primaryCursor + metric.primarySpan;
    primaryCursor = contentPrimaryEnd + LAYOUT_RANK_GAP;
  }

  const fullPrimaryExtent = contentPrimaryEnd + LAYOUT_MARGIN;
  const mirrorPrimary = model.direction === 'BT' || model.direction === 'RL';
  const nodes: Record<string, LayoutPoint> = {};
  for (const node of model.nodes) {
    const raw = rawPositions.get(node.id);
    const size = sizes.get(node.id);
    if (!raw || !size) continue;
    if (!mirrorPrimary) {
      nodes[node.id] = { x: raw.x, y: raw.y };
    } else if (vertical) {
      nodes[node.id] = { x: raw.x, y: fullPrimaryExtent - (raw.y + size.height) };
    } else {
      nodes[node.id] = { x: fullPrimaryExtent - (raw.x + size.width), y: raw.y };
    }
  }

  const groupById = new Map(model.groups.map((group) => [group.id, group]));
  const allNodeIds = new Set(model.nodes.map((node) => node.id));
  const groups: Record<string, LayoutBounds> = {};
  for (const group of model.groups) {
    const memberIds = groupMemberIds(group.id, model, groupById, allNodeIds);
    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    for (const id of memberIds) {
      const pos = nodes[id];
      const size = sizes.get(id);
      if (!pos || !size) continue;
      minX = Math.min(minX, pos.x);
      minY = Math.min(minY, pos.y);
      maxX = Math.max(maxX, pos.x + size.width);
      maxY = Math.max(maxY, pos.y + size.height);
    }
    if (!Number.isFinite(minX)) {
      groups[group.id] = {
        x: LAYOUT_MARGIN,
        y: LAYOUT_MARGIN,
        w: EMPTY_GROUP_WIDTH,
        h: EMPTY_GROUP_HEIGHT,
      };
    } else {
      groups[group.id] = {
        x: minX - GROUP_PADDING,
        y: minY - GROUP_PADDING,
        w: maxX - minX + GROUP_PADDING * 2,
        h: maxY - minY + GROUP_PADDING * 2,
      };
    }
  }

  return { nodes, groups };
}
