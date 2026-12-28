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

describe('GET /sync', () => {
  it('exposes a placeholder WebSocket upgrade endpoint', async () => {
    context = createTestContext();
    const app = buildApp({ handle: context.handle, databasePath: context.databasePath });

    const response = await app.inject({ method: 'GET', url: '/sync' });

    expect(response.statusCode).toBe(426);
    expect(response.json()).toEqual({
      error: {
        code: 'UPGRADE_REQUIRED',
        message: expect.any(String),
      },
    });

    await app.close();
  });
});
