import { describe, expect, it } from 'vitest';
import {
  addEdge,
  addNode,
  copyNodes,
  createBoardDoc,
  duplicateNodes,
  materializeModel,
  materializeScene,
  moveNodes,
  pasteNodes,
  removeSelection,
  setEdgeStyle,
  setNodeStyle,
  swapEdgeDirection,
  updateEdgeArrow,
  updateEdgeLabel,
  updateEdgeStroke,
  updateNodeLabel,
  updateNodeShape,
} from './document';
import { createBoardUndoManager } from './history';

describe('editing workflow', () => {
  it('edits label, shape, and style, then undoes and redoes the chain', () => {
    const doc = createBoardDoc();
    const history = createBoardUndoManager(doc);
    const id = addNode(doc, { label: 'Process', shape: 'rect', x: 100, y: 100 });

    updateNodeLabel(doc, id, 'Approve');
    updateNodeShape(doc, id, 'diamond');
    setNodeStyle(doc, id, 'fill', '#eef2ff');

    expect(materializeModel(doc).nodes[0]).toMatchObject({
      label: 'Approve',
      shape: 'diamond',
      styles: { fill: '#eef2ff' },
    });

    history.undo();
    expect(materializeModel(doc).nodes[0]).toMatchObject({ styles: {}, shape: 'diamond' });
    history.undo();
    expect(materializeModel(doc).nodes[0]).toMatchObject({ shape: 'rect', label: 'Approve' });
    history.redo();
    history.redo();
    expect(materializeModel(doc).nodes[0]).toMatchObject({
      shape: 'diamond',
      styles: { fill: '#eef2ff' },
    });
    history.destroy();
  });

  it('duplicates, copies, pastes, and moves a multi-selection together', () => {
    const doc = createBoardDoc();
    const history = createBoardUndoManager(doc);
    const first = addNode(doc, { label: 'First', shape: 'rect', x: 0, y: 0 });
    const second = addNode(doc, { label: 'Second', shape: 'round', x: 200, y: 100 });

    const duplicated = duplicateNodes(doc, [first, second]);
    expect(duplicated).toHaveLength(2);
    const clipboard = copyNodes(doc, [first, second]);
    const pasted = pasteNodes(doc, clipboard!, { x: 40, y: 40 });
    expect(pasted).toHaveLength(2);

    moveNodes(doc, [
      { id: duplicated[0]!, x: 50, y: 60 },
      { id: duplicated[1]!, x: 250, y: 160 },
    ]);
    const scene = materializeScene(doc);
    expect(scene.nodes.find((node) => node.id === duplicated[0])).toMatchObject({ x: 50, y: 60 });
    expect(scene.nodes.find((node) => node.id === duplicated[1])).toMatchObject({
      x: 250,
      y: 160,
    });

    history.undo();
    expect(materializeScene(doc).nodes.find((node) => node.id === duplicated[0])).toMatchObject({
      x: 24,
      y: 24,
    });
    history.destroy();
  });

  it('undoes and redoes connector edits and deletes a mixed selection as one step', () => {
    const doc = createBoardDoc();
    const history = createBoardUndoManager(doc);
    const source = addNode(doc, { label: 'Source', shape: 'rect', x: 0, y: 0 });
    const target = addNode(doc, { label: 'Target', shape: 'round', x: 240, y: 100 });
    const edge = addEdge(doc, { from: source, to: target })!;

    updateEdgeLabel(doc, edge, 'Retry');
    updateEdgeArrow(doc, edge, 'double_arrow_point');
    updateEdgeStroke(doc, edge, 'thick');
    swapEdgeDirection(doc, edge);
    setEdgeStyle(doc, edge, 'stroke', '#4f46e5');

    expect(materializeModel(doc).edges[0]).toMatchObject({
      from: target,
      to: source,
      label: 'Retry',
      arrow: 'double_arrow_point',
      stroke: 'thick',
      styles: { stroke: '#4f46e5' },
    });

    history.undo();
    expect(materializeModel(doc).edges[0]?.styles).toBeUndefined();
    history.undo();
    expect(materializeModel(doc).edges[0]).toMatchObject({ from: source, to: target });
    history.undo();
    expect(materializeModel(doc).edges[0]?.stroke).toBe('normal');
    history.undo();
    expect(materializeModel(doc).edges[0]?.arrow).toBe('arrow_point');
    history.undo();
    expect(materializeModel(doc).edges[0]?.label).toBe('');

    for (let step = 0; step < 5; step += 1) history.redo();
    removeSelection(doc, [source], [edge]);
    expect(materializeModel(doc).nodes.map((node) => node.id)).toEqual([target]);
    expect(materializeModel(doc).edges).toEqual([]);

    history.undo();
    expect(materializeModel(doc).nodes).toHaveLength(2);
    expect(materializeModel(doc).edges[0]).toMatchObject({
      id: edge,
      label: 'Retry',
      styles: { stroke: '#4f46e5' },
    });
    history.redo();
    expect(materializeModel(doc).nodes).toHaveLength(1);
    expect(materializeModel(doc).edges).toEqual([]);
    history.destroy();
  });
});
