import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { addNode, createBoardDoc, materializeScene } from './document';
import { Outline } from './Outline';

describe('outline view', () => {
  it('lists nodes as tree items with selection state', () => {
    const doc = createBoardDoc();
    addNode(doc, { label: 'Start', shape: 'rect', x: 0, y: 0 });
    addNode(doc, { label: 'Review', shape: 'diamond', x: 100, y: 100 });
    const scene = materializeScene(doc);

    const html = renderToStaticMarkup(
      <Outline
        hasBoard
        scene={scene}
        doc={doc}
        selectedIds={['N2']}
        onSelectionChange={() => {}}
      />,
    );

    expect(html).toContain('role="tree"');
    expect(html).toContain('aria-label="Diagram outline"');
    expect(html).toContain('role="treeitem"');
    expect(html).toContain('Node N1: Start');
    expect(html).toContain('Node N2: Review');
    expect(html).toMatch(
      /role="treeitem"[^>]*aria-selected="true"[^>]*aria-label="Node N2: Review"/,
    );
  });

  it('shows an empty state when the board has no nodes', () => {
    const doc = createBoardDoc();
    const html = renderToStaticMarkup(
      <Outline
        hasBoard
        scene={materializeScene(doc)}
        doc={doc}
        selectedIds={[]}
        onSelectionChange={() => {}}
      />,
    );

    expect(html).toContain('No nodes on this board');
  });
});
