import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { cleanupTestContext, createTestContext, type TestContext } from './helpers';

let context: TestContext | undefined;

afterEach(() => {
  if (context) {
    cleanupTestContext(context);
    context = undefined;
  }
});

describe('GET /healthz', () => {
  it('reports SQLite and disk as healthy', async () => {
    context = createTestContext();
    const app = buildApp({ handle: context.handle, databasePath: context.databasePath });

    const response = await app.inject({ method: 'GET', url: '/healthz' });

    expect(response.statusCode).toBe(200);
    const body = response.json() as {
      status: string;
      checks: {
        sqlite: { ok: boolean };
        disk: { ok: boolean; freeBytes: number; totalBytes: number };
      };
    };
    expect(body.status).toBe('ok');
    expect(body.checks.sqlite.ok).toBe(true);
    expect(body.checks.disk.ok).toBe(true);
    expect(body.checks.disk.freeBytes).toBeGreaterThan(0);
    expect(body.checks.disk.totalBytes).toBeGreaterThan(0);

    await app.close();
  });

  it('reports degraded when SQLite is unavailable', async () => {
    context = createTestContext();
    const app = buildApp({ handle: context.handle, databasePath: context.databasePath });
    context.handle.close();

    const response = await app.inject({ method: 'GET', url: '/healthz' });

    expect(response.statusCode).toBe(503);
    const body = response.json() as { status: string; checks: { sqlite: { ok: boolean } } };
    expect(body.status).toBe('degraded');
    expect(body.checks.sqlite.ok).toBe(false);

    await app.close();
  });
});
