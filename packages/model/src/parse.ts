import { decodeEntities, decodeLineBreaks, readQuotedString } from './quote';
import type {
  Arrow,
  BoardEdge,
  BoardGroup,
  BoardModel,
  BoardNode,
  ClassDef,
  CodecWarning,
  ParseResult,
  Shape,
  Stroke,
} from './types';

export class MermaidParseError extends Error {
  readonly line: number;

  constructor(message: string, line: number) {
    super(`${message} (line ${line})`);
    this.name = 'MermaidParseError';
    this.line = line;
  }
}

interface Statement {
  text: string;
  line: number;
  directive?: boolean;
}

const NODE_ID_RE = /^[A-Za-z_][A-Za-z0-9_]*(?:-[A-Za-z0-9_]+)*/;
const SUBGRAPH_ID_RE = /^[A-Za-z_][A-Za-z0-9_-]*$/;

const NON_FLOWCHART_KEYWORDS = [
  'sequenceDiagram',
  'erDiagram',
  'classDiagram',
  'stateDiagram',
  'gantt',
  'pie',
  'mindmap',
  'timeline',
  'journey',
  'quadrantChart',
  'requirementDiagram',
  'gitGraph',
  'C4Context',
  'sankey-beta',
  'xychart-beta',
  'block-beta',
  'architecture-beta',
];

interface ShapeCandidate {
  open: string;
  close: string;
  shape: Shape;
}

const SHAPE_CANDIDATES: ShapeCandidate[] = [
  { open: '((', close: '))', shape: 'circle' },
  { open: '([', close: '])', shape: 'stadium' },
  { open: '[[', close: ']]', shape: 'subroutine' },
  { open: '[(', close: ')]', shape: 'cylinder' },
  { open: '{{', close: '}}', shape: 'hexagon' },
  { open: '[', close: ']', shape: 'rect' },
  { open: '(', close: ')', shape: 'round' },
  { open: '{', close: '}', shape: 'diamond' },
  { open: '>', close: ']', shape: 'asymmetric' },
];

interface NodeToken {
  id: string;
  label: string;
  shape: Shape;
  end: number;
  /** True when the shape syntax was not in the supported set and fell back to rect. */
  shapeFallback: boolean;
}

interface EdgeSpec {
  arrow: Arrow;
  stroke: Stroke;
  end: number;
  label: string;
}

interface ParseState {
  direction: BoardModel['direction'];
  nodes: Map<string, BoardNode>;
  edges: BoardEdge[];
  groups: Map<string, BoardGroup>;
  classDefs: Map<string, ClassDef>;
  extras: string[];
  warnings: CodecWarning[];
  groupStack: string[];
  edgeCounter: number;
  anonymousGroupCounter: number;
}

function stripComment(line: string): string {
  let inQuote = false;
  for (let i = 0; i < line.length - 1; i++) {
    const ch = line[i];
    if (ch === '\\') {
      i++;
      continue;
    }
    if (ch === '"') inQuote = !inQuote;
    if (!inQuote && ch === '%' && line[i + 1] === '%') {
      return line.slice(0, i);
    }
  }
  return line;
}

function splitStatements(line: string): string[] {
  const parts: string[] = [];
  let current = '';
  let inQuote = false;
  let depth = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '\\' && inQuote) {
      current += ch + (line[i + 1] ?? '');
      i++;
      continue;
    }
    if (ch === '"') inQuote = !inQuote;
    if (!inQuote) {
      if (ch === '[' || ch === '(' || ch === '{') depth++;
      if (ch === ']' || ch === ')' || ch === '}') depth = Math.max(0, depth - 1);
      if (ch === ';' && depth === 0) {
        parts.push(current);
        current = '';
        continue;
      }
    }
    current += ch;
  }
  parts.push(current);
  return parts;
}

function skipWs(text: string, i: number): number {
  let j = i;
  while (j < text.length && (text[j] === ' ' || text[j] === '\t')) j++;
  return j;
}

function readRawQuoted(text: string, i: number): { raw: string; end: number } | null {
  if (text[i] !== '"') return null;
  let raw = '';
  let j = i + 1;
  while (j < text.length) {
    const ch = text[j];
    if (ch === '\\' && j + 1 < text.length) {
      raw += ch + text[j + 1];
      j += 2;
      continue;
    }
    if (ch === '"') return { raw, end: j + 1 };
    raw += ch;
    j += 1;
  }
  return null;
}

function decodeLabel(raw: string): string {
  return decodeLineBreaks(decodeEntities(raw));
}

function unescapeQuoted(raw: string): string {
  return raw.replaceAll('\\"', '"').replaceAll('\\\\', '\\');
}

/** Decodes a label that appeared inside brackets/pipe when it was wrapped in quotes. */
function decodeQuotedContent(content: string): string {
  if (content.startsWith('"')) {
    const q = readQuotedString(content, 0);
    if (q) return decodeLineBreaks(q.label);
    return decodeLabel(unescapeQuoted(content.replace(/^"/, '').replace(/"$/, '')));
  }
  return decodeLabel(content.trim());
}

function findShapeClose(text: string, start: number, close: string): number {
  let j = start;
  while (j < text.length) {
    const ch = text[j];
    if (ch === '"') {
      const q = readRawQuoted(text, j);
      if (!q) return -1;
      j = q.end;
      continue;
    }
    if (text.startsWith(close, j)) return j;
    j++;
  }
  return -1;
}

function buildShapeToken(raw: string, shape: Shape, end: number): NodeToken {
  let label = decodeQuotedContent(raw);
  if (label.includes('`')) label = label.replaceAll('`', '');
  return { id: '', label, shape, end, shapeFallback: false };
}

function parseShape(text: string, i: number): { token: NodeToken | null; end: number } {
  const ch = text[i];
  if (ch === undefined) return { token: null, end: i };

  if (ch === '[' && (text[i + 1] === '/' || text[i + 1] === '\\')) {
    const slashIdx = findShapeClose(text, i + 2, '/]');
    const backIdx = findShapeClose(text, i + 2, '\\]');
    if (slashIdx !== -1 || backIdx !== -1) {
      const isSlashOpen = text[i + 1] === '/';
      const closeIsSlash = backIdx === -1 || (slashIdx !== -1 && slashIdx < backIdx);
      const closeIdx = closeIsSlash ? slashIdx : backIdx;
      const shape: Shape = isSlashOpen === closeIsSlash ? 'parallelogram' : 'trapezoid';
      const raw = text.slice(i + 2, closeIdx);
      return { token: buildShapeToken(raw, shape, closeIdx + 2), end: closeIdx + 2 };
    }
  }

  for (const candidate of SHAPE_CANDIDATES) {
    if (!text.startsWith(candidate.open, i)) continue;
    const closeIdx = findShapeClose(text, i + candidate.open.length, candidate.close);
    if (closeIdx === -1) continue;
    const raw = text.slice(i + candidate.open.length, closeIdx);
    return {
      token: buildShapeToken(raw, candidate.shape, closeIdx + candidate.close.length),
      end: closeIdx + candidate.close.length,
    };
  }

  return { token: null, end: i };
}

function parseNodeToken(text: string, i: number): NodeToken | null {
  const m = NODE_ID_RE.exec(text.slice(i));
  if (!m || m[0].length === 0) return null;
  const id = m[0];
  const j = skipWs(text, i + id.length);
  const ch = text[j];
  if (ch === '[' || ch === '(' || ch === '{' || ch === '>') {
    const { token, end } = parseShape(text, j);
    if (!token) return null;
    const rest = text.slice(token.end).trim();
    if (rest.length > 0 && !/^[-=<]/.test(rest)) {
      return { id, label: token.label, shape: 'rect', end: text.length, shapeFallback: true };
    }
    return { ...token, id, end };
  }
  return { id, label: id, shape: 'rect', end: j, shapeFallback: false };
}

function matchEdge(text: string, i: number): { spec: EdgeSpec | null; unsupported: boolean } {
  const ch = text[i];

  if (ch === '<') {
    const closeIdx = text.indexOf('>', i + 1);
    if (closeIdx !== -1 && closeIdx - i <= 8) {
      const inner = text.slice(i + 1, closeIdx);
      if (inner === '--') {
        return {
          spec: { arrow: 'double_arrow_point', stroke: 'normal', end: closeIdx + 1, label: '' },
          unsupported: false,
        };
      }
      if (inner === '==') {
        return {
          spec: { arrow: 'double_arrow_point', stroke: 'thick', end: closeIdx + 1, label: '' },
          unsupported: false,
        };
      }
      if (inner === '-.-') {
        return {
          spec: { arrow: 'double_arrow_point', stroke: 'dotted', end: closeIdx + 1, label: '' },
          unsupported: false,
        };
      }
    }
    return { spec: null, unsupported: true };
  }

  if (ch === '=') {
    const m = /^={2,}>?/.exec(text.slice(i));
    if (!m) return { spec: null, unsupported: true };
    const token = m[0];
    const arrow: Arrow = token.endsWith('>') ? 'arrow_point' : 'arrow_open';
    return {
      spec: { arrow, stroke: 'thick', end: i + token.length, label: '' },
      unsupported: false,
    };
  }

  if (ch === '-') {
    if (text[i + 1] === '.') {
      const m = /^-\.{1,}-{0,}>?/.exec(text.slice(i));
      if (!m) return { spec: null, unsupported: true };
      const token = m[0];
      const arrow: Arrow = token.endsWith('>') ? 'arrow_point' : 'arrow_open';
      return {
        spec: { arrow, stroke: 'dotted', end: i + token.length, label: '' },
        unsupported: false,
      };
    }
    const m = /^-{2,}>?/.exec(text.slice(i));
    if (!m) return { spec: null, unsupported: true };
    const token = m[0];
    if (!token.endsWith('>')) {
      const after = text[i + token.length];
      if (after === 'o' || after === 'x') {
        return { spec: null, unsupported: true };
      }
    }
    const arrow: Arrow = token.endsWith('>') ? 'arrow_point' : 'arrow_open';
    return {
      spec: { arrow, stroke: 'normal', end: i + token.length, label: '' },
      unsupported: false,
    };
  }

  return { spec: null, unsupported: false };
}

function tryInlineLabel(text: string, i: number, base: string): EdgeSpec | null {
  if (base === '--') {
    const arrow = /^--\s+(.+?)\s+-{2,}>/.exec(text.slice(i));
    if (arrow && arrow[1] !== undefined) {
      return { arrow: 'arrow_point', stroke: 'normal', end: i + arrow[0].length, label: arrow[1] };
    }
    const open = /^--\s+(.+?)\s+-{2,}/.exec(text.slice(i));
    if (open && open[1] !== undefined) {
      return { arrow: 'arrow_open', stroke: 'normal', end: i + open[0].length, label: open[1] };
    }
    return null;
  }
  if (base === '-.') {
    const arrow = /^-\.\s+(.+?)\s+\.(-{1,}>|-{1,})/.exec(text.slice(i));
    if (arrow && arrow[1] !== undefined) {
      const close = arrow[2] ?? '';
      return {
        arrow: close.endsWith('>') ? 'arrow_point' : 'arrow_open',
        stroke: 'dotted',
        end: i + arrow[0].length,
        label: arrow[1],
      };
    }
    return null;
  }
  if (base === '==') {
    const arrow = /^==\s+(.+?)\s+={2,}>/.exec(text.slice(i));
    if (arrow && arrow[1] !== undefined) {
      return { arrow: 'arrow_point', stroke: 'thick', end: i + arrow[0].length, label: arrow[1] };
    }
    const open = /^==\s+(.+?)\s+={2,}/.exec(text.slice(i));
    if (open && open[1] !== undefined) {
      return { arrow: 'arrow_open', stroke: 'thick', end: i + open[0].length, label: open[1] };
    }
    return null;
  }
  return null;
}

function matchPipeLabel(text: string, edgeEnd: number): { label: string; end: number } | null {
  const j = skipWs(text, edgeEnd);
  if (text[j] !== '|') return null;
  const m = /^\|\s*("[^"]*"|[^|]*?)\s*\|/.exec(text.slice(j));
  if (!m) return null;
  const inner = m[1] ?? '';
  const label = inner.startsWith('"') ? decodeQuotedContent(inner) : decodeLabel(inner.trim());
  return { label, end: j + m[0].length };
}

function parseStyleList(text: string): Record<string, string> {
  const styles: Record<string, string> = {};
  let depth = 0;
  let inQuote = false;
  const parts: string[] = [];
  let current = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\\' && inQuote) {
      current += ch + (text[i + 1] ?? '');
      i++;
      continue;
    }
    if (ch === '"') inQuote = !inQuote;
    if (!inQuote) {
      if (ch === '(') depth++;
      if (ch === ')') depth = Math.max(0, depth - 1);
      if (ch === ',' && depth === 0) {
        parts.push(current);
        current = '';
        continue;
      }
    }
    current += ch;
  }
  parts.push(current);
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.length === 0) continue;
    const sep = trimmed.indexOf(':');
    if (sep === -1) continue;
    const key = trimmed.slice(0, sep).trim();
    let value = trimmed.slice(sep + 1).trim();
    if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
      value = decodeQuotedContent(value);
    }
    if (key.length > 0) styles[key] = value;
  }
  return styles;
}

function strokeOp(arrow: Arrow, stroke: Stroke): string {
  if (stroke === 'dotted') {
    return arrow === 'arrow_point' ? '-.->' : arrow === 'double_arrow_point' ? '<-.->' : '-.-';
  }
  if (stroke === 'thick') {
    return arrow === 'arrow_point' ? '==>' : arrow === 'double_arrow_point' ? '<==>' : '===';
  }
  return arrow === 'arrow_point' ? '-->' : arrow === 'double_arrow_point' ? '<-->' : '---';
}

/** Reconstructs the canonical Mermaid line for an edge (used for extras preservation). */
export function edgeToRawLine(edge: Omit<BoardEdge, 'id'>): string {
  const op = strokeOp(edge.arrow, edge.stroke);
  const label = edge.label.length > 0 ? `|${edge.label}|` : '';
  return `${edge.from} ${op}${label} ${edge.to}`;
}

export { parseStyleList };

function parseHeader(stmt: Statement, state: ParseState): boolean {
  const m = /^(flowchart|graph)\s*(TD|TB|BT|LR|RL)?\s*$/i.exec(stmt.text);
  if (!m) return false;
  const dir = (m[2] ?? 'TD').toUpperCase();
  state.direction = dir === 'TB' ? 'TD' : (dir as BoardModel['direction']);
  return true;
}

export function parseMermaid(source: string): ParseResult {
  const state: ParseState = {
    direction: 'TD',
    nodes: new Map(),
    edges: [],
    groups: new Map(),
    classDefs: new Map(),
    extras: [],
    warnings: [],
    groupStack: [],
    edgeCounter: 0,
    anonymousGroupCounter: 0,
  };

  const rawLines = source.split(/\r?\n/);
  const statements: Statement[] = [];
  for (let idx = 0; idx < rawLines.length; idx++) {
    const lineNo = idx + 1;
    const raw = rawLines[idx] ?? '';
    const trimmed = raw.trim();
    if (trimmed.length === 0) continue;
    if (trimmed.startsWith('%%{')) {
      statements.push({ text: trimmed, line: lineNo, directive: true });
      continue;
    }
    if (trimmed.startsWith('%%')) continue;
    const stripped = stripComment(raw);
    for (const part of splitStatements(stripped)) {
      const text = part.trim();
      if (text.length > 0) statements.push({ text, line: lineNo });
    }
  }

  const header = statements.find((s) => !s.directive);
  if (!header) {
    throw new MermaidParseError('Empty diagram source', statements[0]?.line ?? 1);
  }
  if (!parseHeader(header, state)) {
    const firstLine = (rawLines.find((l) => l.trim().length > 0) ?? '').trim();
    if (NON_FLOWCHART_KEYWORDS.some((kw) => firstLine.startsWith(kw))) {
      for (const line of rawLines) {
        if (line.trim().length > 0) state.extras.push(line.trim());
      }
      state.warnings.push({
        code: 'non-flowchart',
        message: 'Only flowchart diagrams are supported; the source was preserved as extra output.',
        line: header.line,
        raw: header.text,
      });
      return { model: buildModel(state), warnings: state.warnings };
    }
    throw new MermaidParseError(
      `Unsupported diagram header "${header.text}"; expected "flowchart TD|BT|LR|RL".`,
      header.line,
    );
  }

  for (const stmt of statements) {
    if (stmt === header) continue;
    parseStatement(stmt, state);
  }

  return { model: buildModel(state), warnings: state.warnings };
}

function buildModel(state: ParseState): BoardModel {
  return {
    version: 1,
    direction: state.direction,
    nodes: [...state.nodes.values()],
    edges: state.edges,
    groups: [...state.groups.values()],
    classDefs: [...state.classDefs.values()],
    extras: state.extras.length > 0 ? state.extras : undefined,
  };
}

function parseStatement(stmt: Statement, state: ParseState): void {
  const { text, line } = stmt;

  const preserveAsExtra = (message: string, code = 'unsupported-syntax'): void => {
    state.extras.push(text);
    state.warnings.push({ code, message, line, raw: text });
  };

  if (stmt.directive) {
    preserveAsExtra(
      'Mermaid directives (%%{init}%%) are not supported; the line was preserved as extra output.',
    );
    return;
  }

  if (text === 'end') {
    if (state.groupStack.length === 0) {
      state.warnings.push({
        code: 'unmatched-end',
        message: '"end" without a matching subgraph was ignored.',
        line,
        raw: text,
      });
    } else {
      state.groupStack.pop();
    }
    return;
  }

  if (/^direction\s+(TD|TB|BT|LR|RL)$/i.test(text)) {
    state.warnings.push({
      code: 'direction-in-subgraph-ignored',
      message: 'Per-subgraph direction is not supported and was ignored.',
      line,
      raw: text,
    });
    return;
  }

  if (text.startsWith('subgraph')) {
    parseSubgraph(text, line, state);
    return;
  }

  if (/^classDef\b/.test(text)) {
    parseClassDef(text, state);
    return;
  }
  if (/^class\s/.test(text)) {
    parseClassStatement(text, state);
    return;
  }
  if (/^style\s/.test(text)) {
    parseStyleStatement(text, state);
    return;
  }
  if (/^linkStyle\b/.test(text)) {
    parseLinkStyle(text, state);
    return;
  }
  if (/^click\b/.test(text)) {
    preserveAsExtra(
      '"click" interactions are not supported; the line was preserved as extra output.',
    );
    return;
  }

  const flow = parseFlowStatement(text, state);
  if (!flow) {
    preserveAsExtra(
      'Statement is not supported by the canonical subset and was preserved as extra output.',
    );
  }
}

function nextAnonymousGroupId(state: ParseState): string {
  let n = state.anonymousGroupCounter + 1;
  let candidate = `g${n}`;
  while (state.groups.has(candidate) || state.nodes.has(candidate)) {
    n += 1;
    candidate = `g${n}`;
  }
  state.anonymousGroupCounter = n;
  return candidate;
}

function parseSubgraph(text: string, line: number, state: ParseState): void {
  const rest = text.slice('subgraph'.length).trim();
  let id: string;
  let title = '';

  if (rest.length === 0) {
    id = nextAnonymousGroupId(state);
  } else {
    const bracketIdx = rest.indexOf('[');
    const idPart = bracketIdx === -1 ? rest : rest.slice(0, bracketIdx).trim();
    const titlePart = bracketIdx === -1 ? null : rest.slice(bracketIdx);
    if (titlePart) {
      const inner = titlePart.trim();
      if (inner.startsWith('[') && inner.endsWith(']')) {
        title = decodeQuotedContent(inner.slice(1, -1).trim());
      }
      id = SUBGRAPH_ID_RE.test(idPart) ? idPart : nextAnonymousGroupId(state);
    } else if (SUBGRAPH_ID_RE.test(idPart)) {
      id = idPart;
    } else {
      id = nextAnonymousGroupId(state);
      title = decodeQuotedContent(idPart.replace(/^"|"$/g, '').trim());
    }
  }

  if (state.nodes.has(id) || state.groups.has(id)) {
    state.warnings.push({
      code: 'duplicate-id',
      message: `Subgraph id "${id}" collides with an existing node or group; the subgraph was ignored.`,
      line,
      raw: text,
    });
    return;
  }

  state.groups.set(id, { id, title, nodes: [] });
  const parent = state.groupStack[state.groupStack.length - 1];
  if (parent !== undefined) {
    const parentGroup = state.groups.get(parent);
    if (parentGroup && !parentGroup.nodes.includes(id)) parentGroup.nodes.push(id);
  }
  state.groupStack.push(id);
}

function ensureNode(
  state: ParseState,
  id: string,
  decl?: { label?: string; shape?: Shape },
): BoardNode {
  const existing = state.nodes.get(id);
  if (existing) {
    if (decl?.label !== undefined && decl.label.length > 0 && decl.label !== id)
      existing.label = decl.label;
    if (decl?.shape !== undefined && decl.shape !== 'rect') existing.shape = decl.shape;
    return existing;
  }
  const node: BoardNode = {
    id,
    label: decl?.label !== undefined && decl.label.length > 0 ? decl.label : id,
    shape: decl?.shape ?? 'rect',
    classes: [],
    styles: {},
  };
  state.nodes.set(id, node);
  const parent = state.groupStack[state.groupStack.length - 1];
  if (parent !== undefined) {
    const parentGroup = state.groups.get(parent);
    if (parentGroup && !parentGroup.nodes.includes(id)) parentGroup.nodes.push(id);
  }
  return node;
}

function parseClassDef(text: string, state: ParseState): void {
  const m = /^classDef\s+([^\s]+)\s*(.*)$/.exec(text);
  if (!m) {
    state.extras.push(text);
    return;
  }
  const name = m[1] ?? '';
  state.classDefs.set(name, { name, styles: parseStyleList(m[2] ?? '') });
}

function parseClassStatement(text: string, state: ParseState): void {
  const m = /^class\s+(.+?)\s+([^\s]+)$/.exec(text);
  if (!m) {
    state.extras.push(text);
    return;
  }
  const targets = (m[1] ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  const classes = (m[2] ?? '')
    .split(',')
    .map((c) => c.trim())
    .filter((c) => c.length > 0);
  for (const target of targets) {
    const node = ensureNode(state, target);
    for (const cls of classes) {
      if (!node.classes.includes(cls)) node.classes.push(cls);
    }
  }
}

function parseStyleStatement(text: string, state: ParseState): void {
  const m = /^style\s+([^\s]+)\s+(.+)$/.exec(text);
  if (!m) {
    state.extras.push(text);
    return;
  }
  const node = ensureNode(state, m[1] ?? '');
  Object.assign(node.styles, parseStyleList(m[2] ?? ''));
}

function parseLinkStyle(text: string, state: ParseState): void {
  const m = /^linkStyle\s+(default|[\d\s,]+?)\s+(.+)$/.exec(text);
  if (!m) {
    state.extras.push(text);
    return;
  }
  const styles = parseStyleList(m[2] ?? '');
  if ((m[1] ?? '') === 'default') {
    for (const edge of state.edges) {
      edge.styles = { ...(edge.styles ?? {}), ...styles };
    }
    return;
  }
  const indices = (m[1] ?? '')
    .split(',')
    .map((s) => Number.parseInt(s.trim(), 10))
    .filter((n) => Number.isInteger(n));
  for (const index of indices) {
    const edge = state.edges[index];
    if (!edge) {
      state.warnings.push({
        code: 'link-style-index-out-of-range',
        message: `linkStyle index ${index} does not match any edge and was ignored.`,
        raw: text,
      });
      continue;
    }
    edge.styles = { ...(edge.styles ?? {}), ...styles };
  }
}

function addEdge(state: ParseState, from: string, spec: EdgeSpec, to: string): void {
  state.edgeCounter += 1;
  state.edges.push({
    id: `e${state.edgeCounter}`,
    from,
    to,
    arrow: spec.arrow,
    stroke: spec.stroke,
    label: spec.label,
  });
}

interface StateSnapshot {
  nodes: Map<string, BoardNode>;
  edgeCount: number;
  edgeCounter: number;
  groupMembers: Map<string, string[]>;
  warningCount: number;
}

function snapshotState(state: ParseState): StateSnapshot {
  return {
    nodes: new Map(
      [...state.nodes].map(([id, n]) => [
        id,
        { ...n, classes: [...n.classes], styles: { ...n.styles } },
      ]),
    ),
    edgeCount: state.edges.length,
    edgeCounter: state.edgeCounter,
    groupMembers: new Map([...state.groups].map(([id, g]) => [id, [...g.nodes]])),
    warningCount: state.warnings.length,
  };
}

function restoreState(state: ParseState, snap: StateSnapshot): void {
  state.nodes = new Map(
    [...snap.nodes].map(([id, n]) => [
      id,
      { ...n, classes: [...n.classes], styles: { ...n.styles } },
    ]),
  );
  state.edges.length = snap.edgeCount;
  state.edgeCounter = snap.edgeCounter;
  for (const [id, members] of snap.groupMembers) {
    const group = state.groups.get(id);
    if (group) group.nodes = [...members];
  }
  state.warnings.length = snap.warningCount;
}

function parseFlowStatement(text: string, state: ParseState): boolean {
  const snap = snapshotState(state);
  const ok = parseFlowTokens(text, state);
  if (!ok) restoreState(state, snap);
  return ok;
}

function parseFlowTokens(text: string, state: ParseState): boolean {
  const start = skipWs(text, 0);
  const first = parseNodeToken(text, start);
  if (!first) return false;
  if (state.groups.has(first.id)) return false;
  if (first.shapeFallback) {
    state.warnings.push({
      code: 'shape-fallback',
      message: `Unsupported shape syntax on node "${first.id}" fell back to rect.`,
      nodeId: first.id,
      raw: text,
    });
  }
  ensureNode(state, first.id, { label: first.label, shape: first.shape });
  let left = first;
  let i = skipWs(text, first.end);

  while (i < text.length) {
    const ch = text[i];
    if (ch === undefined || ch === '&') return false;

    const matched = matchEdge(text, i);
    if (matched.unsupported) return false;
    let spec = matched.spec;

    if (spec) {
      const token = text.slice(i, spec.end);
      if (token === '--' || token === '==' || token === '-.') {
        const inline = tryInlineLabel(text, i, token);
        if (inline) {
          spec = { ...inline, label: decodeInlineLabel(inline.label) };
        }
      }
    } else {
      const bare = /^(-{2,}|-\.|={2,})/.exec(text.slice(i));
      if (!bare) return false;
      const inline = tryInlineLabel(text, i, bare[1] ?? '');
      if (!inline) return false;
      spec = { ...inline, label: decodeInlineLabel(inline.label) };
    }

    const pipe = matchPipeLabel(text, spec.end);
    if (pipe && spec.label.length === 0) {
      spec = { ...spec, label: pipe.label, end: pipe.end };
    }

    i = skipWs(text, spec.end);
    const right = parseNodeToken(text, i);
    if (!right) return false;
    if (state.groups.has(right.id)) return false;
    if (right.shapeFallback) {
      state.warnings.push({
        code: 'shape-fallback',
        message: `Unsupported shape syntax on node "${right.id}" fell back to rect.`,
        nodeId: right.id,
        raw: text,
      });
    }
    ensureNode(state, right.id, { label: right.label, shape: right.shape });
    addEdge(state, left.id, spec, right.id);
    left = right;
    i = skipWs(text, right.end);
  }

  return true;
}

function decodeInlineLabel(label: string): string {
  const trimmed = label.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    return decodeQuotedContent(trimmed);
  }
  return decodeLabel(trimmed);
}
