import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const currentDir = fileURLToPath(new URL('.', import.meta.url));
const serverRoot = resolve(currentDir, '..');
const repoRoot = resolve(serverRoot, '../..');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  DATABASE_PATH: z.string().min(1).optional(),
});

export interface AppConfig {
  nodeEnv: 'development' | 'test' | 'production';
  host: string;
  port: number;
  databasePath: string;
}

export function loadEnvFiles(): void {
  for (const envPath of [resolve(repoRoot, '.env'), resolve(serverRoot, '.env')]) {
    if (existsSync(envPath)) {
      process.loadEnvFile(envPath);
    }
  }
}

export function loadConfig(env: Record<string, string | undefined> = process.env): AppConfig {
  const parsed = envSchema.parse(env);
  const databasePath = parsed.DATABASE_PATH
    ? parsed.DATABASE_PATH === ':memory:'
      ? ':memory:'
      : resolve(process.cwd(), parsed.DATABASE_PATH)
    : resolve(serverRoot, 'data/podmesh.db');

  return {
    nodeEnv: parsed.NODE_ENV,
    host: parsed.HOST,
    port: parsed.PORT,
    databasePath,
  };
}
