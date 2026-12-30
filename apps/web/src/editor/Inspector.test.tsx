import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  addEdge,
  addNode,
  createBoardDoc,
  materializeModel,
  materializeScene,
  updateEdgeLabel,
} from './document';
import { Inspector } from './Inspector';
import type { BoardFileNode } from './vault';

const activeFile: BoardFileNode = {
  id: 'board-1',
  kind: 'file',
  name: 'Architecture',
  parentId: null,
  trashedAt: null,
  trashRootId: null,
  direction: 'TD',
  showGrid: true,
};

const dismiss = {
  label: 'Collapse inspector',
  icon: null,
  onClick: () => {},
};

describe('inspector panel', () => {
  it('shows the Board panel when nothing is selected', () => {
    const doc = createBoardDoc();
    const html = renderToStaticMarkup(
      <Inspector
        activeFile={activeFile}
        folderPath="Vault root"
        selectedNodes={[]}
        selectedEdges={[]}
        doc={doc}
        onDirectionChange={() => {}}
        onShowGridChange={() => {}}
        onShowInFiles={() => {}}
        onDeleteSelection={() => {}}
        dismiss={dismiss}
      />,
    );

    expect(html).toContain('>Board<');
    expect(html).toContain('Diagram direction');
    expect(html).toContain('Show dot grid');
    expect(html).toContain('Select a node to edit its label');
    expect(html).not.toContain('Delete node');
  });

  it('shows Node properties with shape, classes, advanced styles, and separated delete', () => {
    const doc = createBoardDoc();
    const id = addNode(doc, { label: 'Process', shape: 'rect', x: 0, y: 0 });
    const node = materializeScene(doc).nodes[0]!;
    const html = renderToStaticMarkup(
      <Inspector
        activeFile={activeFile}
        folderPath="Vault root"
        selectedNodes={[node]}
        selectedEdges={[]}
        doc={doc}
        onDirectionChange={() => {}}
        onShowGridChange={() => {}}
        onShowInFiles={() => {}}
        onDeleteSelection={() => {}}
        dismiss={dismiss}
      />,
    );

    expect(html).toContain('>Node<');
    expect(html).toContain('value="Process"');
    expect(html).toContain('>Shape<');
    expect(html).toContain('<select');
    expect(html).toContain('Classes');
    expect(html).toContain('Advanced styles');
    expect(html).toContain('Fill');
    expect(html).toContain('Border');
    expect(html).toContain('Text');
    expect(html).toContain('inspector-danger');
    expect(html).toContain('Delete node');
    expect(html).not.toContain('Diagram direction');
    expect(id).toBe('N1');
  });

  it('shows Edge properties with label, arrow, stroke, swap, advanced color, and delete', () => {
    const doc = createBoardDoc();
    const source = addNode(doc, { label: 'Source', shape: 'rect', x: 0, y: 0 });
    const target = addNode(doc, { label: 'Target', shape: 'rect', x: 240, y: 100 });
    const edgeId = addEdge(doc, { from: source, to: target })!;
    updateEdgeLabel(doc, edgeId, 'Retry');
    const edge = materializeModel(doc).edges[0]!;
    const html = renderToStaticMarkup(
      <Inspector
        activeFile={activeFile}
        folderPath="Vault root"
        selectedNodes={[]}
        selectedEdges={[edge]}
        doc={doc}
        onDirectionChange={() => {}}
        onShowGridChange={() => {}}
        onShowInFiles={() => {}}
        onDeleteSelection={() => {}}
        dismiss={dismiss}
      />,
    );

    expect(html).toContain('>Edge<');
    expect(html).toContain('value="Retry"');
    expect(html).toContain('Arrow ends');
    expect(html).toContain('>Arrow<');
    expect(html).toContain('>Open line<');
    expect(html).toContain('>Double arrow<');
    expect(html).toContain('Stroke style');
    expect(html).toContain('>Solid<');
    expect(html).toContain('>Dotted<');
    expect(html).toContain('>Thick<');
    expect(html).toContain('Advanced styles');
    expect(html).toContain('Line color');
    expect(html).toContain('Swap direction');
    expect(html).toContain('inspector-danger');
    expect(html).toContain('Delete edge');
    expect(html).not.toContain('Delete node');
    expect(html).not.toContain('Diagram direction');
  });
});
