export type Direction = 'TD' | 'LR' | 'BT' | 'RL';

export interface BoardSettings {
  title: string;
  direction: Direction;
  showGrid: boolean;
}

export const BOARD_STORAGE_KEY = 'podmesh:board';
export const DEFAULT_TITLE = 'Untitled board';

export const DEFAULT_BOARD_SETTINGS: BoardSettings = {
  title: DEFAULT_TITLE,
  direction: 'TD',
  showGrid: true,
};

export const DIRECTION_OPTIONS: ReadonlyArray<{ value: Direction; label: string }> = [
  { value: 'TD', label: 'Top to bottom' },
  { value: 'LR', label: 'Left to right' },
  { value: 'BT', label: 'Bottom to top' },
  { value: 'RL', label: 'Right to left' },
];

function isDirection(value: unknown): value is Direction {
  return value === 'TD' || value === 'LR' || value === 'BT' || value === 'RL';
}

export function loadBoardSettings(): BoardSettings {
  if (typeof window === 'undefined') {
    return DEFAULT_BOARD_SETTINGS;
  }

  try {
    const raw = window.localStorage.getItem(BOARD_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_BOARD_SETTINGS;
    }

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return DEFAULT_BOARD_SETTINGS;
    }

    const candidate = parsed as Partial<Record<keyof BoardSettings, unknown>>;
    return {
      title:
        typeof candidate.title === 'string' && candidate.title.trim() !== ''
          ? candidate.title
          : DEFAULT_BOARD_SETTINGS.title,
      direction: isDirection(candidate.direction)
        ? candidate.direction
        : DEFAULT_BOARD_SETTINGS.direction,
      showGrid:
        typeof candidate.showGrid === 'boolean'
          ? candidate.showGrid
          : DEFAULT_BOARD_SETTINGS.showGrid,
    };
  } catch {
    return DEFAULT_BOARD_SETTINGS;
  }
}

export function saveBoardSettings(settings: BoardSettings): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    window.localStorage.setItem(BOARD_STORAGE_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export function mermaidSource(settings: Pick<BoardSettings, 'direction'>): string {
  return `flowchart ${settings.direction}`;
}

export function downloadMermaid(source: string): void {
  const blob = new Blob([`${source}\n`], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'diagram.mmd';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
