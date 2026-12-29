import { describe, expect, it } from 'vitest';
import { buildAgentPrompt } from './prompt';
import { parseMermaid } from './parse';
import type { BoardModel } from './types';

const model: BoardModel = {
  version: 1,
  direction: 'TD',
  nodes: [
    { id: 'U', label: 'User', shape: 'circle', classes: [], styles: {} },
    { id: 'GW', label: 'Gateway', shape: 'rect', classes: [], styles: {} },
    { id: 'DB', label: 'Postgres', shape: 'cylinder', classes: [], styles: {} },
    { id: 'E1', label: 'Extra', shape: 'rect', classes: [], styles: {} },
    { id: 'E2', label: 'Extra', shape: 'rect', classes: [], styles: {} },
  ],
  edges: [
    { id: 'e1', from: 'U', to: 'GW', arrow: 'arrow_point', stroke: 'normal', label: 'request' },
    { id: 'e2', from: 'GW', to: 'DB', arrow: 'arrow_point', stroke: 'dotted', label: '' },
  ],
  groups: [{ id: 'g1', title: 'Backend', nodes: ['DB'] }],
  classDefs: [{ name: 'primary', styles: { fill: '#eef' } }],
};

describe('buildAgentPrompt', () => {
  it('is deterministic', () => {
    expect(buildAgentPrompt(model)).toBe(buildAgentPrompt(model));
  });

  it('contains a fenced mermaid block produced by the canonical serializer', () => {
    const prompt = buildAgentPrompt(model);
    expect(prompt).toContain('```mermaid');
    expect(prompt).toContain('flowchart TD');
    expect(prompt).toContain('U -->|request| GW');
    const fenced = prompt.split('```mermaid')[1]?.split('```')[0] ?? '';
    expect(fenced.trim()).not.toContain('pos');
  });

  it('includes the concise rules in Indonesian by default', () => {
    const prompt = buildAgentPrompt(model);
    expect(prompt).toContain('Aturan:');
    expect(prompt).toContain('source of truth');
    expect(prompt).toContain('Nama node = id di kode');
    expect(prompt).toContain('dotted = async/signal');
    expect(prompt).toContain('hormati grouping subgraph');
    expect(prompt).toContain('(U, GW, DB, E1, ...)');
  });

  it('supports English rules', () => {
    const prompt = buildAgentPrompt(model, { lang: 'en' });
    expect(prompt).toContain('Rules:');
    expect(prompt).toContain('Node name = id in the code');
    expect(prompt).toContain('respect subgraph grouping');
  });

  it('handles an empty model without node examples', () => {
    const prompt = buildAgentPrompt({
      version: 1,
      direction: 'TD',
      nodes: [],
      edges: [],
      groups: [],
      classDefs: [],
    });
    expect(prompt).toContain('```mermaid');
    expect(prompt).toContain('flowchart TD');
    expect(prompt).not.toContain('(),');
  });

  it('matches parse + serialize output for parsed sources', () => {
    const { model: parsed } = parseMermaid('flowchart LR\nA --> B');
    const prompt = buildAgentPrompt(parsed);
    expect(prompt).toContain('flowchart LR');
    expect(prompt).toContain('A --> B');
  });
});
