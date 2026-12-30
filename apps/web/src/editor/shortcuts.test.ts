import { describe, expect, it } from 'vitest';
import { resolveEditorShortcut } from './shortcuts';

function withMods(
  key: string,
  mods: Partial<{ ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean }> = {},
) {
  return {
    key,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    ...mods,
  };
}

describe('editor shortcuts', () => {
  it('maps undo, redo, copy, paste, duplicate, select all, and delete', () => {
    expect(resolveEditorShortcut(withMods('z', { ctrlKey: true }))).toBe('undo');
    expect(resolveEditorShortcut(withMods('Z', { metaKey: true }))).toBe('undo');
    expect(resolveEditorShortcut(withMods('z', { ctrlKey: true, shiftKey: true }))).toBe('redo');
    expect(resolveEditorShortcut(withMods('c', { ctrlKey: true }))).toBe('copy-selection');
    expect(resolveEditorShortcut(withMods('v', { metaKey: true }))).toBe('paste-selection');
    expect(resolveEditorShortcut(withMods('d', { ctrlKey: true }))).toBe('duplicate-selection');
    expect(resolveEditorShortcut(withMods('a', { metaKey: true }))).toBe('select-all');
    expect(resolveEditorShortcut(withMods('Delete'))).toBe('delete-selection');
    expect(resolveEditorShortcut(withMods('Backspace'))).toBe('delete-selection');
  });

  it('maps escape, new node, zoom, and fit shortcuts', () => {
    expect(resolveEditorShortcut(withMods('Escape'))).toBe('cancel');
    expect(resolveEditorShortcut(withMods('n'))).toBe('new-node');
    expect(resolveEditorShortcut(withMods('N', { shiftKey: true }))).toBe('new-node');
    expect(resolveEditorShortcut(withMods('+', { ctrlKey: true }))).toBe('zoom-in');
    expect(resolveEditorShortcut(withMods('-', { metaKey: true }))).toBe('zoom-out');
    expect(resolveEditorShortcut(withMods('0'))).toBe('fit');
    expect(resolveEditorShortcut(withMods('0', { ctrlKey: true }))).toBe('fit');
  });

  it('ignores unrelated keys and modified letters', () => {
    expect(resolveEditorShortcut(withMods('x'))).toBeNull();
    expect(resolveEditorShortcut(withMods('n', { ctrlKey: true }))).toBeNull();
    expect(resolveEditorShortcut(withMods('0', { shiftKey: true }))).toBeNull();
    expect(resolveEditorShortcut(withMods('+'))).toBeNull();
  });
});
