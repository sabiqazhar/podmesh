import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BRAND_NAME } from '../src/index';

const tokensCss = readFileSync(new URL('../tokens.css', import.meta.url), 'utf8');

function declaredTokens(): Map<string, string> {
  const tokens = new Map<string, string>();
  for (const match of tokensCss.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    const name = match[1];
    const value = match[2];
    if (name && value) {
      tokens.set(name, value.trim());
    }
  }
  return tokens;
}

describe('@podmesh/ui design tokens', () => {
  it('exposes the product brand name', () => {
    expect(BRAND_NAME).toBe('Podmesh');
  });

  it('defines the semantic color, radius, spacing, and typography tokens from design.md', () => {
    const tokens = declaredTokens();

    for (const token of [
      'surface-base',
      'surface-page',
      'surface-subtle',
      'surface-muted',
      'surface-canvas',
      'ink-primary',
      'ink-secondary',
      'ink-disabled',
      'ink-inverse',
      'outline-default',
      'outline-strong',
      'accent',
      'accent-subtle',
      'accent-strong',
      'accent-strong-hover',
      'success',
      'warning',
      'warning-strong',
      'danger',
      'danger-strong',
      'danger-strong-hover',
      'info',
      'radius-none',
      'radius-sm',
      'radius-md',
      'radius-lg',
      'radius-xl',
      'radius-full',
      'space-1',
      'space-2',
      'space-3',
      'space-4',
      'space-6',
      'space-8',
      'font-sans',
      'font-mono',
      'text-sm',
      'text-base',
      'text-lg',
    ]) {
      expect(tokens.has(token), `missing token --${token}`).toBe(true);
    }

    expect(tokens.get('surface-base')).toBe('#ffffff');
    expect(tokens.get('accent')).toBe('#2490ef');
    expect(tokens.get('radius-md')).toBe('6px');
    expect(tokens.get('space-4')).toBe('16px');
  });
});
