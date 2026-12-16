/**
 * @file tests/migrate.test.js
 * @description Migration runner is idempotent: running it twice applies each
 * migration exactly once.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { initDatabase, closeDatabase, get } from '../src/database/db.js';
import { migrate } from '../src/database/migrate.js';

test('migrate applies each migration once and is safe to re-run', () => {
  const dir = mkdtempSync(join(tmpdir(), 'boilerplate-migrate-'));
  try {
    initDatabase(join(dir, 'test.db'));

    migrate();
    const first = get('SELECT COUNT(*) AS count FROM migrations').count;

    migrate();
    const second = get('SELECT COUNT(*) AS count FROM migrations').count;

    assert.equal(first, 2);
    assert.equal(second, 2);
  } finally {
    closeDatabase();
    rmSync(dir, { recursive: true, force: true });
  }
});
