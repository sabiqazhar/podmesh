import { describe, expect, it } from 'vitest';
import {
  addGroup,
  addNode,
  createBoardDoc,
  getBoardDirection,
  materializeModel,
  materializeScene,
  moveNode,
  removeNode,
  setBoardDirection,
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
