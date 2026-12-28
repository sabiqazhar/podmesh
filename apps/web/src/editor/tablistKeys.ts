const TABLIST_KEYS = ['ArrowLeft', 'ArrowRight', 'Home', 'End'] as const;

type TablistKey = (typeof TABLIST_KEYS)[number];

/**
 * Returns the next index for a roving-tabindex tablist, or null when the key
 * is not a tablist navigation key.
 */
export function nextTablistIndex(key: string, index: number, count: number): number | null {
  if (!TABLIST_KEYS.includes(key as TablistKey) || count === 0) {
    return null;
  }
  if (key === 'Home') {
    return 0;
  }
  if (key === 'End') {
    return count - 1;
  }
  if (key === 'ArrowRight') {
    return (index + 1) % count;
  }
  return (index - 1 + count) % count;
}
