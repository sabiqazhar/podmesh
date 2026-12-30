import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Canvas, type PlacementState } from './Canvas';
import {
  addEdge,
  addGroup,
  addNode,
  createBoardDoc,
  materializeScene,
  setEdgeStyle,
  setNodeStyle as updateNodeStyle,
  updateEdgeArrow,
  updateEdgeLabel,
  updateEdgeStroke,
} from './document';
import { Palette } from './Palette';

function renderCanvas(
  doc: ReturnType<typeof createBoardDoc>,
  placement: PlacementState | null = null,
  selectedIds: string[] = [],
  selectedEdgeIds: string[] = [],
) {
  return renderToStaticMarkup(
    <Canvas
      hasBoard
      scene={materializeScene(doc)}
      doc={doc}
      direction="TD"
      showGrid
      canvasRef={createRef<HTMLElement>()}
      placement={placement}
      selectedIds={selectedIds}
      selectedEdgeIds={selectedEdgeIds}
      onSelectionChange={() => {}}
      onEdgeSelectionChange={() => {}}
      onPlacementComplete={() => {}}
      onStatusChange={() => {}}
      onUndo={() => {}}
      onRedo={() => {}}
    />,
  );
}

describe('diagram canvas', () => {
  it('renders scene nodes and groups from the Yjs document with zoom controls', () => {
    const doc = createBoardDoc();
    addNode(doc, { label: 'Process', shape: 'rect', x: 100, y: 120 });
    addGroup(doc, { title: 'Service', x: 40, y: 60, w: 320, h: 210 });

    const html = renderCanvas(doc);

    expect(html).toContain('data-node-id="N1"');
    expect(html).toContain('Process');
    expect(html).toContain('node-port');
    expect(html).toContain('data-port-side="top"');
    expect(html).toContain('data-port-side="right"');
    expect(html).toContain('data-port-side="bottom"');
    expect(html).toContain('data-port-side="left"');
    expect(html).toContain('data-group-id="g1"');
    expect(html).toContain('Service');
    expect(html).toContain('aria-label="Zoom in"');
    expect(html).toContain('aria-label="Zoom out"');
    expect(html).toContain('aria-label="Fit diagram"');
    expect(html).toContain('100%');
    expect(html).not.toContain('This board is empty');
  });

  it('shows the empty-state hint on an empty board', () => {
    const html = renderCanvas(createBoardDoc());

    expect(html).toContain('This board is empty');
    expect(html).toContain('Drag a shape from the Shapes tab');
  });

  it('renders a shared bounding box and count for multi-selection', () => {
    const doc = createBoardDoc();
    const first = addNode(doc, { label: 'First', shape: 'rect', x: 100, y: 120 });
    const second = addNode(doc, { label: 'Second', shape: 'rect', x: 300, y: 200 });

    const html = renderCanvas(doc, null, [first, second]);

    expect(html).toContain('multi-selection-box');
    expect(html).toContain('2 selected');
    expect(html).toContain('scene-node is-selected');
  });

  it('renders node style overrides on the shape and label', () => {
    const doc = createBoardDoc();
    const id = addNode(doc, { label: 'Styled', shape: 'rect', x: 100, y: 120 });
    updateNodeStyle(doc, id, 'fill', '#eef2ff');
    updateNodeStyle(doc, id, 'stroke', '#4f46e5');
    updateNodeStyle(doc, id, 'color', '#312e81');

    const html = renderCanvas(doc, null, [id]);

    expect(html).toContain('fill:#eef2ff');
    expect(html).toContain('stroke:#4f46e5');
    expect(html).toContain('fill:#312e81');
  });

  it('renders edges with routing, labels, arrowheads, stroke classes, and selected endpoints', () => {
    const doc = createBoardDoc();
    const source = addNode(doc, { label: 'Source', shape: 'rect', x: 0, y: 0 });
    const target = addNode(doc, { label: 'Target', shape: 'rect', x: 240, y: 100 });
    const edgeId = addEdge(doc, { from: source, to: target })!;
    updateEdgeLabel(doc, edgeId, 'Retry');
    updateEdgeArrow(doc, edgeId, 'double_arrow_point');
    updateEdgeStroke(doc, edgeId, 'dotted');
    setEdgeStyle(doc, edgeId, 'stroke', '#4f46e5');

    const html = renderCanvas(doc, null, [], [edgeId]);

    expect(html).toContain('data-edge-id="e1"');
    expect(html).toContain('scene-edge is-selected stroke-dotted');
    expect(html).toContain('data-arrow="double_arrow_point"');
    expect(html).toContain('data-stroke="dotted"');
    expect(html).toContain('edge-label-halo');
    expect(html).toContain('edge-label');
    expect(html).toContain('Retry');
    expect(html).toContain('--edge-color:#4f46e5');
    expect(html).toContain('edge-endpoint-handle');
    expect(html.match(/edge-arrowhead/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it('renders open-line edges without arrowheads', () => {
    const doc = createBoardDoc();
    const source = addNode(doc, { label: 'Source', shape: 'rect', x: 0, y: 0 });
    const target = addNode(doc, { label: 'Target', shape: 'rect', x: 0, y: 200 });
    const edgeId = addEdge(doc, { from: source, to: target })!;
    updateEdgeArrow(doc, edgeId, 'arrow_open');

    const html = renderCanvas(doc);

    expect(html).toContain('data-edge-id="e1"');
    expect(html).not.toContain('edge-arrowhead');
  });

  it('marks the active placement mode on the canvas and palette', () => {
    const doc = createBoardDoc();
    const canvasHtml = renderCanvas(doc, { shapeId: 'rect', token: 0 });
    const paletteHtml = renderToStaticMarkup(
      <Palette search="" onSearchChange={() => {}} activeShapeId="rect" hasBoard />,
    );

    expect(canvasHtml).toContain('data-placement="active"');
    expect(paletteHtml).toContain('aria-pressed="true"');
    expect(paletteHtml).toContain('shape-row is-active');
  });
});
