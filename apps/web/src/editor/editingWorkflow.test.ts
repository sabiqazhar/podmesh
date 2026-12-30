import { describe, expect, it } from 'vitest';
import {
  addNode,
  copyNodes,
  createBoardDoc,
  duplicateNodes,
  materializeModel,
  materializeScene,
  moveNodes,
  pasteNodes,
  setNodeStyle,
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
});
