/**
 * @file src/utils/backup.js
 * @description WAL-safe SQLite backup using better-sqlite3's online backup API.
 * Verifies the copy with PRAGMA integrity_check and prunes old backups.
 */

import Database from 'better-sqlite3';
import { existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Creates a consistent backup of the SQLite database.
 * @param {Object} options
 * @param {string} options.dbPath - Source database file
 * @param {string} options.dir - Directory that stores backups
 * @param {number} [options.retention=7] - How many backup files to keep
 * @param {string} [options.prefix='bot'] - Backup file name prefix
 * @param {number} [options.now=Date.now()] - Timestamp used in the file name
 * @returns {Promise<string>} Path of the created backup
 */
export async function backupDatabase({
  dbPath,
  dir,
  retention = 7,
  prefix = 'bot',
  now = Date.now(),
}) {
  if (!existsSync(dbPath)) {
    throw new Error(`Database not found: ${dbPath}`);
  }

  mkdirSync(dir, { recursive: true });

  const stamp = new Date(now).toISOString().replace(/[:.]/g, '-');
  const dest = join(dir, `${prefix}-${stamp}.db`);

  const source = new Database(dbPath, { readonly: true });
  try {
    // Online backup API: safe while the bot is running and WAL is active.
    await source.backup(dest);
  } catch (err) {
    try {
      if (existsSync(dest)) unlinkSync(dest);
    } catch {
      /* half-written file could not be removed */
    }
    throw err;
  } finally {
    source.close();
  }

  // A backup that cannot be opened is not a backup.
  // The copy inherits WAL from the source; switch it to DELETE so the backup
  // is a single self-contained file (no -wal/-shm sidecars left behind).
  const copy = new Database(dest);
  try {
    copy.pragma('journal_mode = DELETE');
    const integrity = copy.pragma('integrity_check', { simple: true });
    if (integrity !== 'ok') {
      throw new Error(`Backup integrity check failed: ${integrity}`);
    }
  } catch (err) {
    try {
      if (existsSync(dest)) unlinkSync(dest);
    } catch {
      /* ignore */
    }
    throw err;
  } finally {
    copy.close();
  }

  pruneOldBackups(dir, prefix, retention);

  return dest;
}

/**
 * Deletes the oldest backups until only `retention` files remain.
 * @param {string} dir - Backup directory
 * @param {string} prefix - File name prefix
 * @param {number} retention - Number of files to keep
 * @returns {void}
 */
function pruneOldBackups(dir, prefix, retention) {
  const files = readdirSync(dir)
    .filter((file) => file.startsWith(`${prefix}-`) && file.endsWith('.db'))
    .sort();

  while (files.length > retention) {
    unlinkSync(join(dir, files.shift()));
  }
}
