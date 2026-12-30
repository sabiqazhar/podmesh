import type { SceneNode } from './document';

export type PortSide = 'top' | 'right' | 'bottom' | 'left';

export const PORT_SIDES: readonly PortSide[] = ['top', 'right', 'bottom', 'left'];

export interface Point {
  x: number;
  y: number;
}

export interface EdgeGeometry {
  start: Point;
  end: Point;
  c1: Point;
  c2: Point;
  midpoint: Point;
  startSide: PortSide;
  endSide: PortSide;
  startTangent: Point;
  endTangent: Point;
  path: string;
}

const SIDE_NORMALS: Record<PortSide, Point> = {
  top: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function format(value: number): number {
  const rounded = round(value);
  return Object.is(rounded, -0) ? 0 : rounded;
}

function normalize(vector: Point): Point {
  const length = Math.hypot(vector.x, vector.y);
  if (length === 0) return { x: 1, y: 0 };
  return { x: vector.x / length, y: vector.y / length };
}

function pointOnCubic(start: Point, c1: Point, c2: Point, end: Point, t: number): Point {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return {
    x: a * start.x + b * c1.x + c * c2.x + d * end.x,
    y: a * start.y + b * c1.y + c * c2.y + d * end.y,
  };
}

function pathFromPoints(start: Point, c1: Point, c2: Point, end: Point): string {
  return `M ${format(start.x)} ${format(start.y)} C ${format(c1.x)} ${format(c1.y)} ${format(c2.x)} ${format(c2.y)} ${format(end.x)} ${format(end.y)}`;
}

function buildGeometry(
  start: Point,
  c1: Point,
  c2: Point,
  end: Point,
  startSide: PortSide,
  endSide: PortSide,
): EdgeGeometry {
  return {
    start,
    end,
    c1,
    c2,
    midpoint: pointOnCubic(start, c1, c2, end, 0.5),
    startSide,
    endSide,
    startTangent: normalize({ x: c1.x - start.x, y: c1.y - start.y }),
    endTangent: normalize({ x: end.x - c2.x, y: end.y - c2.y }),
    path: pathFromPoints(start, c1, c2, end),
  };
}

export function portPoint(node: SceneNode, side: PortSide): Point {
  switch (side) {
    case 'top':
      return { x: node.x + node.width / 2, y: node.y };
    case 'right':
      return { x: node.x + node.width, y: node.y + node.height / 2 };
    case 'bottom':
      return { x: node.x + node.width / 2, y: node.y + node.height };
    case 'left':
      return { x: node.x, y: node.y + node.height / 2 };
  }
}

export function oppositeSide(side: PortSide): PortSide {
  switch (side) {
    case 'top':
      return 'bottom';
    case 'right':
      return 'left';
    case 'bottom':
      return 'top';
    case 'left':
      return 'right';
  }
}

export function edgeGeometry(source: SceneNode, target: SceneNode): EdgeGeometry {
  if (source.id === target.id) {
    const startSide: PortSide = 'right';
    const endSide: PortSide = 'top';
    const start = portPoint(source, startSide);
    const end = portPoint(source, endSide);
    const loopOffset = 72;
    const startNormal = SIDE_NORMALS[startSide];
    const endNormal = SIDE_NORMALS[endSide];
    const c1 = {
      x: start.x + startNormal.x * loopOffset,
      y: start.y + startNormal.y * loopOffset,
    };
    const c2 = {
      x: end.x + endNormal.x * loopOffset,
      y: end.y + endNormal.y * loopOffset,
    };
    return buildGeometry(start, c1, c2, end, startSide, endSide);
  }

  const sourceCenter = {
    x: source.x + source.width / 2,
    y: source.y + source.height / 2,
  };
  const targetCenter = {
    x: target.x + target.width / 2,
    y: target.y + target.height / 2,
  };
  const dx = targetCenter.x - sourceCenter.x;
  const dy = targetCenter.y - sourceCenter.y;

  let startSide: PortSide;
  let endSide: PortSide;
  if (Math.abs(dx) >= Math.abs(dy)) {
    if (dx >= 0) {
      startSide = 'right';
      endSide = 'left';
    } else {
      startSide = 'left';
      endSide = 'right';
    }
  } else if (dy >= 0) {
    startSide = 'bottom';
    endSide = 'top';
  } else {
    startSide = 'top';
    endSide = 'bottom';
  }

  const start = portPoint(source, startSide);
  const end = portPoint(target, endSide);
  const horizontal = startSide === 'left' || startSide === 'right';
  const span = Math.abs(horizontal ? end.x - start.x : end.y - start.y);
  const offset = Math.max(36, Math.min(180, span * 0.5));
  const startNormal = SIDE_NORMALS[startSide];
  const endNormal = SIDE_NORMALS[endSide];
  const c1 = {
    x: start.x + startNormal.x * offset,
    y: start.y + startNormal.y * offset,
  };
  const c2 = {
    x: end.x + endNormal.x * offset,
    y: end.y + endNormal.y * offset,
  };
  return buildGeometry(start, c1, c2, end, startSide, endSide);
}

export function connectionPreviewGeometry(
  source: SceneNode,
  side: PortSide,
  pointer: Point,
): EdgeGeometry {
  const start = portPoint(source, side);
  const normal = SIDE_NORMALS[side];
  const dx = pointer.x - start.x;
  const dy = pointer.y - start.y;
  const distance = Math.hypot(dx, dy);
  const offset = Math.max(36, Math.min(120, distance * 0.4));
  const travel = distance > 0 ? { x: dx / distance, y: dy / distance } : normal;
  const tail = Math.min(48, Math.max(12, distance * 0.3));
  const c1 = {
    x: start.x + normal.x * offset,
    y: start.y + normal.y * offset,
  };
  const c2 = {
    x: pointer.x - travel.x * tail,
    y: pointer.y - travel.y * tail,
  };
  return buildGeometry(start, c1, c2, pointer, side, oppositeSide(side));
}

export function findNodeAtPoint(
  nodes: readonly SceneNode[],
  point: Point,
  excludeId?: string,
): SceneNode | null {
  for (let index = nodes.length - 1; index >= 0; index -= 1) {
    const node = nodes[index];
    if (!node || node.id === excludeId) continue;
    if (
      point.x >= node.x &&
      point.x <= node.x + node.width &&
      point.y >= node.y &&
      point.y <= node.y + node.height
    ) {
      return node;
    }
  }
  return null;
}

export function arrowheadPoints(tip: Point, direction: Point, length = 9, width = 7): string {
  const unit = normalize(direction);
  const baseX = tip.x - unit.x * length;
  const baseY = tip.y - unit.y * length;
  const perpX = -unit.y;
  const perpY = unit.x;
  const halfWidth = width / 2;
  const left = {
    x: baseX + perpX * halfWidth,
    y: baseY + perpY * halfWidth,
  };
  const right = {
    x: baseX - perpX * halfWidth,
    y: baseY - perpY * halfWidth,
  };
  return [tip, left, right].map((point) => `${format(point.x)},${format(point.y)}`).join(' ');
}
