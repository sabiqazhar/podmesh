import { describe, expect, it } from 'vitest';
import type { SceneNode } from './document';
import {
  arrowheadPoints,
  connectionPreviewGeometry,
  edgeGeometry,
  findNodeAtPoint,
  portPoint,
  PORT_SIDES,
} from './edgeGeometry';

function node(id: string, x: number, y: number, width = 80, height = 40): SceneNode {
  return {
    id,
    label: id,
    shape: 'rect',
    classes: [],
    styles: {},
    x,
    y,
    width,
    height,
  };
}

describe('edge geometry', () => {
  it('computes the four port points on the node boundary', () => {
    const source = node('N1', 100, 50);

    expect(PORT_SIDES).toEqual(['top', 'right', 'bottom', 'left']);
    expect(portPoint(source, 'top')).toEqual({ x: 140, y: 50 });
    expect(portPoint(source, 'right')).toEqual({ x: 180, y: 70 });
    expect(portPoint(source, 'bottom')).toEqual({ x: 140, y: 90 });
    expect(portPoint(source, 'left')).toEqual({ x: 100, y: 70 });
  });

  it('routes horizontal edges from the right side to the left side', () => {
    const source = node('N1', 0, 0);
    const target = node('N2', 240, 120);

    const geometry = edgeGeometry(source, target);

    expect(geometry.startSide).toBe('right');
    expect(geometry.endSide).toBe('left');
    expect(geometry.start).toEqual({ x: 80, y: 20 });
    expect(geometry.end).toEqual({ x: 240, y: 140 });
    expect(geometry.midpoint).toEqual({ x: 160, y: 80 });
    expect(geometry.path).toBe(geometry.path.trim());
    expect(geometry.path).toContain('C');
  });

  it('routes vertical edges from the bottom side to the top side', () => {
    const source = node('N1', 0, 0);
    const target = node('N2', 20, 220);

    const geometry = edgeGeometry(source, target);

    expect(geometry.startSide).toBe('bottom');
    expect(geometry.endSide).toBe('top');
    expect(geometry.start).toEqual({ x: 40, y: 40 });
    expect(geometry.end).toEqual({ x: 60, y: 220 });
    expect(geometry.midpoint).toEqual({ x: 50, y: 130 });
  });

  it('re-routes when a node moves', () => {
    const source = node('N1', 0, 0);
    const target = node('N2', 240, 120);
    const before = edgeGeometry(source, target);
    const moved = { ...target, x: 0, y: 260 };
    const after = edgeGeometry(source, moved);

    expect(after.path).not.toBe(before.path);
    expect(after.end).toEqual(portPoint(moved, 'top'));
    expect(after.startSide).toBe('bottom');
  });

  it('produces a finite self-loop route', () => {
    const source = node('N1', 100, 100);

    const geometry = edgeGeometry(source, source);

    expect(geometry.path).toContain('C');
    expect(Number.isFinite(geometry.midpoint.x)).toBe(true);
    expect(Number.isFinite(geometry.midpoint.y)).toBe(true);
    expect(geometry.start).not.toEqual(geometry.end);
  });

  it('builds a live preview starting from the chosen port', () => {
    const source = node('N1', 100, 100);
    const pointer = { x: 360, y: 260 };

    const geometry = connectionPreviewGeometry(source, 'right', pointer);

    expect(geometry.start).toEqual(portPoint(source, 'right'));
    expect(geometry.end).toEqual(pointer);
    expect(geometry.startSide).toBe('right');
    expect(geometry.path).toContain('C');
  });

  it('hit-tests nodes while excluding the source node', () => {
    const source = node('N1', 0, 0);
    const target = node('N2', 100, 100);
    const nodes = [source, target];

    expect(findNodeAtPoint(nodes, { x: 10, y: 10 }, 'N1')).toBeNull();
    expect(findNodeAtPoint(nodes, { x: 120, y: 120 }, 'N1')?.id).toBe('N2');
    expect(findNodeAtPoint(nodes, { x: 400, y: 400 }, 'N1')).toBeNull();
  });

  it('computes a stable arrowhead polygon pointing along a direction', () => {
    const points = arrowheadPoints({ x: 10, y: 10 }, { x: 1, y: 0 });

    expect(points).toBe('10,10 1,13.5 1,6.5');
  });
});
