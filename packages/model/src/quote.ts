import type { Shape } from './types';

/** Characters that force a label into a quoted Mermaid string. */
const SPECIAL_CHARS = new Set([
  '[',
  ']',
  '{',
  '}',
  '(',
  ')',
  '|',
  '<',
  '>',
  '=',
  ';',
  ':',
  '"',
  '#',
  '\\',
]);

export function needsQuoting(label: string): boolean {
  if (label.length === 0) return false;
  if (label !== label.trim()) return true;
  if (label.includes('\n')) return true;
  for (const ch of label) {
    if (SPECIAL_CHARS.has(ch)) return true;
  }
  return false;
}

/**
 * Encodes a label for use inside a Mermaid quoted string. Backslash, quote and
 * hash become Mermaid decimal/text entities so they cannot terminate or break
 * the string; newlines become <br/>. Escaping is single-pass: `#` is encoded
 * first so the entities introduced for backslash and quote are not re-encoded.
 */
export function escapeQuotedLabel(label: string): string {
  return label
    .replaceAll('#', '#35;')
    .replaceAll('\\', '#92;')
    .replaceAll('"', '#quot;')
    .replaceAll('\r\n', '<br/>')
    .replaceAll('\n', '<br/>')
    .replaceAll('\r', '<br/>');
}

/** Single-pass entity decode; no recursive re-decoding. */
const ENTITY_RE = /#quot;|#92;|#35;|#38;|&amp;|&lt;|&gt;/g;
const ENTITIES: Record<string, string> = {
  '#quot;': '"',
  '#92;': '\\',
  '#35;': '#',
  '#38;': '&',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
};

export function decodeEntities(text: string): string {
  return text.replace(ENTITY_RE, (m) => ENTITIES[m] ?? m);
}

/** Converts Mermaid <br/> variants back into model newlines. */
export function decodeLineBreaks(text: string): string {
  return text.replace(/<br\s*\/?>/gi, '\n');
}

export function encodeLineBreaks(text: string): string {
  return text.replaceAll('\r\n', '<br/>').replaceAll('\n', '<br/>').replaceAll('\r', '<br/>');
}

/**
 * Produces the token to write for a node/edge label: bare text, a quoted
 * string, or empty string when the label should be omitted (bare id).
 */
export function formatLabel(label: string): string {
  if (label.length === 0) return '';
  if (needsQuoting(label)) return `"${escapeQuotedLabel(label)}"`;
  return label;
}

/**
 * Reads a quoted Mermaid string starting at `i` (which must point at `"`).
 * Handles \" and \\ escapes plus entity decoding. Returns the decoded label
 * and the index just after the closing quote, or null when unterminated.
 */
export function readQuotedString(text: string, i: number): { label: string; end: number } | null {
  if (text[i] !== '"') return null;
  let out = '';
  let j = i + 1;
  while (j < text.length) {
    const ch = text[j];
    if (ch === '\\' && j + 1 < text.length) {
      const next = text[j + 1];
      out += next === '"' ? '"' : next === '\\' ? '\\' : next;
      j += 2;
      continue;
    }
    if (ch === '"') {
      return { label: decodeEntities(out), end: j + 1 };
    }
    out += ch;
    j += 1;
  }
  return null;
}

export const VALID_ID_RE = /^[A-Za-z_][A-Za-z0-9_-]*$/;

/** Mermaid keywords and edge markers that cannot be used as bare node ids. */
export const RESERVED_IDS = new Set([
  'end',
  'graph',
  'flowchart',
  'subgraph',
  'classDef',
  'class',
  'style',
  'linkStyle',
  'click',
  'direction',
  'default',
  'o',
  'x',
]);

export function isValidMermaidId(id: string): boolean {
  return VALID_ID_RE.test(id) && !RESERVED_IDS.has(id);
}

export const NODE_ID_PREFIX = 'N';
export const GROUP_ID_PREFIX = 'g';

export const SHAPE_SYNTAX: Record<Shape, { open: string; close: string }> = {
  rect: { open: '[', close: ']' },
  round: { open: '(', close: ')' },
  stadium: { open: '([', close: '])' },
  subroutine: { open: '[[', close: ']]' },
  cylinder: { open: '[(', close: ')]' },
  circle: { open: '((', close: '))' },
  diamond: { open: '{', close: '}' },
  hexagon: { open: '{{', close: '}}' },
  asymmetric: { open: '>', close: ']' },
  parallelogram: { open: '[/', close: '/]' },
  trapezoid: { open: '[/', close: '\\]' },
};
