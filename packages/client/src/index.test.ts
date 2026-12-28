import { describe, expect, it } from 'vitest';
import { DEFAULT_SYNC_PATH } from './index';

describe('@podmesh/client', () => {
  it('points at the sync WebSocket path from the API contract', () => {
    expect(DEFAULT_SYNC_PATH).toBe('/sync');
  });
});
