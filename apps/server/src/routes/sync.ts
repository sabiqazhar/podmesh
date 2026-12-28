import type { FastifyInstance } from 'fastify';

export function registerSyncPlaceholderRoute(app: FastifyInstance): void {
  app.get('/sync', async (_request, reply) => {
    return reply.code(426).send({
      error: {
        code: 'UPGRADE_REQUIRED',
        message: 'WebSocket sync endpoint is a placeholder until the sync ticket is implemented.',
      },
    });
  });
}
