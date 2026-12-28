import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface TsConfig {
  compilerOptions: Record<string, unknown>;
}

describe('shared config', () => {
  it('enables strict typechecking in the base tsconfig', () => {
    const base = JSON.parse(
      readFileSync(new URL('../tsconfig.base.json', import.meta.url), 'utf8'),
    ) as TsConfig;

    expect(base.compilerOptions.strict).toBe(true);
    expect(base.compilerOptions.noUncheckedIndexedAccess).toBe(true);
  });
});
