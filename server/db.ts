import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

/** Schema-Migrationen: nur anhängen, nie ändern. PRAGMA user_version merkt sich den Stand. */
const MIGRATIONS = [`
CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, salt BLOB NOT NULL, hash BLOB NOT NULL, created INTEGER NOT NULL);
CREATE TABLE sessions (token BLOB PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE saves (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, id TEXT NOT NULL, title TEXT NOT NULL, info TEXT NOT NULL, rev INTEGER NOT NULL, data BLOB NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY (user_id, id));
CREATE TABLE backups (n INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, save_id TEXT NOT NULL, rev INTEGER NOT NULL, title TEXT NOT NULL, info TEXT NOT NULL, data BLOB NOT NULL, created INTEGER NOT NULL, FOREIGN KEY (user_id, save_id) REFERENCES saves(user_id, id) ON DELETE CASCADE);
CREATE INDEX backups_by_save ON backups(user_id, save_id, n);
CREATE TABLE errors (n INTEGER PRIMARY KEY, created INTEGER NOT NULL, message TEXT NOT NULL, stack TEXT, info TEXT);
`];
export function openDb(file: string): DatabaseSync {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true }); const db = new DatabaseSync(file); db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;');
  const v = (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
  for (let i = v; i < MIGRATIONS.length; i++) { db.exec('BEGIN'); try { db.exec(MIGRATIONS[i]!); db.exec(`PRAGMA user_version = ${i + 1}`); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } }
  return db;
}
