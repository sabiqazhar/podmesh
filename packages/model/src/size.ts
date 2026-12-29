import type { NodeSize, Shape } from './types';

const CHAR_WIDTH = 7.2;
const LINE_HEIGHT = 18;
const MAX_TEXT_WIDTH = 216;
const WRAP_COLUMNS = Math.max(1, Math.floor(MAX_TEXT_WIDTH / CHAR_WIDTH));

function wrapLine(line: string): string[] {
  if (line.length === 0) return [''];
  const words = line.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (word.length > WRAP_COLUMNS) {
      if (current.length > 0) {
        lines.push(current);
        current = '';
      }
      for (let i = 0; i < word.length; i += WRAP_COLUMNS) {
        lines.push(word.slice(i, i + WRAP_COLUMNS));
      }
      continue;
    }
    if (current.length === 0) {
      current = word;
    } else if (current.length + 1 + word.length <= WRAP_COLUMNS) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current.length > 0 || lines.length === 0) lines.push(current);
  return lines;
}

function textExtent(label: string): { width: number; height: number } {
  const effective = label.length === 0 ? ' ' : label;
  const lines = effective.split('\n').flatMap(wrapLine);
  const longest = lines.reduce((max, l) => Math.max(max, l.length), 0);
  return { width: longest * CHAR_WIDTH, height: lines.length * LINE_HEIGHT };
}

interface ShapeMetrics {
  padX: number;
  padY: number;
  minWidth: number;
  minHeight: number;
  /** Multiplier applied to text width for diagonal shapes. */
  widthFactor?: number;
  /** Text width is also treated as height contribution (circle). */
  square?: boolean;
}

const SHAPE_METRICS: Record<Shape, ShapeMetrics> = {
  rect: { padX: 24, padY: 18, minWidth: 80, minHeight: 40 },
  round: { padX: 36, padY: 18, minWidth: 70, minHeight: 40 },
  stadium: { padX: 44, padY: 18, minWidth: 80, minHeight: 40 },
  subroutine: { padX: 28, padY: 20, minWidth: 84, minHeight: 44 },
  cylinder: { padX: 28, padY: 34, minWidth: 80, minHeight: 54 },
  circle: { padX: 24, padY: 24, minWidth: 60, minHeight: 60, square: true },
  diamond: { padX: 36, padY: 44, minWidth: 100, minHeight: 60, widthFactor: 1.5 },
  hexagon: { padX: 48, padY: 18, minWidth: 96, minHeight: 44 },
  asymmetric: { padX: 34, padY: 18, minWidth: 84, minHeight: 40 },
  parallelogram: { padX: 44, padY: 18, minWidth: 96, minHeight: 40 },
  trapezoid: { padX: 44, padY: 18, minWidth: 96, minHeight: 40 },
};

/**
 * Pure node sizing used by the canvas before layout runs. Deterministic and
 * DOM-free: text extent is estimated from character counts, never measured.
 */
export function sizeNode(label: string, shape: Shape): NodeSize {
  const metrics = SHAPE_METRICS[shape];
  const text = textExtent(label);
  const textWidth = text.width * (metrics.widthFactor ?? 1);

  let width = Math.ceil(textWidth) + metrics.padX;
  let height = Math.ceil(text.height) + metrics.padY;

  if (metrics.square) {
    width = Math.max(width, height);
    height = width;
  }

  return {
    width: Math.max(metrics.minWidth, width),
    height: Math.max(metrics.minHeight, height),
  };
}
