import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const defaultPath = fileURLToPath(new URL('../data/flipfocus.db', import.meta.url));
const busyTimeout = 5000;

function enableWal(db) {
  // Concurrent first opens can return SQLITE_BUSY while upgrading the journal
  // lock without invoking SQLite's busy handler. Retry only during startup.
  const deadline = performance.now() + busyTimeout;
  const pause = new Int32Array(new SharedArrayBuffer(4));
  for (;;) {
    try {
      db.exec('PRAGMA journal_mode = WAL');
      return;
    } catch (error) {
      if (error.errcode !== 5 || performance.now() >= deadline) throw error;
      Atomics.wait(pause, 0, 0, 20);
    }
  }
}

export function openDatabase(path = process.env.DB_PATH || defaultPath) {
  if (path !== ':memory:') {
    path = resolve(path);
    mkdirSync(dirname(path), { recursive: true });
  }

  const db = new DatabaseSync(path);
  try {
    db.exec(`PRAGMA foreign_keys = ON; PRAGMA busy_timeout = ${busyTimeout};`);
    if (path !== ':memory:') enableWal(db);
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      ) STRICT;

      CREATE TABLE IF NOT EXISTS subjects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        color TEXT NOT NULL,
        weekly_goal_minutes INTEGER NOT NULL CHECK (weekly_goal_minutes BETWEEN 10 AND 2400),
        plant_species TEXT NOT NULL
          CHECK (plant_species IN ('fern', 'monstera', 'sprout', 'cactus', 'bonsai', 'bamboo')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (id, user_id)
      ) STRICT;

      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        subject_id INTEGER NOT NULL,
        planned_minutes INTEGER NOT NULL CHECK (planned_minutes BETWEEN 1 AND 240),
        actual_seconds INTEGER NOT NULL CHECK (actual_seconds BETWEEN 1 AND 86400),
        status TEXT NOT NULL CHECK (status IN ('completed', 'interrupted')),
        note TEXT NOT NULL DEFAULT '',
        started_at TEXT NOT NULL,
        ended_at TEXT NOT NULL CHECK (ended_at >= started_at),
        created_at TEXT NOT NULL,
        -- Enforce matching ownership and remove sessions when their subject is deleted.
        FOREIGN KEY (subject_id, user_id) REFERENCES subjects(id, user_id) ON DELETE CASCADE
      ) STRICT;

      CREATE INDEX IF NOT EXISTS subjects_by_user ON subjects(user_id);
      CREATE INDEX IF NOT EXISTS sessions_by_user_date ON sessions(user_id, started_at);
      CREATE INDEX IF NOT EXISTS sessions_by_subject_user ON sessions(subject_id, user_id);
    `);
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

export function transaction(db, write) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = write();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK');
    throw error;
  }
}
