/**
 * @file scripts/backup-db.js
 * @description CLI wrapper around src/utils/backup.js. Creates a WAL-safe
 * copy of data/bot.db, verifies it with PRAGMA integrity_check and prunes old
 * files. Intended for cron / PM2 cron_restart, not for the bot process.
 *
 * Usage: npm run backup
 */

import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { backupDatabase } from '../src/utils/backup.js';

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const dbPath = process.env.DB_PATH || join(projectRoot, 'data', 'bot.db');
const dir = process.env.BACKUP_DIR || join(projectRoot, 'backups');
const retention = Number(process.env.BACKUP_RETENTION || 7);

try {
  const dest = await backupDatabase({ dbPath, dir, retention });
  console.log(`Backup created: ${dest}`);
  process.exit(0);
} catch (err) {
  console.error(`Backup failed: ${err.message}`);
  process.exit(1);
}
