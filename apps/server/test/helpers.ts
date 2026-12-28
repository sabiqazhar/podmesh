import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase, type DatabaseHandle } from '../src/db/connection';
import { runMigrations } from '../src/db/migrate';

export interface TestContext {
  handle: DatabaseHandle;
  databasePath: string;
  directory: string;
}

export function createTestContext(): TestContext {
  const directory = mkdtempSync(join(tmpdir(), 'podmesh-test-'));
  const databasePath = join(directory, 'podmesh.db');
  const handle = openDatabase(databasePath);
  runMigrations(handle.db);
  return { handle, databasePath, directory };
}

export function cleanupTestContext(context: TestContext): void {
  if (context.handle.sqlite.open) {
    context.handle.close();
  }
  rmSync(context.directory, { recursive: true, force: true });
}
