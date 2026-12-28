import { accessSync, constants, statfsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { FastifyInstance } from 'fastify';
import type { DatabaseHandle } from '../db/connection';

const MIN_FREE_BYTES = 64 * 1024 * 1024;

export interface HealthResponse {
  status: 'ok' | 'degraded';
  checks: {
    sqlite: { ok: boolean };
    disk: { ok: boolean; freeBytes: number; totalBytes: number };
  };
}

export function checkHealth(handle: DatabaseHandle, databasePath: string): HealthResponse {
  let sqliteOk: boolean;
  try {
    handle.sqlite.prepare('select 1 as ok').get();
    if (databasePath !== ':memory:') {
      const directory = dirname(resolve(databasePath));
      accessSync(databasePath, constants.W_OK);
      accessSync(directory, constants.W_OK);
    }
    sqliteOk = true;
  } catch {
    sqliteOk = false;
  }

  let diskOk: boolean;
  let freeBytes = 0;
  let totalBytes = 0;
  try {
    const directory = databasePath === ':memory:' ? process.cwd() : dirname(resolve(databasePath));
    const stats = statfsSync(directory);
    freeBytes = Number(stats.bavail) * Number(stats.bsize);
    totalBytes = Number(stats.blocks) * Number(stats.bsize);
    diskOk = freeBytes >= MIN_FREE_BYTES;
  } catch {
    diskOk = false;
  }

  return {
    status: sqliteOk && diskOk ? 'ok' : 'degraded',
    checks: {
      sqlite: { ok: sqliteOk },
      disk: { ok: diskOk, freeBytes, totalBytes },
    },
  };
}

export function registerHealthRoute(
  app: FastifyInstance,
  handle: DatabaseHandle,
  databasePath: string,
): void {
  app.get('/healthz', async (_request, reply) => {
    const health = checkHealth(handle, databasePath);
    return reply.code(health.status === 'ok' ? 200 : 503).send(health);
  });
}
