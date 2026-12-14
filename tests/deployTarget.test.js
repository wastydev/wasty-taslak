/**
 * @file tests/deployTarget.test.js
 * @description Deploy scope must never fall back to global silently in
 * development. A missing DEV_GUILD_ID is a configuration error unless the
 * caller explicitly asks for a global deploy.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveDeployTarget } from '../src/utils/deployTarget.js';

test('development with DEV_GUILD_ID targets that guild', () => {
  assert.deepEqual(
    resolveDeployTarget({ isDev: true, devGuildId: '123456789012345678', forceGlobal: false }),
    { scope: 'guild', guildId: '123456789012345678' },
  );
});

test('production targets global', () => {
  assert.deepEqual(
    resolveDeployTarget({ isDev: false, devGuildId: '123456789012345678', forceGlobal: false }),
    { scope: 'global' },
  );
});

test('development without DEV_GUILD_ID is a configuration error', () => {
  assert.deepEqual(resolveDeployTarget({ isDev: true, devGuildId: null, forceGlobal: false }), {
    scope: 'error',
    reason: 'missing-dev-guild-id',
  });
});

test('--global forces global even in development', () => {
  assert.deepEqual(
    resolveDeployTarget({ isDev: true, devGuildId: '123456789012345678', forceGlobal: true }),
    { scope: 'global' },
  );
});
