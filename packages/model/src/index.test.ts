import { describe, expect, it } from 'vitest';
import {
  CANONICAL_MODEL_VERSION,
  autoLayout,
  buildAgentPrompt,
  parseMermaid,
  serializeMermaid,
  sizeNode,
  validateBoardModel,
} from './index';

describe('@podmesh/model', () => {
  it('exposes the canonical BoardModel version from the spec', () => {
    expect(CANONICAL_MODEL_VERSION).toBe(1);
  });

  it('exports the codec, layout, sizing, prompt and validation surface', () => {
    expect(typeof parseMermaid).toBe('function');
    expect(typeof serializeMermaid).toBe('function');
    expect(typeof autoLayout).toBe('function');
    expect(typeof sizeNode).toBe('function');
    expect(typeof buildAgentPrompt).toBe('function');
    expect(typeof validateBoardModel).toBe('function');
  });
});
