import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  DragEvent as ReactDragEvent,
  PointerEvent as ReactPointerEvent,
  RefObject,
} from 'react';
import { sizeNode } from '@podmesh/model';
import type { Doc } from 'yjs';
import type { BoardScene } from './document';
import { addGroup, addNode, moveNode, removeNode } from './document';
import { GroupView, NodeView, ShapeGeometry } from './NodeView';
import { PALETTE_SHAPES, SHAPE_DRAG_MIME, type ShapeId } from './shapes';
import {
  DEFAULT_VIEWPORT,
  fitViewport,
  screenToWorld,
  zoomAt,
  type Bounds,
  type Viewport,
} from './viewport';

const GRID_SIZE = 20;
const GROUP_DEFAULT_WIDTH = 320;
const GROUP_DEFAULT_HEIGHT = 210;

export interface PlacementState {
  shapeId: ShapeId;
  token: number;
}

export interface CanvasStatus {
  zoom: number;
  selectionLabel: string;
  placementLabel: string | null;
}

interface CanvasProps {
  hasBoard: boolean;
  scene: BoardScene;
  doc: Doc | null;
  direction: 'TD' | 'BT' | 'LR' | 'RL';
  showGrid: boolean;
  canvasRef: RefObject<HTMLElement | null>;
  placement: PlacementState | null;
  onPlacementComplete: () => void;
  onStatusChange: (status: CanvasStatus) => void;
}

const PALETTE_BY_ID = new Map(PALETTE_SHAPES.map((shape) => [shape.id, shape]));

function parseShapeId(value: string): ShapeId | null {
  return PALETTE_SHAPES.some((item) => item.id === value) ? (value as ShapeId) : null;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    isTypingTarget(target) ||
    tag === 'BUTTON' ||
    tag === 'A' ||
    target.closest('[role="dialog"], [inert]') !== null
  );
}

function sceneBounds(scene: BoardScene): Bounds | null {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const node of scene.nodes) {
    minX = Math.min(minX, node.x);
    minY = Math.min(minY, node.y);
    maxX = Math.max(maxX, node.x + node.width);
    maxY = Math.max(maxY, node.y + node.height);
  }
  for (const group of scene.groups) {
    minX = Math.min(minX, group.x);
    minY = Math.min(minY, group.y);
    maxX = Math.max(maxX, group.x + group.w);
    maxY = Math.max(maxY, group.y + group.h);
  }

  if (!Number.isFinite(minX)) return null;
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

function DiagramMotif({ direction }: { direction: CanvasProps['direction'] }) {
  if (direction === 'LR' || direction === 'RL') {
    return (
      <svg
        className="canvas-motif"
        viewBox="0 0 208 96"
        width="208"
        height="96"
        aria-hidden="true"
        focusable="false"
      >
        <g transform={direction === 'RL' ? 'rotate(180 104 48)' : undefined}>
          <g className="motif-edge">
            <path d="M60 48h14" />
            <path d="m73.5 43.5 4.5 4.5-4.5 4.5" />
            <path d="M130 48h20" />
            <path d="m149.5 43.5 4.5 4.5-4.5 4.5" />
          </g>
          <g className="motif-node">
            <rect x="4" y="36" width="56" height="24" rx="12" />
            <rect x="82" y="35" width="48" height="26" rx="2" />
            <path d="M176 32 192 48 176 64 160 48Z" />
          </g>
        </g>
      </svg>
    );
  }

  return (
    <svg
      className="canvas-motif"
      viewBox="0 0 160 132"
      width="160"
      height="132"
      aria-hidden="true"
      focusable="false"
    >
      <g transform={direction === 'BT' ? 'rotate(180 80 66)' : undefined}>
        <g className="motif-edge">
          <path d="M80 30v16" />
          <path d="m75.5 45.5 4.5 4.5 4.5-4.5" />
          <path d="M80 78v12" />
          <path d="m75.5 89.5 4.5 4.5 4.5-4.5" />
        </g>
        <g className="motif-node">
          <rect x="48" y="6" width="64" height="24" rx="12" />
          <rect x="44" y="52" width="72" height="26" rx="2" />
          <path d="M80 96 96 112 80 128 64 112Z" />
        </g>
      </g>
    </svg>
  );
}

function PlacementGhost({ shapeId, x, y }: { shapeId: ShapeId; x: number; y: number }) {
  const item = PALETTE_BY_ID.get(shapeId);
  if (!item) return null;
  if (shapeId === 'group') {
    return (
      <g
        className="placement-ghost"
        transform={`translate(${x - GROUP_DEFAULT_WIDTH / 2} ${y - GROUP_DEFAULT_HEIGHT / 2})`}
      >
        <rect
          className="node-shape"
          x="0"
          y="0"
          width={GROUP_DEFAULT_WIDTH}
          height={GROUP_DEFAULT_HEIGHT}
          rx="8"
        />
      </g>
    );
  }
  const size = sizeNode(item.label, shapeId);
  return (
    <g
      className="placement-ghost"
      transform={`translate(${x - size.width / 2} ${y - size.height / 2})`}
    >
      <ShapeGeometry shape={shapeId} width={size.width} height={size.height} />
      <text
        className="node-label"
        x={size.width / 2}
        y={size.height / 2}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {item.label}
      </text>
    </g>
  );
}

export function Canvas({
  hasBoard,
  scene,
  doc,
  direction,
  showGrid,
  canvasRef,
  placement,
  onPlacementComplete,
  onStatusChange,
}: CanvasProps) {
  const [viewport, setViewport] = useState<Viewport>(DEFAULT_VIEWPORT);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [dragPreview, setDragPreview] = useState<{ id: string; x: number; y: number } | null>(null);
  const [panning, setPanning] = useState(false);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [dropActive, setDropActive] = useState(false);
  const [ghost, setGhost] = useState<{ shapeId: ShapeId; x: number; y: number } | null>(null);

  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;
  const docRef = useRef(doc);
  docRef.current = doc;
  const placementRef = useRef(placement);
  placementRef.current = placement;
  const spaceHeldRef = useRef(spaceHeld);
  spaceHeldRef.current = spaceHeld;
  const handledPlacementTokenRef = useRef(0);

  const panSessionRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
    button: number;
    space: boolean;
  } | null>(null);

  const dragSessionRef = useRef<{
    pointerId: number;
    id: string;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    x: number;
    y: number;
    moved: boolean;
    rafId: number | null;
  } | null>(null);

  function eventToWorld(clientX: number, clientY: number) {
    const rect = canvasRef.current?.getBoundingClientRect();
    const left = rect?.left ?? 0;
    const top = rect?.top ?? 0;
    return screenToWorld(viewportRef.current, { x: clientX - left, y: clientY - top });
  }

  const createItemAt = useCallback(
    (shapeId: ShapeId, worldX: number, worldY: number) => {
      if (!doc) return;
      const item = PALETTE_BY_ID.get(shapeId);
      if (!item) return;
      if (shapeId === 'group') {
        addGroup(doc, {
          title: 'Group',
          x: worldX - GROUP_DEFAULT_WIDTH / 2,
          y: worldY - GROUP_DEFAULT_HEIGHT / 2,
          w: GROUP_DEFAULT_WIDTH,
          h: GROUP_DEFAULT_HEIGHT,
        });
        return;
      }
      const size = sizeNode(item.label, shapeId);
      const id = addNode(doc, {
        label: item.label,
        shape: shapeId,
        x: worldX - size.width / 2,
        y: worldY - size.height / 2,
      });
      setSelectedId(id);
    },
    [doc],
  );

  useEffect(() => {
    if (!doc || !placement || placement.token === 0) return;
    if (handledPlacementTokenRef.current === placement.token) return;
    handledPlacementTokenRef.current = placement.token;
    const rect = canvasRef.current?.getBoundingClientRect();
    const center = screenToWorld(viewportRef.current, {
      x: (rect?.width ?? 0) / 2,
      y: (rect?.height ?? 0) / 2,
    });
    createItemAt(placement.shapeId, center.x, center.y);
  }, [canvasRef, createItemAt, doc, placement]);

  useEffect(() => {
    if (!placement) setGhost(null);
  }, [placement]);

  useEffect(() => {
    setSelectedId(null);
    setHoveredId(null);
    setDragPreview(null);
    setGhost(null);
  }, [doc]);

  const handleFit = useCallback(() => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    setViewport(
      fitViewport(sceneBounds(sceneRef.current), { width: rect.width, height: rect.height }),
    );
  }, [canvasRef]);

  const zoomBy = useCallback(
    (factor: number) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      const width = rect?.width ?? 0;
      const height = rect?.height ?? 0;
      setViewport((current) =>
        zoomAt(current, { x: width / 2, y: height / 2 }, current.zoom * factor),
      );
    },
    [canvasRef],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hasBoard) return;
    function handleWheel(event: WheelEvent) {
      event.preventDefault();
      const rect = canvas?.getBoundingClientRect();
      if (!rect) return;
      const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      const factor = Math.exp(-event.deltaY * 0.0015);
      setViewport((current) => zoomAt(current, point, current.zoom * factor));
    }
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, [canvasRef, hasBoard]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.code !== 'Space' || isInteractiveTarget(event.target)) return;
      setSpaceHeld(true);
      if (hasBoard && !event.repeat) event.preventDefault();
    }
    function handleKeyUp(event: KeyboardEvent) {
      if (event.code === 'Space') setSpaceHeld(false);
    }
    function handleBlur() {
      setSpaceHeld(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [hasBoard]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!hasBoard || isTypingTarget(event.target)) return;
      if (
        event.target instanceof Element &&
        event.target.closest('[role="dialog"], [inert]') !== null
      ) {
        return;
      }

      if (event.key === 'Escape') {
        if (placementRef.current) onPlacementComplete();
        setSelectedId(null);
        setGhost(null);
        return;
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (!selectedId || !docRef.current) return;
        event.preventDefault();
        removeNode(docRef.current, selectedId);
        setSelectedId(null);
        setDragPreview(null);
        return;
      }

      if (event.key === '0') {
        if (event.ctrlKey || event.metaKey || (!event.altKey && !event.shiftKey)) {
          event.preventDefault();
          handleFit();
        }
        return;
      }

      const mod = event.ctrlKey || event.metaKey;
      if (mod && (event.key === '+' || event.key === '=')) {
        event.preventDefault();
        zoomBy(1.2);
      } else if (mod && (event.key === '-' || event.key === '_')) {
        event.preventDefault();
        zoomBy(1 / 1.2);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleFit, hasBoard, onPlacementComplete, selectedId, zoomBy]);

  const updateGhost = (clientX: number, clientY: number, shapeId: ShapeId) => {
    const point = eventToWorld(clientX, clientY);
    setGhost({ shapeId, x: point.x, y: point.y });
  };

  function handleCanvasPointerDown(event: ReactPointerEvent<HTMLElement>) {
    if (!hasBoard) return;
    const target = event.target;
    if (target instanceof Element && target.closest('.canvas-controls')) return;

    if (event.button === 0 && placement && !spaceHeld) {
      event.preventDefault();
      const point = eventToWorld(event.clientX, event.clientY);
      createItemAt(placement.shapeId, point.x, point.y);
      onPlacementComplete();
      setGhost(null);
      return;
    }

    if (!(spaceHeld || event.button === 1 || event.button === 0)) return;
    event.preventDefault();
    canvasRef.current?.focus();
    canvasRef.current?.setPointerCapture(event.pointerId);
    panSessionRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: viewportRef.current.x,
      originY: viewportRef.current.y,
      moved: false,
      button: event.button,
      space: spaceHeld,
    };
  }

  const handleNodePointerDown = useCallback(
    (event: ReactPointerEvent<SVGGElement>, id: string) => {
      if (event.button === 1 || spaceHeldRef.current) return;
      if (event.button !== 0) return;
      event.stopPropagation();
      event.preventDefault();
      canvasRef.current?.focus();
      canvasRef.current?.setPointerCapture(event.pointerId);
      setSelectedId(id);
      const node = sceneRef.current.nodes.find((item) => item.id === id);
      if (!node) return;
      setDragPreview({ id, x: node.x, y: node.y });
      dragSessionRef.current = {
        pointerId: event.pointerId,
        id,
        startX: event.clientX,
        startY: event.clientY,
        originX: node.x,
        originY: node.y,
        x: node.x,
        y: node.y,
        moved: false,
        rafId: null,
      };
    },
    [canvasRef],
  );

  const handleNodePointerEnter = useCallback((id: string) => {
    setHoveredId(id);
  }, []);

  const handleNodePointerLeave = useCallback((id: string) => {
    setHoveredId((current) => (current === id ? null : current));
  }, []);

  function handlePointerMove(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragSessionRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      const zoom = viewportRef.current.zoom;
      const dx = (event.clientX - drag.startX) / zoom;
      const dy = (event.clientY - drag.startY) / zoom;
      if (!drag.moved && Math.hypot(dx * zoom, dy * zoom) < 3) return;
      drag.moved = true;
      drag.x = Math.round(drag.originX + dx);
      drag.y = Math.round(drag.originY + dy);
      if (drag.rafId === null) {
        drag.rafId = window.requestAnimationFrame(() => {
          const current = dragSessionRef.current;
          if (!current) return;
          setDragPreview({ id: current.id, x: current.x, y: current.y });
          current.rafId = null;
        });
      }
      return;
    }

    const pan = panSessionRef.current;
    if (pan && pan.pointerId === event.pointerId) {
      const dx = event.clientX - pan.startX;
      const dy = event.clientY - pan.startY;
      if (!pan.moved && Math.hypot(dx, dy) < 3) return;
      if (!pan.moved) {
        pan.moved = true;
        setPanning(true);
      }
      setViewport({ x: pan.originX + dx, y: pan.originY + dy, zoom: viewportRef.current.zoom });
      return;
    }

    if (placement && !spaceHeld && event.buttons === 0) {
      updateGhost(event.clientX, event.clientY, placement.shapeId);
    }
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragSessionRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      if (drag.rafId !== null) window.cancelAnimationFrame(drag.rafId);
      dragSessionRef.current = null;
      setDragPreview(null);
      if (drag.moved && docRef.current) {
        moveNode(docRef.current, drag.id, drag.x, drag.y);
      }
      return;
    }

    const pan = panSessionRef.current;
    if (pan && pan.pointerId === event.pointerId) {
      panSessionRef.current = null;
      setPanning(false);
      if (!pan.moved && pan.button === 0 && !pan.space) {
        setSelectedId(null);
      }
    }
  }

  function handleDragOver(event: ReactDragEvent<HTMLElement>) {
    if (!hasBoard || !doc) return;
    const types = Array.from(event.dataTransfer.types);
    if (!types.includes(SHAPE_DRAG_MIME) && !types.includes('text/plain')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    setDropActive(true);
    const activeShape = placementRef.current?.shapeId;
    if (activeShape) updateGhost(event.clientX, event.clientY, activeShape);
  }

  function handleDragLeave(event: ReactDragEvent<HTMLElement>) {
    const related = event.relatedTarget;
    if (related instanceof Node && event.currentTarget.contains(related)) return;
    setDropActive(false);
    setGhost(null);
  }

  function handleDrop(event: ReactDragEvent<HTMLElement>) {
    if (!hasBoard || !doc) return;
    event.preventDefault();
    setDropActive(false);
    setGhost(null);
    const raw =
      event.dataTransfer.getData(SHAPE_DRAG_MIME) || event.dataTransfer.getData('text/plain');
    const shapeId = parseShapeId(raw);
    if (!shapeId) return;
    const point = eventToWorld(event.clientX, event.clientY);
    createItemAt(shapeId, point.x, point.y);
    onPlacementComplete();
  }

  const selectedNode = scene.nodes.find((node) => node.id === selectedId);
  const selectionLabel = selectedNode ? '1 node selected' : 'No selection';
  const placementLabel = placement
    ? `Placing ${PALETTE_BY_ID.get(placement.shapeId)?.label ?? placement.shapeId} — click canvas to place, Esc to cancel`
    : null;

  useEffect(() => {
    onStatusChange({ zoom: viewport.zoom, selectionLabel, placementLabel });
  }, [onStatusChange, placementLabel, selectionLabel, viewport.zoom]);

  const nodesForRender = scene.nodes.map((node) =>
    dragPreview && dragPreview.id === node.id
      ? { ...node, x: dragPreview.x, y: dragPreview.y }
      : node,
  );
  const isEmptyBoard = scene.nodes.length === 0 && scene.groups.length === 0;
  const gridStyle =
    hasBoard && showGrid
      ? {
          backgroundSize: `${GRID_SIZE * viewport.zoom}px ${GRID_SIZE * viewport.zoom}px`,
          backgroundPosition: `${viewport.x}px ${viewport.y}px`,
        }
      : undefined;

  return (
    <main
      ref={canvasRef}
      id="board-canvas"
      className="canvas"
      aria-label="Diagram canvas"
      tabIndex={hasBoard ? 0 : -1}
      data-grid={hasBoard && showGrid ? 'on' : 'off'}
      data-pan={panning ? 'active' : spaceHeld ? 'ready' : 'idle'}
      data-placement={placement ? 'active' : 'idle'}
      data-drop={dropActive ? 'active' : 'idle'}
      style={gridStyle}
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={() => setGhost(null)}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {hasBoard ? (
        isEmptyBoard ? (
          <div className="canvas-empty">
            <DiagramMotif direction={direction} />
            <h2 className="canvas-empty-title">This board is empty</h2>
            <p className="canvas-empty-body">
              Drag a shape from the Shapes tab onto the canvas, or click a shape to place it at the
              center of the viewport.
            </p>
          </div>
        ) : null
      ) : (
        <div className="canvas-empty">
          <h2 className="canvas-empty-title">Select a board or create one.</h2>
          <p className="canvas-empty-body">
            Open a board from the Files tab or create a new one to start a session.
          </p>
        </div>
      )}

      {hasBoard && (
        <svg className="canvas-svg" aria-hidden="true" focusable="false">
          <g
            className="world"
            transform={`translate(${viewport.x} ${viewport.y}) scale(${viewport.zoom})`}
          >
            {scene.groups.map((group) => (
              <GroupView key={group.id} group={group} />
            ))}
            {nodesForRender.map((node) => (
              <NodeView
                key={node.id}
                node={node}
                selected={node.id === selectedId}
                hovered={node.id === hoveredId}
                dragging={dragPreview?.id === node.id}
                onPointerDown={handleNodePointerDown}
                onPointerEnter={handleNodePointerEnter}
                onPointerLeave={handleNodePointerLeave}
              />
            ))}
            {ghost && <PlacementGhost shapeId={ghost.shapeId} x={ghost.x} y={ghost.y} />}
          </g>
        </svg>
      )}

      {hasBoard && (
        <div className="canvas-controls" role="group" aria-label="Canvas zoom controls">
          <button
            type="button"
            className="icon-button"
            aria-label="Zoom out"
            title="Zoom out"
            onClick={() => zoomBy(1 / 1.2)}
          >
            <ZoomOut size={16} aria-hidden="true" />
          </button>
          <span className="canvas-zoom-value" aria-live="off">
            {Math.round(viewport.zoom * 100)}%
          </span>
          <button
            type="button"
            className="icon-button"
            aria-label="Zoom in"
            title="Zoom in"
            onClick={() => zoomBy(1.2)}
          >
            <ZoomIn size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label="Fit diagram"
            title="Fit diagram (0)"
            onClick={handleFit}
          >
            <Maximize2 size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </main>
  );
}
