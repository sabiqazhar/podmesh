import { GROUP_ID_PREFIX, NODE_ID_PREFIX, formatLabel, isValidMermaidId } from './quote';
import { SHAPE_SYNTAX } from './quote';
import type { BoardModel, BoardNode, CodecWarning, SerializeResult, Shape } from './types';

function sortedEntries(styles: Record<string, string>): string[] {
  return Object.keys(styles)
    .sort()
    .filter((k) => k.length > 0)
    .map((k) => `${k}:${styles[k]}`);
}

function stylesText(styles: Record<string, string>): string {
  return sortedEntries(styles).join(',');
}

function shapeToken(label: string, shape: Shape): string {
  const { open, close } = SHAPE_SYNTAX[shape];
  const inner = formatLabel(label);
  if (inner.length === 0) return '';
  return `${open}${inner}${close}`;
}

/**
 * Serializes a canonical BoardModel to deterministic Mermaid flowchart text.
 * Positions are never serialized; style map keys are emitted in sorted order;
 * ids that are not valid Mermaid identifiers are remapped to N1, N2, ... /
 * g1, g2, ... with warnings. Unsupported extras are re-emitted at the end.
 */
export function serializeMermaid(model: BoardModel): SerializeResult {
  const warnings: CodecWarning[] = [];

  const idMap = new Map<string, string>();
  const used = new Set<string>();
  let nodeCounter = 0;
  for (const node of model.nodes) {
    if (isValidMermaidId(node.id) && !used.has(node.id)) {
      used.add(node.id);
      idMap.set(node.id, node.id);
    } else {
      let candidate = `${NODE_ID_PREFIX}${nodeCounter + 1}`;
      nodeCounter += 1;
      while (used.has(candidate)) {
        nodeCounter += 1;
        candidate = `${NODE_ID_PREFIX}${nodeCounter}`;
      }
      used.add(candidate);
      idMap.set(node.id, candidate);
      if (candidate !== node.id) {
        warnings.push({
          code: 'id-remapped',
          message: `Node id "${node.id}" is not a valid Mermaid identifier; serialized as "${candidate}".`,
          nodeId: node.id,
        });
      }
    }
  }

  let groupCounter = 0;
  const groupIdMap = new Map<string, string>();
  for (const group of model.groups) {
    if (isValidMermaidId(group.id) && !used.has(group.id)) {
      used.add(group.id);
      groupIdMap.set(group.id, group.id);
    } else {
      let candidate = `${GROUP_ID_PREFIX}${groupCounter + 1}`;
      groupCounter += 1;
      while (used.has(candidate)) {
        groupCounter += 1;
        candidate = `${GROUP_ID_PREFIX}${groupCounter}`;
      }
      used.add(candidate);
      groupIdMap.set(group.id, candidate);
      if (candidate !== group.id) {
        warnings.push({
          code: 'id-remapped',
          message: `Group id "${group.id}" is not a valid Mermaid identifier; serialized as "${candidate}".`,
          nodeId: group.id,
        });
      }
    }
  }

  const idOf = (id: string): string => idMap.get(id) ?? groupIdMap.get(id) ?? id;

  const membership = new Map<string, string>();
  for (const group of model.groups) {
    for (const memberId of group.nodes) {
      if (!membership.has(memberId)) membership.set(memberId, group.id);
    }
  }

  const isGroupMember = (memberId: string) => model.groups.some((g) => g.id === memberId);
  const lines: string[] = [];

  lines.push(`flowchart ${model.direction}`);

  for (const classDef of model.classDefs) {
    const styles = stylesText(classDef.styles);
    lines.push(
      styles.length > 0 ? `classDef ${classDef.name} ${styles}` : `classDef ${classDef.name}`,
    );
  }

  const emittedNodeIds: string[] = [];
  const emitted = new Set<string>();
  const nodeById = new Map(model.nodes.map((n) => [n.id, n]));

  const emitNode = (node: BoardNode) => {
    if (emitted.has(node.id)) return;
    emitted.add(node.id);
    emittedNodeIds.push(node.id);
    const label = node.label === node.id ? '' : node.label;
    const shape = shapeToken(label, node.shape);
    lines.push(shape.length > 0 ? `${idOf(node.id)}${shape}` : idOf(node.id));
  };

  for (const node of model.nodes) {
    if (membership.has(node.id)) continue;
    emitNode(node);
  }

  const emitGroup = (groupId: string, depth: number) => {
    const group = model.groups.find((g) => g.id === groupId);
    if (!group) return;
    const indent = '  '.repeat(depth);
    const gid = idOf(group.id);
    const title = formatLabel(group.title);
    lines.push(
      title.length > 0 ? `${indent}subgraph ${gid}[${title}]` : `${indent}subgraph ${gid}`,
    );
    for (const memberId of group.nodes) {
      const node = model.nodes.find((n) => n.id === memberId);
      if (node) emitNode(node);
    }
    for (const memberId of group.nodes) {
      if (isGroupMember(memberId)) emitGroup(memberId, depth + 1);
    }
    lines.push(`${indent}end`);
  };

  for (const group of model.groups) {
    const parent = membership.get(group.id);
    if (parent !== undefined && model.groups.some((g) => g.id === parent)) continue;
    emitGroup(group.id, 0);
  }

  for (const edge of model.edges) {
    const from = idOf(edge.from);
    const to = idOf(edge.to);
    let op: string;
    switch (edge.arrow) {
      case 'arrow_point':
        op = '-->';
        break;
      case 'double_arrow_point':
        op = '<-->';
        break;
      case 'arrow_open':
        op = '---';
        break;
    }
    let dotted = op;
    if (edge.stroke === 'dotted') {
      dotted =
        edge.arrow === 'arrow_point'
          ? '-.->'
          : edge.arrow === 'double_arrow_point'
            ? '<-.->'
            : '-.-';
    } else if (edge.stroke === 'thick') {
      dotted =
        edge.arrow === 'arrow_point' ? '==>' : edge.arrow === 'double_arrow_point' ? '<==>' : '===';
    }
    const label = formatLabel(edge.label);
    lines.push(label.length > 0 ? `${from} ${dotted}|${label}| ${to}` : `${from} ${dotted} ${to}`);
  }

  // class/style lines follow declaration (emission) order so re-parsing the
  // output cannot change their order.
  for (const nodeId of emittedNodeIds) {
    const node = nodeById.get(nodeId);
    if (!node || node.classes.length === 0) continue;
    const unique = [...new Set(node.classes)].join(',');
    lines.push(`class ${idOf(node.id)} ${unique}`);
  }

  for (const nodeId of emittedNodeIds) {
    const node = nodeById.get(nodeId);
    if (!node) continue;
    const styles = stylesText(node.styles);
    if (styles.length > 0) lines.push(`style ${idOf(node.id)} ${styles}`);
  }

  model.edges.forEach((edge, index) => {
    const styles = stylesText(edge.styles ?? {});
    if (styles.length > 0) lines.push(`linkStyle ${index} ${styles}`);
  });

  for (const extra of model.extras ?? []) {
    lines.push(extra);
  }

  return { text: lines.join('\n'), warnings };
}
