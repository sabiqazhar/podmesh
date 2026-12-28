import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BOARD_SETTINGS,
  loadBoardSettings,
  mermaidSource,
  saveBoardSettings,
} from './board';

describe('board settings', () => {
  it('builds the Mermaid source for an empty board from its direction', () => {
    expect(mermaidSource({ direction: 'TD' })).toBe('flowchart TD');
    expect(mermaidSource({ direction: 'LR' })).toBe('flowchart LR');
  });

  it('falls back to defaults without a browser storage', () => {
    expect(loadBoardSettings()).toEqual(DEFAULT_BOARD_SETTINGS);
    expect(saveBoardSettings(DEFAULT_BOARD_SETTINGS)).toBe(false);
  });
});
