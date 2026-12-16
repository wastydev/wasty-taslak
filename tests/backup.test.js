/**
 * @file tests/backup.test.js
 * @description WAL-safe SQLite backup helper: copies data and enforces retention.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';

import { backupDatabase } from '../src/utils/backup.js';

function makeDb(dir) {
  const dbPath = join(dir, 'source.db');
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.exec('CREATE TABLE t (id INTEGER PRIMARY KEY, v TEXT)');
  db.prepare('INSERT INTO t (v) VALUES (?)').run('hello');
  db.close();
  return dbPath;
}

test('backupDatabase copies committed rows to a new file', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'boilerplate-backup-'));
  try {
    const dbPath = makeDb(dir);
    const dest = await backupDatabase({ dbPath, dir: join(dir, 'backups') });

    const copy = new Database(dest, { readonly: true });
    const row = copy.prepare('SELECT v FROM t').get();
    copy.close();

    assert.equal(row.v, 'hello');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('backupDatabase keeps only the newest `retention` files', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'boilerplate-retention-'));
  try {
    const dbPath = makeDb(dir);
    const backupsDir = join(dir, 'backups');

    await backupDatabase({ dbPath, dir: backupsDir, retention: 1, now: 1000 });
    await backupDatabase({ dbPath, dir: backupsDir, retention: 1, now: 2000 });

    assert.equal(readdirSync(backupsDir).length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
