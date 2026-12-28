import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import type { PodmeshDatabase } from './connection';

const currentDir = fileURLToPath(new URL('.', import.meta.url));

export function resolveMigrationsFolder(): string {
  const candidates = [resolve(currentDir, '../drizzle'), resolve(currentDir, '../../drizzle')];
  const found = candidates.find((candidate) =>
    existsSync(resolve(candidate, 'meta/_journal.json')),
  );
  if (!found) {
    throw new Error(
      `Could not locate the Drizzle migrations folder. Looked in: ${candidates.join(', ')}`,
    );
  }
  return found;
}

export function runMigrations(
  db: PodmeshDatabase,
  migrationsFolder = resolveMigrationsFolder(),
): void {
  migrate(db, { migrationsFolder });
}
