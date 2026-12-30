import { serializeMermaid } from '@podmesh/model';
import { describe, expect, it } from 'vitest';
import {
  addEdge,
  addGroup,
  addNode,
  copyNodes,
  createBoardDoc,
  duplicateNodes,
  getBoardDirection,
  materializeModel,
  materializeScene,
  moveNode,
  moveNodes,
  pasteNodes,
  removeEdges,
  removeNode,
  removeNodes,
  removeSelection,
  setBoardDirection,
  setEdgeStyle,
  setNodeStyle,
  swapEdgeDirection,
  updateEdgeArrow,
  updateEdgeLabel,
  updateEdgeStroke,
  updateNodeClasses,
  updateNodeLabel,
  updateNodeShape,
} from './document';

describe('board document', () => {
  it('creates an empty canonical model from a fresh Yjs document', () => {
    const doc = createBoardDoc();

    expect(materializeModel(doc)).toEqual({
      version: 1,
      direction: 'TD',
      nodes: [],
      edges: [],
      groups: [],
      classDefs: [],
    });
    expect(materializeScene(doc)).toEqual({
      model: materializeModel(doc),
      nodes: [],
      groups: [],
    });
  });

  it('syncs the diagram direction through the document meta map', () => {
    const doc = createBoardDoc({ direction: 'LR' });
    expect(getBoardDirection(doc)).toBe('LR');

    setBoardDirection(doc, 'BT');
    expect(materializeModel(doc).direction).toBe('BT');
  });

  it('adds nodes with deterministic ids and derives scene sizes from sizeNode', () => {
    const doc = createBoardDoc();

    const first = addNode(doc, { label: 'Process', shape: 'rect', x: 100, y: 120 });
    const second = addNode(doc, { label: 'Decision', shape: 'diamond', x: 300, y: 80 });

    expect(first).toBe('N1');
    expect(second).toBe('N2');
    expect(materializeModel(doc).nodes).toEqual([
      { id: 'N1', label: 'Process', shape: 'rect', classes: [], styles: {} },
      { id: 'N2', label: 'Decision', shape: 'diamond', classes: [], styles: {} },
    ]);

    const scene = materializeScene(doc);
    expect(scene.nodes[0]).toMatchObject({
      id: 'N1',
      x: 100,
      y: 120,
      width: 80,
      height: 40,
    });
    expect(scene.nodes[1]?.width).toBeGreaterThan(80);
  });

  it('moves node positions without changing the canonical model', () => {
    const doc = createBoardDoc();
    const id = addNode(doc, { label: 'Process', shape: 'rect', x: 100, y: 120 });
    const modelBefore = materializeModel(doc);

    moveNode(doc, id, 240, 360);

    expect(materializeScene(doc).nodes[0]).toMatchObject({ x: 240, y: 360 });
    expect(materializeModel(doc)).toEqual(modelBefore);
  });

  it('removes a node and its order entry', () => {
    const doc = createBoardDoc();
    const first = addNode(doc, { label: 'First', shape: 'rect', x: 0, y: 0 });
    addNode(doc, { label: 'Second', shape: 'rect', x: 100, y: 0 });

    removeNode(doc, first);

    expect(materializeModel(doc).nodes.map((node) => node.label)).toEqual(['Second']);
    expect(materializeScene(doc).nodes.map((node) => node.id)).toEqual(['N2']);
  });

  it('adds groups with bounds in the scene while keeping bounds out of the model', () => {
    const doc = createBoardDoc();
    const id = addGroup(doc, { title: 'Service', x: 40, y: 60, w: 320, h: 210 });

    expect(id).toBe('g1');
    expect(materializeModel(doc).groups).toEqual([{ id: 'g1', title: 'Service', nodes: [] }]);
    expect(materializeScene(doc).groups).toEqual([
      { id: 'g1', title: 'Service', nodes: [], x: 40, y: 60, w: 320, h: 210 },
    ]);
  });
});

describe('board editing operations', () => {
  it('updates node label, shape, classes, and styles in local transactions', () => {
    const doc = createBoardDoc();
    const id = addNode(doc, { label: 'Process', shape: 'rect', x: 100, y: 120 });

    updateNodeLabel(doc, id, 'Review order');
    updateNodeShape(doc, id, 'diamond');
    updateNodeClasses(doc, id, [' primary ', '', 'danger']);
    setNodeStyle(doc, id, 'fill', ' #eef2ff ');
    setNodeStyle(doc, id, 'stroke', '#4f46e5');
    setNodeStyle(doc, id, 'stroke', '');

    expect(materializeModel(doc).nodes[0]).toEqual({
      id,
      label: 'Review order',
      shape: 'diamond',
      classes: ['primary', 'danger'],
      styles: { fill: '#eef2ff' },
    });
  });

  it('adds, edits, swaps, styles, and removes edges in local transactions', () => {
    const doc = createBoardDoc();
    const source = addNode(doc, { label: 'Source', shape: 'rect', x: 0, y: 0 });
    const target = addNode(doc, { label: 'Target', shape: 'rect', x: 240, y: 100 });

    const edgeId = addEdge(doc, { from: source, to: target });
    expect(edgeId).toBe('e1');
    expect(addEdge(doc, { from: source, to: 'missing' })).toBeNull();
    expect(materializeModel(doc).edges).toEqual([
      {
        id: 'e1',
        from: source,
        to: target,
        arrow: 'arrow_point',
        stroke: 'normal',
        label: '',
      },
    ]);

    updateEdgeLabel(doc, edgeId!, ' Retry ');
    updateEdgeArrow(doc, edgeId!, 'double_arrow_point');
    updateEdgeStroke(doc, edgeId!, 'dotted');
    setEdgeStyle(doc, edgeId!, 'stroke', ' #4f46e5 ');

    expect(materializeModel(doc).edges[0]).toMatchObject({
      label: ' Retry ',
      arrow: 'double_arrow_point',
      stroke: 'dotted',
      styles: { stroke: '#4f46e5' },
    });
    expect(serializeMermaid(materializeModel(doc)).text).toContain(
      'N1 <-.->|" Retry "| N2\nlinkStyle 0 stroke:#4f46e5',
    );

    swapEdgeDirection(doc, edgeId!);
    expect(materializeModel(doc).edges[0]).toMatchObject({ from: target, to: source });

    setEdgeStyle(doc, edgeId!, 'stroke', '');
    expect(materializeModel(doc).edges[0]?.styles).toBeUndefined();

    removeEdges(doc, [edgeId!]);
    expect(materializeModel(doc).edges).toEqual([]);
  });

  it('removes selected nodes and edges in one transaction', () => {
    const doc = createBoardDoc();
    const source = addNode(doc, { label: 'Source', shape: 'rect', x: 0, y: 0 });
    const target = addNode(doc, { label: 'Target', shape: 'rect', x: 240, y: 100 });
    const firstEdge = addEdge(doc, { from: source, to: target })!;
    const secondEdge = addEdge(doc, { from: target, to: source })!;

    removeSelection(doc, [source], [secondEdge]);

    expect(materializeModel(doc).nodes.map((node) => node.id)).toEqual([target]);
    expect(materializeModel(doc).edges).toEqual([]);
    expect(firstEdge).toBe('e1');
    expect(secondEdge).toBe('e2');
  });

  it('moves multiple nodes in one transaction', () => {
    const doc = createBoardDoc();
    const first = addNode(doc, { label: 'First', shape: 'rect', x: 0, y: 0 });
    const second = addNode(doc, { label: 'Second', shape: 'rect', x: 100, y: 100 });

    moveNodes(doc, [
      { id: first, x: 20, y: 40 },
      { id: second, x: 120, y: 140 },
    ]);

    const nodes = materializeScene(doc).nodes;
    expect(nodes[0]).toMatchObject({ id: first, x: 20, y: 40 });
    expect(nodes[1]).toMatchObject({ id: second, x: 120, y: 140 });
  });

  it('removes multiple nodes and their order entries', () => {
    const doc = createBoardDoc();
    const first = addNode(doc, { label: 'First', shape: 'rect', x: 0, y: 0 });
    const second = addNode(doc, { label: 'Second', shape: 'rect', x: 100, y: 0 });
    addNode(doc, { label: 'Third', shape: 'rect', x: 200, y: 0 });

    removeNodes(doc, [first, second]);

    expect(materializeModel(doc).nodes.map((node) => node.label)).toEqual(['Third']);
  });

  it('copies, pastes, and duplicates a selection with offsets and styles', () => {
    const doc = createBoardDoc();
    const first = addNode(doc, { label: 'First', shape: 'rect', x: 100, y: 200 });
    const second = addNode(doc, { label: 'Second', shape: 'round', x: 260, y: 320 });
    updateNodeClasses(doc, first, ['primary']);
    setNodeStyle(doc, second, 'fill', '#ecfdf5');

    const clipboard = copyNodes(doc, [first, second]);
    expect(clipboard).not.toBeNull();
    expect(clipboard?.nodes).toHaveLength(2);

    const pasted = pasteNodes(doc, clipboard!, { x: 40, y: 60 });
    expect(pasted).toEqual(['N3', 'N4']);
    const afterPaste = materializeScene(doc).nodes;
    expect(afterPaste[2]).toMatchObject({
      id: 'N3',
      label: 'First',
      x: 140,
      y: 260,
      classes: ['primary'],
    });
    expect(afterPaste[3]).toMatchObject({
      id: 'N4',
      label: 'Second',
      shape: 'round',
      x: 300,
      y: 380,
      styles: { fill: '#ecfdf5' },
    });

    const duplicated = duplicateNodes(doc, [pasted[0]!]);
    expect(duplicated).toEqual(['N5']);
    expect(materializeScene(doc).nodes[4]).toMatchObject({ id: 'N5', label: 'First' });
  });
});
