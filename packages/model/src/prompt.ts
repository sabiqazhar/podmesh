import { serializeMermaid } from './serialize';
import type { BoardModel } from './types';

export interface AgentPromptOptions {
  /** Prompt language; defaults to Indonesian per Lampiran A. */
  lang?: 'id' | 'en';
}

const RULES_ID = (idExamples: string) => {
  const nameRule = idExamples
    ? `- Nama node = id di kode (${idExamples}), label = teks di dalam kurung.`
    : '- Nama node = id di kode, label = teks di dalam kurung.';
  return [
    'Aturan:',
    nameRule,
    '- Relasi berlabel (-->|label|) menandakan kondisi/aksi; garis dotted = async/signal.',
    '- classDef/class menandai peran; hormati grouping subgraph.',
    '- Kalau perlu kode lebih detail, turunkan dari diagram ini, bukan bikin dari nol.',
  ];
};

const RULES_EN = (idExamples: string) => {
  const nameRule = idExamples
    ? `- Node name = id in the code (${idExamples}), label = text inside the brackets.`
    : '- Node name = id in the code, label = text inside the brackets.';
  return [
    'Rules:',
    nameRule,
    '- Labeled relations (-->|label|) mark conditions/actions; dotted lines = async/signals.',
    '- classDef/class mark roles; respect subgraph grouping.',
    '- If you need more detailed code, derive it from this diagram instead of starting from scratch.',
  ];
};

/**
 * Builds the agent-facing prompt for a board model: a fenced mermaid block
 * plus the interpretation rules. Pure and deterministic; the mermaid source
 * is produced by the canonical serializer.
 */
export function buildAgentPrompt(model: BoardModel, opts?: AgentPromptOptions): string {
  const lang = opts?.lang ?? 'id';
  const { text } = serializeMermaid(model);

  const ids = model.nodes.map((n) => n.id);
  const idExamples =
    ids.length > 0 ? `${ids.slice(0, 4).join(', ')}${ids.length > 4 ? ', ...' : ''}` : '';
  const firstLine =
    lang === 'id'
      ? 'Berikut diagram dalam format Mermaid. Pakai ini sebagai source of truth\nuntuk struktur/komponen/alur — jangan ubah nama node atau relasi kecuali saya minta.'
      : 'Here is the diagram in Mermaid format. Use it as the source of truth\nfor structure/components/flows — do not rename nodes or change relations unless I ask.';
  const rules = lang === 'id' ? RULES_ID(idExamples) : RULES_EN(idExamples);

  return [firstLine, '', '```mermaid', text, '```', '', rules.join('\n'), ''].join('\n');
}
