/**
 * @file tests/settings.test.js
 * @description /settings command: list/get/set/reset over guild_settings,
 * key validation and autocomplete.
 */

import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PermissionFlagsBits } from 'discord.js';

import { initDatabase, closeDatabase, run } from '../src/database/db.js';
import { migrate } from '../src/database/migrate.js';
import { getGuildSetting, setGuildSetting } from '../src/database/guildSettings.js';
import * as settingsCmd from '../src/commands/utility/settings.js';
import { makeInteraction, embedOf, embedText } from './helpers/fakeInteraction.js';
import { BRAND } from '../src/utils/embedBuilder.js';

let dir;

before(() => {
  dir = mkdtempSync(join(tmpdir(), 'boilerplate-settings-'));
  initDatabase(join(dir, 'test.db'));
  migrate();
});

beforeEach(() => {
  run('DELETE FROM guild_settings');
});

after(() => {
  closeDatabase();
  rmSync(dir, { recursive: true, force: true });
});

function command(subcommand, strings = {}) {
  return makeInteraction({ options: { subcommand, strings } });
}

test('/settings metadata: Admin category, ManageGuild permission, guild only', () => {
  assert.equal(settingsCmd.data.name, 'settings');
  assert.equal(settingsCmd.category, 'Admin');
  assert.equal(settingsCmd.guildOnly, true);
  assert.equal(settingsCmd.devOnly, false);
  assert.ok(settingsCmd.userPermissions.includes(PermissionFlagsBits.ManageGuild));
  assert.equal(typeof settingsCmd.autocomplete, 'function');
});

test('/settings set: JSON value is parsed, plain text stays a string', async () => {
  const json = command('set', { key: 'welcome', value: '{"channelId":"123","enabled":true}' });
  await settingsCmd.execute(json, {});
  assert.equal(json.calls.replies.length, 1);
  assert.equal(json.calls.replies[0].ephemeral, true);
  const jsonEmbed = embedOf(json.calls.replies[0]);
  assert.equal(jsonEmbed.color, 0x57f287);
  assert.ok(jsonEmbed.footer.text.endsWith(BRAND));
  assert.match(jsonEmbed.footer.text, /Requested by User#0001/);
  assert.deepEqual(getGuildSetting('guild1', 'welcome'), { channelId: '123', enabled: true });

  const plain = command('set', { key: 'Prefix', value: '!' });
  await settingsCmd.execute(plain, {});
  assert.equal(getGuildSetting('guild1', 'prefix'), '!');
});

test('/settings set: rejects invalid keys, empty values and oversized values', async () => {
  const badKey = command('set', { key: 'bad key', value: '1' });
  await settingsCmd.execute(badKey, {});
  assert.equal(embedOf(badKey.calls.replies[0]).color, 0xed4245);
  assert.equal(getGuildSetting('guild1', 'bad key', null), null);

  const empty = command('set', { key: 'empty', value: '   ' });
  await settingsCmd.execute(empty, {});
  assert.equal(embedOf(empty.calls.replies[0]).color, 0xed4245);
  assert.equal(getGuildSetting('guild1', 'empty', null), null);

  const huge = command('set', { key: 'huge', value: 'x'.repeat(4001) });
  await settingsCmd.execute(huge, {});
  assert.equal(embedOf(huge.calls.replies[0]).color, 0xed4245);
  assert.equal(getGuildSetting('guild1', 'huge', null), null);
});

test('/settings set: literal "null" does not delete the setting', async () => {
  setGuildSetting('guild1', 'keep_me', 'value');
  const interaction = command('set', { key: 'keep_me', value: 'null' });
  await settingsCmd.execute(interaction, {});

  assert.equal(getGuildSetting('guild1', 'keep_me'), 'null');
});

test('/settings get + list + reset flows', async () => {
  const missing = command('get', { key: 'yok' });
  await settingsCmd.execute(missing, {});
  assert.equal(embedOf(missing.calls.replies[0]).color, 0xfee75c);
  assert.equal(embedOf(missing.calls.replies[0]).title, 'Setting Not Found');

  const emptyList = command('list');
  await settingsCmd.execute(emptyList, {});
  assert.match(embedText(emptyList.calls.replies[0]), /No settings stored/);

  setGuildSetting('guild1', 'welcome', { channelId: '123' });
  setGuildSetting('guild1', 'prefix', '!');

  const get = command('get', { key: 'welcome' });
  await settingsCmd.execute(get, {});
  const getEmbed = embedOf(get.calls.replies[0]);
  assert.ok(embedText(get.calls.replies[0]).includes('welcome'));
  assert.ok(embedText(get.calls.replies[0]).includes('channelId'));
  assert.ok(getEmbed.footer.text.endsWith(BRAND));

  const list = command('list');
  await settingsCmd.execute(list, {});
  const listEmbed = embedOf(list.calls.replies[0]);
  assert.deepEqual(
    listEmbed.fields.map((f) => f.name),
    ['prefix', 'welcome'],
  );

  const reset = command('reset', { key: 'welcome' });
  await settingsCmd.execute(reset, {});
  assert.equal(embedOf(reset.calls.replies[0]).title, 'Setting Reset');
  assert.equal(getGuildSetting('guild1', 'welcome', null), null);

  const resetMissing = command('reset', { key: 'welcome' });
  await settingsCmd.execute(resetMissing, {});
  assert.equal(embedOf(resetMissing.calls.replies[0]).title, 'Setting Not Found');
});

test('/settings autocomplete: filters stored keys by prefix', async () => {
  setGuildSetting('guild1', 'welcome_channel', '1');
  setGuildSetting('guild1', 'welcome_role', '2');
  setGuildSetting('guild1', 'prefix', '!');

  const interaction = makeInteraction({
    type: 'autocomplete',
    options: { focused: { name: 'key', value: 'welc' } },
  });
  await settingsCmd.autocomplete(interaction, {});

  assert.equal(interaction.calls.choices.length, 1);
  assert.deepEqual(
    interaction.calls.choices[0].map((c) => c.value),
    ['welcome_channel', 'welcome_role'],
  );
});
