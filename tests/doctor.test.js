/**
 * @file tests/doctor.test.js
 * @description `npm run doctor` checks: environment validation, deploy scope,
 * SQLite integrity, migration state and guild_settings count.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { initDatabase, closeDatabase, run } from '../src/database/db.js';
import { migrate, MIGRATION_NAMES } from '../src/database/migrate.js';
import { setGuildSetting } from '../src/database/guildSettings.js';
import { runDoctor, formatReport } from '../src/utils/doctor.js';

const VALID_ENV = {
  DISCORD_TOKEN: 'real-token-value',
  CLIENT_ID: '123456789012345678',
  DEV_GUILD_ID: '987654321098765432',
};

function checkNamed(result, name) {
  return result.checks.find((c) => c.name === name);
}

test('doctor: valid env without a database passes with a warning', () => {
  const dir = mkdtempSync(join(tmpdir(), 'boilerplate-doctor-'));
  try {
    const result = runDoctor({ env: VALID_ENV, dbPath: join(dir, 'missing.db') });

    assert.equal(result.exitCode, 0);
    assert.equal(
      result.checks.some((c) => c.status === 'error'),
      false,
    );
    assert.equal(checkNamed(result, 'Deploy target').detail, 'guild 987654321098765432');
    assert.equal(checkNamed(result, 'Database').status, 'warn');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('doctor: missing, placeholder or malformed env values fail', () => {
  const result = runDoctor({ env: {}, dbPath: undefined });
  assert.equal(result.exitCode, 1);
  assert.equal(checkNamed(result, 'DISCORD_TOKEN').status, 'error');
  assert.equal(checkNamed(result, 'CLIENT_ID').status, 'error');
  assert.equal(checkNamed(result, 'Deploy target').status, 'warn');

  const bad = runDoctor({
    env: { DISCORD_TOKEN: 'your_bot_token_here', CLIENT_ID: 'abc', NODE_ENV: 'production' },
    dbPath: undefined,
  });
  assert.equal(bad.exitCode, 1);
  assert.match(checkNamed(bad, 'DISCORD_TOKEN').detail, /placeholder/);
  assert.match(checkNamed(bad, 'CLIENT_ID').detail, /snowflake/);
  assert.equal(checkNamed(bad, 'Deploy target').detail, 'global');
});

test('doctor: corrupted database file is reported as an error', () => {
  const dir = mkdtempSync(join(tmpdir(), 'boilerplate-doctor-bad-'));
  try {
    const dbPath = join(dir, 'broken.db');
    writeFileSync(dbPath, 'this is not a sqlite database');

    const result = runDoctor({ env: VALID_ENV, dbPath });
    assert.equal(result.exitCode, 1);
    assert.equal(checkNamed(result, 'Database').status, 'error');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('doctor: migrated database reports integrity, schema and settings', () => {
  const dir = mkdtempSync(join(tmpdir(), 'boilerplate-doctor-ok-'));
  try {
    const dbPath = join(dir, 'bot.db');
    initDatabase(dbPath);
    migrate();
    setGuildSetting('guild1', 'prefix', '!');
    closeDatabase();

    const result = runDoctor({ env: VALID_ENV, dbPath });
    assert.equal(result.exitCode, 0);
    assert.equal(checkNamed(result, 'Database integrity').status, 'ok');
    assert.equal(
      checkNamed(result, 'Migrations').detail,
      `${MIGRATION_NAMES.length}/${MIGRATION_NAMES.length} applied`,
    );
    assert.equal(checkNamed(result, 'guild_settings').detail, '1 row(s)');
  } finally {
    closeDatabase();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('doctor: pending migration is reported as a warning', () => {
  const dir = mkdtempSync(join(tmpdir(), 'boilerplate-doctor-pending-'));
  try {
    const dbPath = join(dir, 'bot.db');
    initDatabase(dbPath);
    migrate();
    run('DELETE FROM migrations WHERE name = ?', [MIGRATION_NAMES.at(-1)]);
    closeDatabase();

    const result = runDoctor({ env: VALID_ENV, dbPath });
    assert.equal(result.exitCode, 0);
    const migrations = checkNamed(result, 'Migrations');
    assert.equal(migrations.status, 'warn');
    assert.match(migrations.detail, new RegExp(MIGRATION_NAMES.at(-1)));
  } finally {
    closeDatabase();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('doctor: formatReport renders status lines and a summary', () => {
  const report = formatReport({
    checks: [
      { status: 'ok', name: 'DISCORD_TOKEN', detail: 'set' },
      { status: 'warn', name: 'Database', detail: 'missing' },
      { status: 'error', name: 'CLIENT_ID', detail: 'missing' },
    ],
    exitCode: 1,
  });

  assert.match(report, /\[OK\] DISCORD_TOKEN: set/);
  assert.match(report, /\[WARN\] Database: missing/);
  assert.match(report, /\[ERROR\] CLIENT_ID: missing/);
  assert.match(report, /1 error\(s\), 1 warning\(s\)/);
});
