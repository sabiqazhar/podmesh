import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  DragEvent as ReactDragEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  RefObject,
} from 'react';
import { sizeNode, type BoardEdge } from '@podmesh/model';
import type { Doc } from 'yjs';
import type { BoardScene, NodeClipboard, SceneNode } from './document';
import {
  addEdge,
  addGroup,
  addNode,
  copyNodes,
  duplicateNodes,
  moveNodes,
  pasteNodes,
  removeSelection,
  updateEdgeLabel,
  updateNodeLabel,
} from './document';
import { ConnectionPreview, EdgeEndpointHandles, EdgeView } from './EdgeView';
import type { EdgeGeometry, PortSide, Point } from './edgeGeometry';
import { connectionPreviewGeometry, edgeGeometry, findNodeAtPoint } from './edgeGeometry';
import { GroupView, NodeView, ShapeGeometry } from './NodeView';
import { PALETTE_SHAPES, SHAPE_DRAG_MIME, type ShapeId } from './shapes';
import { resolveEditorShortcut } from './shortcuts';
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
const DEFAULT_NODE_LABEL = 'Process';

export interface PlacementState {
  shapeId: ShapeId;
  token: number;
}

export interface CanvasStatus {
  zoom: number;
  selectionLabel: string;
  placementLabel: string | null;
  modeLabel: string | null;
}

interface CanvasProps {
  hasBoard: boolean;
  scene: BoardScene;
  doc: Doc | null;
  direction: 'TD' | 'BT' | 'LR' | 'RL';
  showGrid: boolean;
  canvasRef: RefObject<HTMLElement | null>;
  placement: PlacementState | null;
  selectedIds: string[];
  selectedEdgeIds: string[];
  onSelectionChange: (ids: string[]) => void;
  onEdgeSelectionChange: (ids: string[]) => void;
  onPlacementComplete: () => void;
  onStatusChange: (status: CanvasStatus) => void;
  onUndo: () => void;
  onRedo: () => void;
}

interface ConnectingState {
  sourceId: string;
  sourceSide: PortSide;
  pointer: Point;
  targetId: string | null;
}

function selectionStatusLabel(nodeCount: number, edgeCount: number): string {
  if (nodeCount === 0 && edgeCount === 0) return 'No selection';
  if (edgeCount === 0) return nodeCount === 1 ? '1 node selected' : `${nodeCount} nodes selected`;
  if (nodeCount === 0) return edgeCount === 1 ? '1 edge selected' : `${edgeCount} edges selected`;
  const nodePart = `${nodeCount} ${nodeCount === 1 ? 'node' : 'nodes'}`;
  const edgePart = `${edgeCount} ${edgeCount === 1 ? 'edge' : 'edges'}`;
  return `${nodePart}, ${edgePart} selected`;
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

function InlineLabelEditor({
  node,
  onCommit,
  onCancel,
}: {
  node: SceneNode;
  onCommit: (label: string) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(node.label);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    const textarea = textareaRef.current;
    textarea?.focus();
    textarea?.select();
  }, []);

  function commit() {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onCommit(draft);
  }

  function cancel() {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onCancel();
  }

  return (
    <foreignObject
      className="node-inline-editor"
      x={node.x}
      y={node.y}
      width={node.width}
      height={node.height}
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      <div className="node-inline-editor-box">
        <textarea
          ref={textareaRef}
          className="node-inline-input"
          aria-label={`Edit label for ${node.label || node.id}`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              commit();
            }
            if (event.key === 'Escape') {
              event.preventDefault();
              cancel();
            }
          }}
        />
      </div>
    </foreignObject>
  );
}

function InlineEdgeLabelEditor({
  geometry,
  label,
  onCommit,
  onCancel,
}: {
  geometry: EdgeGeometry;
  label: string;
  onCommit: (label: string) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(label);
  const inputRef = useRef<HTMLInputElement>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    const input = inputRef.current;
    input?.focus();
    input?.select();
  }, []);

  function commit() {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onCommit(draft);
  }

  function cancel() {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onCancel();
  }

  const width = 180;
  const height = 34;
  return (
    <foreignObject
      className="edge-inline-editor"
      x={geometry.midpoint.x - width / 2}
      y={geometry.midpoint.y - height / 2}
      width={width}
      height={height}
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      <div className="edge-inline-editor-box">
        <input
          ref={inputRef}
          className="edge-inline-input"
          type="text"
          aria-label="Edit edge label"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === 'Enter') {
              event.preventDefault();
              commit();
            }
            if (event.key === 'Escape') {
              event.preventDefault();
              cancel();
            }
          }}
        />
      </div>
    </foreignObject>
  );
}

function MultiSelectionBox({ nodes }: { nodes: SceneNode[] }) {
  if (nodes.length < 2) return null;
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const node of nodes) {
    minX = Math.min(minX, node.x);
    minY = Math.min(minY, node.y);
    maxX = Math.max(maxX, node.x + node.width);
    maxY = Math.max(maxY, node.y + node.height);
  }
  return (
    <g className="multi-selection" aria-hidden="true">
      <rect
        className="multi-selection-box"
        x={minX - 6}
        y={minY - 6}
        width={maxX - minX + 12}
        height={maxY - minY + 12}
        rx="10"
      />
      <text className="multi-selection-count" x={minX - 6} y={minY - 14}>
        {nodes.length} selected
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
  selectedIds,
  selectedEdgeIds,
  onSelectionChange,
  onEdgeSelectionChange,
  onPlacementComplete,
  onStatusChange,
  onUndo,
  onRedo,
}: CanvasProps) {
  const [viewport, setViewport] = useState<Viewport>(DEFAULT_VIEWPORT);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingEdgeId, setEditingEdgeId] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<ConnectingState | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [dragPreview, setDragPreview] = useState<{
    ids: string[];
    dx: number;
    dy: number;
  } | null>(null);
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
  const selectedIdsRef = useRef(selectedIds);
  selectedIdsRef.current = selectedIds;
  const selectedEdgeIdsRef = useRef(selectedEdgeIds);
  selectedEdgeIdsRef.current = selectedEdgeIds;
  const connectingRef = useRef<ConnectingState | null>(connecting);
  connectingRef.current = connecting;
  const connectSessionRef = useRef<{
    pointerId: number;
    sourceId: string;
    sourceSide: PortSide;
  } | null>(null);
  const clipboardRef = useRef<NodeClipboard | null>(null);
  const pasteCountRef = useRef(0);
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
    origins: { id: string; x: number; y: number }[];
    dx: number;
    dy: number;
    moved: boolean;
    rafId: number | null;
    collapseOnClick: boolean;
  } | null>(null);

  function eventToWorld(clientX: number, clientY: number) {
    const rect = canvasRef.current?.getBoundingClientRect();
    const left = rect?.left ?? 0;
    const top = rect?.top ?? 0;
    return screenToWorld(viewportRef.current, { x: clientX - left, y: clientY - top });
  }

  const applySelection = useCallback(
    (ids: string[], edgeIds: string[] = []) => {
      selectedIdsRef.current = ids;
      selectedEdgeIdsRef.current = edgeIds;
      onSelectionChange(ids);
      onEdgeSelectionChange(edgeIds);
    },
    [onEdgeSelectionChange, onSelectionChange],
  );

  const updateConnecting = useCallback((next: ConnectingState | null) => {
    connectingRef.current = next;
    setConnecting(next);
  }, []);

  const createItemAt = useCallback(
    (
      shapeId: ShapeId,
      worldX: number,
      worldY: number,
      options: { edit?: boolean; label?: string } = {},
    ) => {
      if (!doc) return null;
      const item = PALETTE_BY_ID.get(shapeId);
      if (!item) return null;
      if (shapeId === 'group') {
        addGroup(doc, {
          title: 'Group',
          x: worldX - GROUP_DEFAULT_WIDTH / 2,
          y: worldY - GROUP_DEFAULT_HEIGHT / 2,
          w: GROUP_DEFAULT_WIDTH,
          h: GROUP_DEFAULT_HEIGHT,
        });
        return null;
      }
      const label = options.label ?? item.label;
      const size = sizeNode(label, shapeId);
      const id = addNode(doc, {
        label,
        shape: shapeId,
        x: worldX - size.width / 2,
        y: worldY - size.height / 2,
      });
      applySelection([id]);
      if (options.edit) setEditingId(id);
      return id;
    },
    [applySelection, doc],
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
    setEditingId(null);
    setEditingEdgeId(null);
    setHoveredId(null);
    setDragPreview(null);
    setGhost(null);
    connectSessionRef.current = null;
    updateConnecting(null);
  }, [doc, updateConnecting]);

  useEffect(() => {
    if (editingId && !scene.nodes.some((node) => node.id === editingId)) {
      setEditingId(null);
    }
  }, [editingId, scene.nodes]);

  useEffect(() => {
    if (editingEdgeId && !scene.model.edges.some((edge) => edge.id === editingEdgeId)) {
      setEditingEdgeId(null);
    }
  }, [editingEdgeId, scene.model.edges]);

  useEffect(() => {
    if (connecting && !scene.nodes.some((node) => node.id === connecting.sourceId)) {
      connectSessionRef.current = null;
      updateConnecting(null);
    }
  }, [connecting, scene.nodes, updateConnecting]);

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

  const deleteSelection = useCallback(() => {
    const currentDoc = docRef.current;
    const ids = selectedIdsRef.current;
    const edgeIds = selectedEdgeIdsRef.current;
    if (!currentDoc || (ids.length === 0 && edgeIds.length === 0)) return;
    removeSelection(currentDoc, ids, edgeIds);
    setEditingId((current) => (current && ids.includes(current) ? null : current));
    setEditingEdgeId((current) => (current && edgeIds.includes(current) ? null : current));
    applySelection([], []);
  }, [applySelection]);

  const copySelection = useCallback(() => {
    const currentDoc = docRef.current;
    const ids = selectedIdsRef.current;
    if (!currentDoc || ids.length === 0) return;
    const clipboard = copyNodes(currentDoc, ids);
    if (clipboard) {
      clipboardRef.current = clipboard;
      pasteCountRef.current = 0;
    }
  }, []);

  const pasteClipboard = useCallback(() => {
    const currentDoc = docRef.current;
    const clipboard = clipboardRef.current;
    if (!currentDoc || !clipboard) return;
    pasteCountRef.current += 1;
    const offset = 24 * pasteCountRef.current;
    const created = pasteNodes(currentDoc, clipboard, { x: offset, y: offset });
    if (created.length > 0) applySelection(created);
  }, [applySelection]);

  const duplicateSelection = useCallback(() => {
    const currentDoc = docRef.current;
    const ids = selectedIdsRef.current;
    if (!currentDoc || ids.length === 0) return;
    const created = duplicateNodes(currentDoc, ids, 24);
    if (created.length > 0) applySelection(created);
  }, [applySelection]);

  const createNodeAndEdit = useCallback(() => {
    const currentDoc = docRef.current;
    if (!currentDoc) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    const center = screenToWorld(viewportRef.current, {
      x: (rect?.width ?? 0) / 2,
      y: (rect?.height ?? 0) / 2,
    });
    const offset = (sceneRef.current.nodes.length % 5) * 16;
    const size = sizeNode(DEFAULT_NODE_LABEL, 'rect');
    const id = addNode(currentDoc, {
      label: DEFAULT_NODE_LABEL,
      shape: 'rect',
      x: center.x + offset - size.width / 2,
      y: center.y + offset - size.height / 2,
    });
    applySelection([id]);
    setEditingId(id);
  }, [applySelection, canvasRef]);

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
        event.target.closest('[role="dialog"], [inert], #file-tree') !== null
      ) {
        return;
      }

      const action = resolveEditorShortcut(event);
      if (!action) return;

      switch (action) {
        case 'cancel':
          if (connectSessionRef.current) {
            connectSessionRef.current = null;
            updateConnecting(null);
            return;
          }
          if (placementRef.current) onPlacementComplete();
          setEditingId(null);
          setEditingEdgeId(null);
          setGhost(null);
          if (selectedIdsRef.current.length > 0 || selectedEdgeIdsRef.current.length > 0) {
            applySelection([], []);
          }
          return;
        case 'delete-selection':
          if (selectedIdsRef.current.length === 0 && selectedEdgeIdsRef.current.length === 0) {
            return;
          }
          event.preventDefault();
          deleteSelection();
          return;
        case 'undo':
          event.preventDefault();
          onUndo();
          return;
        case 'redo':
          event.preventDefault();
          onRedo();
          return;
        case 'duplicate-selection':
          if (selectedIdsRef.current.length === 0) return;
          event.preventDefault();
          duplicateSelection();
          return;
        case 'select-all':
          event.preventDefault();
          applySelection(
            sceneRef.current.nodes.map((node) => node.id),
            sceneRef.current.model.edges.map((edge) => edge.id),
          );
          return;
        case 'copy-selection':
          if (selectedIdsRef.current.length === 0) return;
          event.preventDefault();
          copySelection();
          return;
        case 'paste-selection':
          if (!clipboardRef.current) return;
          event.preventDefault();
          pasteClipboard();
          return;
        case 'zoom-in':
          event.preventDefault();
          zoomBy(1.2);
          return;
        case 'zoom-out':
          event.preventDefault();
          zoomBy(1 / 1.2);
          return;
        case 'fit':
          event.preventDefault();
          handleFit();
          return;
        case 'new-node':
          event.preventDefault();
          createNodeAndEdit();
          return;
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    applySelection,
    copySelection,
    createNodeAndEdit,
    deleteSelection,
    duplicateSelection,
    handleFit,
    hasBoard,
    onPlacementComplete,
    onRedo,
    onUndo,
    pasteClipboard,
    updateConnecting,
    zoomBy,
  ]);

  const updateGhost = (clientX: number, clientY: number, shapeId: ShapeId) => {
    const point = eventToWorld(clientX, clientY);
    setGhost({ shapeId, x: point.x, y: point.y });
  };

  function handleCanvasPointerDown(event: ReactPointerEvent<HTMLElement>) {
    if (!hasBoard) return;
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest('.canvas-controls, .node-inline-editor, .edge-inline-editor, .scene-edge')
    ) {
      return;
    }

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

  function handleCanvasDoubleClick(event: ReactMouseEvent<HTMLElement>) {
    if (!hasBoard || !doc || placement || spaceHeld) return;
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest(
        '.scene-node, .scene-group, .scene-edge, .canvas-controls, .node-inline-editor, .edge-inline-editor',
      ) !== null
    ) {
      return;
    }
    event.preventDefault();
    const point = eventToWorld(event.clientX, event.clientY);
    const size = sizeNode(DEFAULT_NODE_LABEL, 'rect');
    const id = addNode(doc, {
      label: DEFAULT_NODE_LABEL,
      shape: 'rect',
      x: point.x - size.width / 2,
      y: point.y - size.height / 2,
    });
    applySelection([id]);
    setEditingId(id);
  }

  const handleNodePointerDown = useCallback(
    (event: ReactPointerEvent<SVGGElement>, id: string) => {
      if (event.button === 1 || spaceHeldRef.current) return;
      if (event.button !== 0) return;
      event.stopPropagation();
      event.preventDefault();
      canvasRef.current?.focus();

      const current = selectedIdsRef.current;
      const currentEdges = selectedEdgeIdsRef.current;
      const modifier = event.shiftKey || event.metaKey || event.ctrlKey;
      const collapseOnClick = !modifier && current.length > 1 && current.includes(id);

      if (modifier) {
        const next = current.includes(id)
          ? current.filter((item) => item !== id)
          : [...current, id];
        applySelection(next, currentEdges);
        if (!next.includes(id)) return;
      } else if (!current.includes(id)) {
        applySelection([id], []);
      } else if (currentEdges.length > 0) {
        applySelection(current, []);
      }

      const activeIds = selectedIdsRef.current;
      const origins = sceneRef.current.nodes
        .filter((node) => activeIds.includes(node.id))
        .map((node) => ({ id: node.id, x: node.x, y: node.y }));
      if (origins.length === 0) return;

      canvasRef.current?.setPointerCapture(event.pointerId);
      dragSessionRef.current = {
        pointerId: event.pointerId,
        id,
        startX: event.clientX,
        startY: event.clientY,
        origins,
        dx: 0,
        dy: 0,
        moved: false,
        rafId: null,
        collapseOnClick,
      };
    },
    [applySelection, canvasRef],
  );

  const handleNodeDoubleClick = useCallback(
    (id: string) => {
      if (!docRef.current) return;
      applySelection([id], []);
      setEditingEdgeId(null);
      setEditingId(id);
    },
    [applySelection],
  );

  const handlePortPointerDown = useCallback(
    (event: ReactPointerEvent<SVGCircleElement>, nodeId: string, side: PortSide) => {
      if (event.button !== 0 || spaceHeldRef.current) return;
      event.stopPropagation();
      event.preventDefault();
      canvasRef.current?.focus();
      canvasRef.current?.setPointerCapture(event.pointerId);
      const rect = canvasRef.current?.getBoundingClientRect();
      const pointer = screenToWorld(viewportRef.current, {
        x: event.clientX - (rect?.left ?? 0),
        y: event.clientY - (rect?.top ?? 0),
      });
      connectSessionRef.current = {
        pointerId: event.pointerId,
        sourceId: nodeId,
        sourceSide: side,
      };
      updateConnecting({
        sourceId: nodeId,
        sourceSide: side,
        pointer,
        targetId: null,
      });
    },
    [canvasRef, updateConnecting],
  );

  const handleEdgePointerDown = useCallback(
    (event: ReactPointerEvent<SVGGElement>, edge: BoardEdge) => {
      if (event.button === 1 || spaceHeldRef.current) return;
      if (event.button !== 0) return;
      event.stopPropagation();
      event.preventDefault();
      canvasRef.current?.focus();
      const currentNodes = selectedIdsRef.current;
      const currentEdges = selectedEdgeIdsRef.current;
      const modifier = event.shiftKey || event.metaKey || event.ctrlKey;
      if (modifier) {
        const nextEdges = currentEdges.includes(edge.id)
          ? currentEdges.filter((item) => item !== edge.id)
          : [...currentEdges, edge.id];
        applySelection(currentNodes, nextEdges);
      } else {
        applySelection([], [edge.id]);
      }
    },
    [applySelection, canvasRef],
  );

  const handleEdgeDoubleClick = useCallback(
    (edgeId: string) => {
      if (!docRef.current) return;
      applySelection([], [edgeId]);
      setEditingId(null);
      setEditingEdgeId(edgeId);
    },
    [applySelection],
  );

  const handleNodePointerEnter = useCallback((id: string) => {
    setHoveredId(id);
  }, []);

  const handleNodePointerLeave = useCallback((id: string) => {
    setHoveredId((current) => (current === id ? null : current));
  }, []);

  function handlePointerMove(event: ReactPointerEvent<HTMLElement>) {
    const connect = connectSessionRef.current;
    if (connect && connect.pointerId === event.pointerId) {
      const pointer = eventToWorld(event.clientX, event.clientY);
      const target = findNodeAtPoint(sceneRef.current.nodes, pointer, connect.sourceId);
      updateConnecting({
        sourceId: connect.sourceId,
        sourceSide: connect.sourceSide,
        pointer,
        targetId: target?.id ?? null,
      });
      return;
    }

    const drag = dragSessionRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      const zoom = viewportRef.current.zoom;
      const rawDx = (event.clientX - drag.startX) / zoom;
      const rawDy = (event.clientY - drag.startY) / zoom;
      if (!drag.moved && Math.hypot(rawDx * zoom, rawDy * zoom) < 3) return;
      drag.moved = true;
      drag.dx = Math.round(rawDx);
      drag.dy = Math.round(rawDy);
      if (drag.rafId === null) {
        drag.rafId = window.requestAnimationFrame(() => {
          const current = dragSessionRef.current;
          if (!current) return;
          setDragPreview({
            ids: current.origins.map((origin) => origin.id),
            dx: current.dx,
            dy: current.dy,
          });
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

  function handlePointerUp(event: ReactPointerEvent<HTMLElement>, cancelled = false) {
    const connect = connectSessionRef.current;
    if (connect && connect.pointerId === event.pointerId) {
      connectSessionRef.current = null;
      const current = connectingRef.current;
      updateConnecting(null);
      if (!cancelled && current?.targetId && docRef.current) {
        const edgeId = addEdge(docRef.current, {
          from: current.sourceId,
          to: current.targetId,
        });
        if (edgeId) applySelection([], [edgeId]);
      }
      return;
    }

    const drag = dragSessionRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      if (drag.rafId !== null) window.cancelAnimationFrame(drag.rafId);
      dragSessionRef.current = null;
      setDragPreview(null);
      if (!cancelled && drag.moved && docRef.current) {
        moveNodes(
          docRef.current,
          drag.origins.map((origin) => ({
            id: origin.id,
            x: origin.x + drag.dx,
            y: origin.y + drag.dy,
          })),
        );
      } else if (!cancelled && drag.collapseOnClick) {
        applySelection([drag.id], []);
      }
      return;
    }

    const pan = panSessionRef.current;
    if (pan && pan.pointerId === event.pointerId) {
      panSessionRef.current = null;
      setPanning(false);
      if (!cancelled && !pan.moved && pan.button === 0 && !pan.space) {
        applySelection([], []);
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

  const editingNode = editingId ? scene.nodes.find((node) => node.id === editingId) : undefined;
  const selectedNodeSet = new Set(selectedIds);
  const selectedEdgeSet = new Set(selectedEdgeIds);
  const dragIds = dragPreview ? new Set(dragPreview.ids) : null;
  const nodesForRender = scene.nodes.map((node) =>
    dragPreview && dragIds?.has(node.id)
      ? { ...node, x: node.x + dragPreview.dx, y: node.y + dragPreview.dy }
      : node,
  );
  const renderNodeById = new Map(nodesForRender.map((node) => [node.id, node]));
  const edgeEntries = scene.model.edges.flatMap((edge) => {
    const source = renderNodeById.get(edge.from);
    const target = renderNodeById.get(edge.to);
    if (!source || !target) return [];
    return [{ edge, geometry: edgeGeometry(source, target) }];
  });
  const selectedEdgeEntries = edgeEntries.filter(({ edge }) => selectedEdgeSet.has(edge.id));
  const editingEdgeEntry = editingEdgeId
    ? edgeEntries.find(({ edge }) => edge.id === editingEdgeId)
    : undefined;
  const selectedNodes = nodesForRender.filter((node) => selectedNodeSet.has(node.id));
  const selectionLabel = selectionStatusLabel(selectedNodes.length, selectedEdgeEntries.length);
  const connectingSource = connecting ? renderNodeById.get(connecting.sourceId) : undefined;
  const connectingTarget =
    connecting?.targetId !== null && connecting?.targetId !== undefined
      ? renderNodeById.get(connecting.targetId)
      : undefined;
  const connectingGeometry =
    connecting && connectingSource
      ? connectingTarget
        ? edgeGeometry(connectingSource, connectingTarget)
        : connectionPreviewGeometry(connectingSource, connecting.sourceSide, connecting.pointer)
      : null;
  const placementLabel = placement
    ? `Placing ${PALETTE_BY_ID.get(placement.shapeId)?.label ?? placement.shapeId} — click canvas to place, Esc to cancel`
    : null;
  const modeLabel = panning
    ? 'Panning'
    : spaceHeld
      ? 'Space held — drag to pan'
      : connecting
        ? 'Connecting — drop on a node, Esc to cancel'
        : editingId || editingEdgeId
          ? 'Editing label — Enter to commit, Esc to cancel'
          : null;

  useEffect(() => {
    onStatusChange({ zoom: viewport.zoom, selectionLabel, placementLabel, modeLabel });
  }, [modeLabel, onStatusChange, placementLabel, selectionLabel, viewport.zoom]);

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
      role="application"
      aria-label="Diagram canvas"
      tabIndex={hasBoard ? 0 : -1}
      data-grid={hasBoard && showGrid ? 'on' : 'off'}
      data-pan={panning ? 'active' : spaceHeld ? 'ready' : 'idle'}
      data-placement={placement ? 'active' : 'idle'}
      data-connecting={connecting ? 'active' : 'idle'}
      data-drop={dropActive ? 'active' : 'idle'}
      style={gridStyle}
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(event) => handlePointerUp(event)}
      onPointerCancel={(event) => handlePointerUp(event, true)}
      onPointerLeave={() => setGhost(null)}
      onDoubleClick={handleCanvasDoubleClick}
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
            {edgeEntries.map(({ edge, geometry }) => (
              <EdgeView
                key={edge.id}
                edge={edge}
                geometry={geometry}
                selected={selectedEdgeSet.has(edge.id)}
                onPointerDown={handleEdgePointerDown}
                onDoubleClick={handleEdgeDoubleClick}
              />
            ))}
            {nodesForRender.map((node) => (
              <NodeView
                key={node.id}
                node={node}
                selected={selectedNodeSet.has(node.id)}
                hovered={node.id === hoveredId}
                dragging={Boolean(dragIds?.has(node.id))}
                connectSource={connecting?.sourceId === node.id}
                connectTarget={Boolean(connecting && connecting.sourceId !== node.id)}
                connectHover={Boolean(connecting && connecting.targetId === node.id)}
                onPointerDown={handleNodePointerDown}
                onPortPointerDown={handlePortPointerDown}
                onDoubleClick={handleNodeDoubleClick}
                onPointerEnter={handleNodePointerEnter}
                onPointerLeave={handleNodePointerLeave}
              />
            ))}
            {selectedEdgeEntries.map(({ edge, geometry }) => (
              <EdgeEndpointHandles key={edge.id} edgeId={edge.id} geometry={geometry} />
            ))}
            {connectingGeometry && <ConnectionPreview geometry={connectingGeometry} />}
            <MultiSelectionBox nodes={selectedNodes} />
            {editingNode && (
              <InlineLabelEditor
                key={editingNode.id}
                node={editingNode}
                onCommit={(label) => {
                  if (docRef.current) updateNodeLabel(docRef.current, editingNode.id, label);
                  setEditingId(null);
                  canvasRef.current?.focus();
                }}
                onCancel={() => {
                  setEditingId(null);
                  canvasRef.current?.focus();
                }}
              />
            )}
            {editingEdgeEntry && (
              <InlineEdgeLabelEditor
                key={editingEdgeEntry.edge.id}
                geometry={editingEdgeEntry.geometry}
                label={editingEdgeEntry.edge.label}
                onCommit={(label) => {
                  if (docRef.current) {
                    updateEdgeLabel(docRef.current, editingEdgeEntry.edge.id, label);
                  }
                  setEditingEdgeId(null);
                  canvasRef.current?.focus();
                }}
                onCancel={() => {
                  setEditingEdgeId(null);
                  canvasRef.current?.focus();
                }}
              />
            )}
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
