export * from './types';
export {
  ArrowSchema,
  BoardEdgeSchema,
  BoardGroupSchema,
  BoardModelSchema,
  BoardNodeSchema,
  ClassDefSchema,
  DirectionSchema,
  ShapeSchema,
  StrokeSchema,
  StyleMapSchema,
  validateBoardModel,
} from './schema';
export {
  decodeEntities,
  decodeLineBreaks,
  encodeLineBreaks,
  escapeQuotedLabel,
  formatLabel,
  isValidMermaidId,
  needsQuoting,
  readQuotedString,
} from './quote';
export { MermaidParseError, parseMermaid, edgeToRawLine, parseStyleList } from './parse';
export { serializeMermaid } from './serialize';
export { sizeNode } from './size';
export { autoLayout, LAYOUT_MARGIN, LAYOUT_RANK_GAP, LAYOUT_SIBLING_GAP } from './layout';
export type { LayoutBounds, LayoutPoint, LayoutResult } from './layout';
export { buildAgentPrompt } from './prompt';
export type { AgentPromptOptions } from './prompt';

export const CANONICAL_MODEL_VERSION = 1 as const;
