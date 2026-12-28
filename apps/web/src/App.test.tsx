import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('web editor shell', () => {
  it('renders the empty board shell with board settings and source preview', () => {
    const html = renderToStaticMarkup(<App />);

    expect(html).toContain('Podmesh');
    expect(html).toContain('value="Untitled board"');
    expect(html).toContain('Saved locally');
    expect(html).toContain('Export');
    expect(html).toContain('Shapes');
    expect(html).toContain('Process');
    expect(html).toContain('Decision');
    expect(html).toContain('Database');
    expect(html).toContain('Group');
    expect(html).toContain('This board is empty');
    expect(html).toContain('Diagram direction');
    expect(html).toContain('Top to bottom');
    expect(html).toContain('Show dot grid');
    expect(html).toContain('Mermaid source');
    expect(html).toContain('flowchart TD');
    expect(html).toContain('No selection');
    expect(html).toContain('Zoom 100%');
  });

  it('disables undo and redo until history exists', () => {
    const html = renderToStaticMarkup(<App />);

    expect(html).toMatch(/<button[^>]*aria-label="Undo"[^>]*disabled/);
    expect(html).toMatch(/<button[^>]*aria-label="Redo"[^>]*disabled/);
  });
});
