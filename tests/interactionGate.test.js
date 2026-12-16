/**
 * @file tests/interactionGate.test.js
 * @description DM/guild context gate: guild-only commands must not run in DMs.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { isGuildContextBlocked } from '../src/utils/interactionGate.js';

test('DM interaction is blocked for a guild-only command', () => {
  assert.equal(isGuildContextBlocked({ inGuild: false }), true);
});

test('DM interaction is allowed when the command opts out of guild-only', () => {
  assert.equal(isGuildContextBlocked({ inGuild: false, guildOnly: false }), false);
});

test('guild interaction is never blocked', () => {
  assert.equal(isGuildContextBlocked({ inGuild: true }), false);
  assert.equal(isGuildContextBlocked({ inGuild: true, guildOnly: false }), false);
});
