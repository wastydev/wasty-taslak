/**
 * @file src/utils/doctor.js
 * @description Pure configuration and database health checks used by
 * `npm run doctor`. Kept free of src/config/config.js because that module
 * calls process.exit() on missing env values; the doctor must report them.
 */

import { existsSync } from 'node:fs';
import Database from 'better-sqlite3';
import { MIGRATION_NAMES } from '../database/migrate.js';
import { resolveDeployTarget } from './deployTarget.js';

/** Discord snowflake format (17-20 digits). */
const SNOWFLAKE_PATTERN = /^\d{17,20}$/;

/** Placeholder shipped in .env.example. */
const TOKEN_PLACEHOLDER = 'your_bot_token_here';

/**
 * @param {'ok'|'warn'|'error'} status
 * @param {string} name
 * @param {string} detail
 * @returns {{status: 'ok'|'warn'|'error', name: string, detail: string}}
 */
function check(status, name, detail) {
  return { status, name, detail };
}

/**
 * Runs environment and SQLite checks without side effects.
 * @param {object} [options]
 * @param {Record<string, string|undefined>} [options.env=process.env]
 * @param {string} [options.dbPath] - SQLite file to inspect (skipped when absent)
 * @returns {{checks: Array<{status: 'ok'|'warn'|'error', name: string, detail: string}>, exitCode: 0|1}}
 */
export function runDoctor({ env = process.env, dbPath } = {}) {
  const checks = [];

  const token = String(env.DISCORD_TOKEN ?? '').trim();
  if (!token) {
    checks.push(check('error', 'DISCORD_TOKEN', 'missing'));
  } else if (token.includes(TOKEN_PLACEHOLDER)) {
    checks.push(check('error', 'DISCORD_TOKEN', 'still contains the .env.example placeholder'));
  } else {
    checks.push(check('ok', 'DISCORD_TOKEN', 'set'));
  }

  const clientId = String(env.CLIENT_ID ?? '').trim();
  if (!clientId) {
    checks.push(check('error', 'CLIENT_ID', 'missing'));
  } else if (!SNOWFLAKE_PATTERN.test(clientId)) {
    checks.push(check('error', 'CLIENT_ID', 'expected a 17-20 digit snowflake'));
  } else {
    checks.push(check('ok', 'CLIENT_ID', clientId));
  }

  const nodeEnv = String(env.NODE_ENV ?? 'development').trim() || 'development';
  const isDev = nodeEnv !== 'production';
  checks.push(check('ok', 'NODE_ENV', nodeEnv));

  const devGuildId = String(env.DEV_GUILD_ID ?? '').trim() || null;
  if (devGuildId && !SNOWFLAKE_PATTERN.test(devGuildId)) {
    checks.push(check('warn', 'DEV_GUILD_ID', 'expected a 17-20 digit snowflake'));
  }

  const target = resolveDeployTarget({ isDev, devGuildId, forceGlobal: false });
  if (target.scope === 'error') {
    checks.push(
      check(
        'warn',
        'Deploy target',
        'DEV_GUILD_ID is missing in development; npm run deploy will stop',
      ),
    );
  } else if (target.scope === 'guild') {
    checks.push(check('ok', 'Deploy target', `guild ${target.guildId}`));
  } else {
    checks.push(check('ok', 'Deploy target', 'global'));
  }

  const ownerId = String(env.OWNER_ID ?? '').trim();
  if (ownerId && !SNOWFLAKE_PATTERN.test(ownerId)) {
    checks.push(check('warn', 'OWNER_ID', 'expected a 17-20 digit snowflake'));
  } else {
    checks.push(check('ok', 'OWNER_ID', ownerId ? ownerId : 'not set (optional)'));
  }

  if (!dbPath || !existsSync(dbPath)) {
    checks.push(check('warn', 'Database', 'not created yet (run the bot once)'));
  } else {
    let db;
    try {
      db = new Database(dbPath, { readonly: true, fileMustExist: true });

      const integrity = db.pragma('integrity_check', { simple: true });
      if (integrity === 'ok') {
        checks.push(check('ok', 'Database integrity', 'ok'));
      } else {
        checks.push(check('error', 'Database integrity', String(integrity)));
      }

      let applied = null;
      try {
        applied = db
          .prepare('SELECT name FROM migrations')
          .all()
          .map((row) => row.name);
      } catch {
        checks.push(check('warn', 'Migrations', 'migrations table not found'));
      }

      if (applied) {
        const pending = MIGRATION_NAMES.filter((name) => !applied.includes(name));
        if (pending.length === 0) {
          checks.push(
            check('ok', 'Migrations', `${applied.length}/${MIGRATION_NAMES.length} applied`),
          );
        } else {
          checks.push(check('warn', 'Migrations', `pending: ${pending.join(', ')}`));
        }
      }

      try {
        const count = db.prepare('SELECT COUNT(*) AS count FROM guild_settings').get().count;
        checks.push(check('ok', 'guild_settings', `${count} row(s)`));
      } catch {
        checks.push(check('warn', 'guild_settings', 'table not found'));
      }
    } catch (err) {
      checks.push(check('error', 'Database', err.message));
    } finally {
      db?.close();
    }
  }

  const exitCode = checks.some((c) => c.status === 'error') ? 1 : 0;
  return { checks, exitCode };
}

/**
 * Formats a doctor result into human-readable lines.
 * @param {{checks: Array<{status: string, name: string, detail: string}>}} result
 * @returns {string}
 */
export function formatReport(result) {
  const labels = { ok: '[OK]', warn: '[WARN]', error: '[ERROR]' };
  const lines = result.checks.map((c) => `${labels[c.status] ?? '[?]'} ${c.name}: ${c.detail}`);

  const errors = result.checks.filter((c) => c.status === 'error').length;
  const warnings = result.checks.filter((c) => c.status === 'warn').length;
  lines.push('', `Result: ${errors} error(s), ${warnings} warning(s)`);

  return lines.join('\n');
}
