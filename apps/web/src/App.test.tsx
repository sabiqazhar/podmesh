import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('web placeholder shell', () => {
  it('renders the editor shell placeholders', () => {
    const html = renderToStaticMarkup(<App />);

    expect(html).toContain('Podmesh');
    expect(html).toContain('Walking skeleton');
    expect(html).toContain('Palette');
    expect(html).toContain('Canvas ready');
    expect(html).toContain('Inspector');
    expect(html).toContain('Ready');
  });
});
