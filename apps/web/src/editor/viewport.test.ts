import { describe, expect, it } from 'vitest';
import {
  DEFAULT_VIEWPORT,
  MAX_ZOOM,
  MIN_ZOOM,
  clampZoom,
  fitViewport,
  screenToWorld,
  worldToScreen,
  zoomAt,
} from './viewport';

describe('viewport math', () => {
  it('clamps zoom to the supported 20%-350% range', () => {
    expect(clampZoom(0.1)).toBe(MIN_ZOOM);
    expect(clampZoom(0.5)).toBe(0.5);
    expect(clampZoom(9)).toBe(MAX_ZOOM);
  });

  it('converts between screen and world coordinates', () => {
    const viewport = { x: 40, y: -20, zoom: 2 };
    const world = screenToWorld(viewport, { x: 140, y: 80 });
    expect(world).toEqual({ x: 50, y: 50 });
    expect(worldToScreen(viewport, world)).toEqual({ x: 140, y: 80 });
  });

  it('zooms toward the pointer so the world point under it stays fixed', () => {
    const viewport = { x: 0, y: 0, zoom: 1 };
    const pointer = { x: 200, y: 120 };
    const before = screenToWorld(viewport, pointer);
    const next = zoomAt(viewport, pointer, 2);

    expect(next.zoom).toBe(2);
    expect(screenToWorld(next, pointer)).toEqual(before);
  });

  it('fits content inside the viewport with padding', () => {
    const fitted = fitViewport({ x: 0, y: 0, w: 1000, h: 400 }, { width: 800, height: 600 }, 56);

    expect(fitted.zoom).toBeCloseTo(0.688);
    expect(worldToScreen(fitted, { x: 0, y: 0 }).x).toBeCloseTo(56);
    expect(worldToScreen(fitted, { x: 1000, y: 400 }).x).toBeCloseTo(744);
    expect(worldToScreen(fitted, { x: 500, y: 200 }).x).toBeCloseTo(400);
    expect(worldToScreen(fitted, { x: 500, y: 200 }).y).toBeCloseTo(300);
  });

  it('returns the default viewport for empty content', () => {
    expect(fitViewport(null, { width: 800, height: 600 })).toEqual(DEFAULT_VIEWPORT);
  });
});
