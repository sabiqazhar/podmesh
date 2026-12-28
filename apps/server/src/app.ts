import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';
import type { DatabaseHandle } from './db/connection';
import { registerHealthRoute } from './routes/health';
import { registerSyncPlaceholderRoute } from './routes/sync';

export interface BuildAppOptions {
  handle: DatabaseHandle;
  databasePath: string;
  logger?: FastifyServerOptions['logger'];
}

export function buildApp({
  handle,
  databasePath,
  logger = false,
}: BuildAppOptions): FastifyInstance {
  const app = Fastify({ logger });
  registerHealthRoute(app, handle, databasePath);
  registerSyncPlaceholderRoute(app);
  return app;
}
