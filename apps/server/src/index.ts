import { buildApp } from './app';
import { loadConfig, loadEnvFiles } from './config';
import { openDatabase } from './db/connection';
import { runMigrations } from './db/migrate';

async function main(): Promise<void> {
  loadEnvFiles();
  const config = loadConfig();
  const handle = openDatabase(config.databasePath);
  runMigrations(handle.db);

  const app = buildApp({
    handle,
    databasePath: config.databasePath,
    logger: true,
  });

  const shutdown = async (signal: string): Promise<void> => {
    app.log.info({ signal }, 'shutting down');
    await app.close();
    handle.close();
    process.exit(0);
  };

  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));

  await app.listen({ host: config.host, port: config.port });
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
