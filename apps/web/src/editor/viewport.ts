export interface Point {
  x: number;
  y: number;
}

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const MIN_ZOOM = 0.2;
export const MAX_ZOOM = 3.5;
export const DEFAULT_VIEWPORT: Viewport = { x: 0, y: 0, zoom: 1 };

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

export function screenToWorld(viewport: Viewport, screen: Point): Point {
  return {
    x: (screen.x - viewport.x) / viewport.zoom,
    y: (screen.y - viewport.y) / viewport.zoom,
  };
}

export function worldToScreen(viewport: Viewport, world: Point): Point {
  return {
    x: world.x * viewport.zoom + viewport.x,
    y: world.y * viewport.zoom + viewport.y,
  };
}

export function zoomAt(viewport: Viewport, pointer: Point, nextZoom: number): Viewport {
  const zoom = clampZoom(nextZoom);
  const anchor = screenToWorld(viewport, pointer);
  return {
    x: pointer.x - anchor.x * zoom,
    y: pointer.y - anchor.y * zoom,
    zoom,
  };
}

export function fitViewport(
  bounds: Bounds | null,
  size: { width: number; height: number },
  padding = 56,
): Viewport {
  if (!bounds || bounds.w <= 0 || bounds.h <= 0 || size.width <= 0 || size.height <= 0) {
    return DEFAULT_VIEWPORT;
  }

  const availableWidth = size.width - padding * 2;
  const availableHeight = size.height - padding * 2;
  if (availableWidth <= 0 || availableHeight <= 0) {
    return DEFAULT_VIEWPORT;
  }

  const fitZoom = Math.min(availableWidth / bounds.w, availableHeight / bounds.h, 1);
  const zoom = clampZoom(fitZoom);
  return {
    x: size.width / 2 - (bounds.x + bounds.w / 2) * zoom,
    y: size.height / 2 - (bounds.y + bounds.h / 2) * zoom,
    zoom,
  };
}
