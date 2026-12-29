export type Direction = 'TD' | 'BT' | 'LR' | 'RL';

export type Shape =
  | 'rect'
  | 'round'
  | 'stadium'
  | 'subroutine'
  | 'cylinder'
  | 'circle'
  | 'diamond'
  | 'hexagon'
  | 'asymmetric'
  | 'parallelogram'
  | 'trapezoid';

export type Arrow = 'arrow_point' | 'arrow_open' | 'double_arrow_point';

export type Stroke = 'normal' | 'dotted' | 'thick';

export interface BoardNode {
  id: string;
  label: string;
  shape: Shape;
  classes: string[];
  styles: Record<string, string>;
}

export interface BoardEdge {
  id: string;
  from: string;
  to: string;
  arrow: Arrow;
  stroke: Stroke;
  label: string;
  styles?: Record<string, string>;
}

export interface BoardGroup {
  id: string;
  title: string;
  /** Member node ids; may also reference other group ids for nesting. */
  nodes: string[];
}

export interface ClassDef {
  name: string;
  styles: Record<string, string>;
}

export interface BoardModel {
  version: 1;
  direction: Direction;
  nodes: BoardNode[];
  edges: BoardEdge[];
  groups: BoardGroup[];
  classDefs: ClassDef[];
  /** Raw unsupported statements preserved on import, re-emitted at the end on export. */
  extras?: string[];
}

export interface CodecWarning {
  code: string;
  message: string;
  /** 1-based line in the source text (parser warnings only). */
  line?: number;
  nodeId?: string;
  edgeId?: string;
  /** The raw source line the warning refers to. */
  raw?: string;
}

export interface ParseResult {
  model: BoardModel;
  warnings: CodecWarning[];
}

export interface SerializeResult {
  text: string;
  warnings: CodecWarning[];
}

export interface NodeSize {
  width: number;
  height: number;
}
