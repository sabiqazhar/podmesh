export type EditorShortcut =
  | 'undo'
  | 'redo'
  | 'delete-selection'
  | 'duplicate-selection'
  | 'select-all'
  | 'copy-selection'
  | 'paste-selection'
  | 'cancel'
  | 'zoom-in'
  | 'zoom-out'
  | 'fit'
  | 'new-node';

export interface ShortcutInput {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

export function resolveEditorShortcut(input: ShortcutInput): EditorShortcut | null {
  const mod = input.ctrlKey || input.metaKey;
  const key = input.key;
  const lower = key.toLowerCase();

  if (key === 'Escape') return 'cancel';
  if (key === 'Delete' || key === 'Backspace') return 'delete-selection';
  if (mod && lower === 'z') return input.shiftKey ? 'redo' : 'undo';
  if (mod && lower === 'y') return 'redo';
  if (mod && lower === 'd') return 'duplicate-selection';
  if (mod && lower === 'a') return 'select-all';
  if (mod && lower === 'c') return 'copy-selection';
  if (mod && lower === 'v') return 'paste-selection';
  if (mod && (key === '+' || key === '=')) return 'zoom-in';
  if (mod && (key === '-' || key === '_')) return 'zoom-out';
  if (key === '0' && (mod || (!input.altKey && !input.shiftKey))) return 'fit';
  if (!mod && !input.altKey && lower === 'n') return 'new-node';
  return null;
}
