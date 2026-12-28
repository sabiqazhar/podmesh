import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { Palette } from './editor/Palette';

describe('web editor shell', () => {
  it('renders the empty board shell with vault sidebar, session tab, and board settings', () => {
    const html = renderToStaticMarkup(<App />);

    expect(html).toContain('Podmesh');
    expect(html).toContain('Personal vault');
    expect(html).toContain('value="Untitled board"');
    expect(html).toContain('Saved locally');
    expect(html).toContain('Export');
    expect(html).toContain('Files');
    expect(html).toContain('Shapes');
    expect(html).toContain('Filter files');
    expect(html).toContain('role="tree"');
    expect(html).toContain('aria-label="Untitled board, Vault root"');
    expect(html).toContain('This board is empty');
    expect(html).toContain('Diagram direction');
    expect(html).toContain('Top to bottom');
    expect(html).toContain('Show dot grid');
    expect(html).toContain('File location');
    expect(html).toContain('Vault root');
    expect(html).toContain('Show in Files');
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

describe('shape palette', () => {
  it('lists flowchart and container shapes', () => {
    const html = renderToStaticMarkup(<Palette search="" onSearchChange={() => {}} />);

    expect(html).toContain('Process');
    expect(html).toContain('Decision');
    expect(html).toContain('Database');
    expect(html).toContain('Group');
  });

  it('shows an empty message when no shape matches', () => {
    const html = renderToStaticMarkup(<Palette search="zzz" onSearchChange={() => {}} />);

    expect(html).toContain('No shapes match &quot;zzz&quot;');
  });
});
