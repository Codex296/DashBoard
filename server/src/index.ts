import 'dotenv/config';
import { initializeDatabase, resolveDatabasePath } from './database/db';
import { createApp } from './app';

const PORT = Number(process.env.PORT) || 3001;

const dbPath = resolveDatabasePath();
const db = initializeDatabase({ dbPath });
const app = createApp({ db });

const server = app.listen(PORT, () => {
  console.log(`[HopLink Server] Listening on port ${PORT}`);
  console.log(`[HopLink Server] Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`[HopLink Server] SQLite database: ${dbPath}`);
});

function shutdown(signal: string): void {
  console.log(`[HopLink Server] Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    try {
      db.close();
      console.log('[HopLink Server] SQLite connection closed.');
    } catch (err) {
      console.error('[HopLink Server] Error closing SQLite:', err);
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
