import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

export interface DatabaseConfig {
  dataDir?: string;
  dbPath?: string;
}

export function resolveDatabasePath(config?: DatabaseConfig): string {
  if (config?.dbPath) {
    return config.dbPath;
  }

  const dataDir = config?.dataDir || process.env.DATA_DIR || path.resolve(process.cwd(), 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  return path.join(dataDir, 'hoplink.db');
}

export function initializeDatabase(config?: DatabaseConfig): Database.Database {
  const dbPath = resolveDatabasePath(config);
  const db = new Database(dbPath);

  if (dbPath !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS sos_alerts (
      packet_id TEXT PRIMARY KEY,
      sender_node_id TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      message TEXT NOT NULL,
      hop_count INTEGER NOT NULL,
      hop_path TEXT NOT NULL,
      gateway_node_id TEXT NOT NULL,
      gateway_name TEXT NOT NULL,
      created_at_ms INTEGER NOT NULL,
      uploaded_at_ms INTEGER NOT NULL,
      latitude REAL,
      longitude REAL,
      accuracy_meters REAL,
      normalized_latitude REAL,
      normalized_longitude REAL,
      location_source TEXT,
      received_at_ms INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sos_alerts_received_at_ms
      ON sos_alerts(received_at_ms DESC);

    CREATE INDEX IF NOT EXISTS idx_sos_alerts_created_at_ms
      ON sos_alerts(created_at_ms DESC);

    CREATE INDEX IF NOT EXISTS idx_sos_alerts_uploaded_at_ms
      ON sos_alerts(uploaded_at_ms DESC);

    CREATE INDEX IF NOT EXISTS idx_sos_alerts_hop_count
      ON sos_alerts(hop_count);

    CREATE INDEX IF NOT EXISTS idx_sos_alerts_sender_name
      ON sos_alerts(sender_name);
  `);

  return db;
}

export function checkDatabaseHealth(db: Database.Database): boolean {
  try {
    const row = db.prepare('SELECT 1 AS ok').get() as { ok?: number } | undefined;
    return row?.ok === 1;
  } catch {
    return false;
  }
}
