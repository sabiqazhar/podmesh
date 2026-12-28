import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config';

describe('loadConfig', () => {
  it('uses development defaults with the server-local SQLite path', () => {
    const config = loadConfig({});

    expect(config.nodeEnv).toBe('development');
    expect(config.host).toBe('127.0.0.1');
    expect(config.port).toBe(3001);
    expect(config.databasePath.endsWith('apps/server/data/podmesh.db')).toBe(true);
  });

  it('resolves a relative DATABASE_PATH against the working directory', () => {
    const config = loadConfig({ DATABASE_PATH: 'tmp/podmesh.db' });

    expect(config.databasePath).toBe(resolve(process.cwd(), 'tmp/podmesh.db'));
  });

  it('rejects an invalid port', () => {
    expect(() => loadConfig({ PORT: 'not-a-port' })).toThrow();
  });
});
