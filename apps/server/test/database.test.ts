import { afterEach, describe, expect, it } from 'vitest';
import { cleanupTestContext, createTestContext, type TestContext } from './helpers';

let context: TestContext | undefined;

afterEach(() => {
  if (context) {
    cleanupTestContext(context);
    context = undefined;
  }
});

describe('SQLite database', () => {
  it('opens with WAL mode, foreign keys, busy timeout, and runs migrations', () => {
    context = createTestContext();

    expect(context.handle.sqlite.pragma('journal_mode', { simple: true })).toBe('wal');
    expect(context.handle.sqlite.pragma('foreign_keys', { simple: true })).toBe(1);
    expect(context.handle.sqlite.pragma('busy_timeout', { simple: true })).toBe(5000);

    const tables = context.handle.sqlite
      .prepare("select name from sqlite_master where type = 'table'")
      .all() as { name: string }[];
    expect(tables.map((table) => table.name)).toContain('app_meta');
  });
});
