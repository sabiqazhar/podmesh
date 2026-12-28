import { describe, expect, it } from 'vitest';
import { CANONICAL_MODEL_VERSION } from './index';

describe('@podmesh/model', () => {
  it('exposes the canonical BoardModel version from the spec', () => {
    expect(CANONICAL_MODEL_VERSION).toBe(1);
  });
});
