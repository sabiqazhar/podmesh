import { describe, expect, it } from 'vitest';
import {
  addNode,
  createBoardDoc,
  materializeModel,
  moveNode,
  removeNode,
  setNodeStyle,
  updateNodeLabel,
  updateNodeShape,
} from './document';
import { createBoardUndoManager } from './history';

describe('board undo history', () => {
  it('tracks local edits and ignores remote transactions', () => {
    const doc = createBoardDoc();
    const manager = createBoardUndoManager(doc);

    expect(manager.canUndo()).toBe(false);
    const id = addNode(doc, { label: 'Process', shape: 'rect', x: 10, y: 20 });
    expect(manager.canUndo()).toBe(true);

    doc.transact(() => {
      doc.getMap<unknown>('meta').set('direction', 'LR');
    }, 'remote-peer');
    expect(manager.undoStack).toHaveLength(1);

    manager.undo();
    expect(materializeModel(doc).nodes).toEqual([]);
    expect(manager.canRedo()).toBe(true);

    manager.redo();
    expect(materializeModel(doc).nodes[0]?.id).toBe(id);
    manager.destroy();
  });

  it('covers at least 50 steps of add, move, label, shape, style, and delete changes', () => {
    const doc = createBoardDoc();
    const manager = createBoardUndoManager(doc);
    const id = addNode(doc, { label: 'Node', shape: 'rect', x: 0, y: 0 });

    for (let step = 1; step <= 60; step += 1) {
      moveNode(doc, id, step * 10, step * 5);
    }
    updateNodeLabel(doc, id, 'Final label');
    updateNodeShape(doc, id, 'diamond');
    setNodeStyle(doc, id, 'fill', '#eef2ff');
    const beforeDelete = materializeModel(doc);
    removeNode(doc, id);
    expect(materializeModel(doc).nodes).toEqual([]);

    manager.undo();
    expect(materializeModel(doc)).toEqual(beforeDelete);

    for (let step = 0; step < 63; step += 1) {
      manager.undo();
    }
    expect(materializeModel(doc).nodes).toHaveLength(1);
    expect(materializeModel(doc).nodes[0]).toMatchObject({
      label: 'Node',
      shape: 'rect',
      styles: {},
    });
    expect(manager.canUndo()).toBe(true);

    manager.undo();
    expect(materializeModel(doc).nodes).toEqual([]);
    expect(manager.canUndo()).toBe(false);

    for (let step = 0; step < 65; step += 1) {
      manager.redo();
    }
    expect(materializeModel(doc).nodes).toEqual([]);
    manager.destroy();
  });
});
