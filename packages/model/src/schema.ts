import { z } from 'zod';
import type { BoardModel } from './types';

export const DirectionSchema = z.enum(['TD', 'BT', 'LR', 'RL']);

export const ShapeSchema = z.enum([
  'rect',
  'round',
  'stadium',
  'subroutine',
  'cylinder',
  'circle',
  'diamond',
  'hexagon',
  'asymmetric',
  'parallelogram',
  'trapezoid',
]);

export const ArrowSchema = z.enum(['arrow_point', 'arrow_open', 'double_arrow_point']);

export const StrokeSchema = z.enum(['normal', 'dotted', 'thick']);

export const StyleMapSchema = z.record(z.string(), z.string());

export const BoardNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  shape: ShapeSchema,
  classes: z.array(z.string()),
  styles: StyleMapSchema,
});

export const BoardEdgeSchema = z.object({
  id: z.string().min(1),
  from: z.string().min(1),
  to: z.string().min(1),
  arrow: ArrowSchema,
  stroke: StrokeSchema,
  label: z.string(),
  styles: StyleMapSchema.optional(),
});

export const BoardGroupSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  nodes: z.array(z.string()),
});

export const ClassDefSchema = z.object({
  name: z.string().min(1),
  styles: StyleMapSchema,
});

export const BoardModelSchema = z.object({
  version: z.literal(1),
  direction: DirectionSchema,
  nodes: z.array(BoardNodeSchema),
  edges: z.array(BoardEdgeSchema),
  groups: z.array(BoardGroupSchema),
  classDefs: z.array(ClassDefSchema),
  extras: z.array(z.string()).optional(),
});

/** Validates an unknown value as a canonical BoardModel; throws ZodError on failure. */
export function validateBoardModel(value: unknown): BoardModel {
  return BoardModelSchema.parse(value);
}
