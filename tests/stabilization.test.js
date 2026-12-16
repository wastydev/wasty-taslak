/**
 * @file tests/stabilization.test.js
 * @description Interaction router, respond helper and command/component edge cases.
 */

import './setup.js';
import test from 'node:test';
import assert from 'node:assert/strict';

import { commands } from '../src/handlers/commandHandler.js';
import { buttons } from '../src/handlers/componentHandler.js';
import * as interactionCreate from '../src/events/interaction/interactionCreate.js';
import { deferEphemeral, respond } from '../src/utils/respond.js';
import * as pingCmd from '../src/commands/utility/ping.js';
import * as helpCmd from '../src/commands/utility/help.js';
import * as exampleButton from '../src/components/exampleButton.js';
import { BRAND } from '../src/utils/embedBuilder.js';

let seq = 0;

function makeInteraction({
  type = 'command',
  commandName = '',
  customId = '',
  userId = 'user1',
  options = {},
} = {}) {
  const calls = { replies: [], updates: [], defers: [], edits: [], follows: [] };
  const flags = { replied: false, deferred: false };
  const interaction = {
    id: `int-${++seq}`,
    commandName,
    customId,
    user: { id: userId, username: 'User', tag: 'User#0001' },
    member: { permissions: { has: () => true } },
    guild: { members: { me: { permissions: { has: () => true } } } },
    inGuild: () => true,
    get replied() {
      return flags.replied;
    },
    set replied(v) {
      flags.replied = v;
    },
    get deferred() {
      return flags.deferred;
    },
    set deferred(v) {
      flags.deferred = v;
    },
    options: {
      getString: (name) => options.strings?.[name] ?? null,
      getFocused: () => options.focused ?? { name: 'command', value: '' },
    },
    async reply(payload) {
      flags.replied = true;
      calls.replies.push(payload);
      return { id: 'r' };
    },
    async deferReply(payload) {
      flags.deferred = true;
      calls.defers.push(payload);
    },
    async editReply(payload) {
      calls.edits.push(payload);
      return { id: 'e' };
    },
    async followUp(payload) {
      calls.follows.push(payload);
      return { id: 'f' };
    },
    async update(payload) {
      flags.replied = true;
      calls.updates.push(payload);
      return { id: 'u' };
    },
    async respond(choices) {
      calls.choices = choices;
    },
    isChatInputCommand: () => type === 'command',
    isAutocomplete: () => type === 'autocomplete',
    isButton: () => type === 'button',
    isStringSelectMenu: () => false,
    isModalSubmit: () => false,
    calls,
  };
  return interaction;
}

function embedOf(payload, index = 0) {
  const embed = payload?.embeds?.[index];
  return embed && typeof embed.toJSON === 'function' ? embed.toJSON() : embed;
}

function embedText(payload, index = 0) {
  const embed = embedOf(payload, index);
  if (!embed) return '';
  return [
    embed.title,
    embed.description,
    embed.footer?.text,
    ...(embed.fields || []).flatMap((f) => [f.name, f.value]),
  ]
    .filter(Boolean)
    .join('\n');
}

test('respond: taze etkileşimde reply, deferred’da editReply, yanıtlanmışta followUp kullanır', async () => {
  const fresh = makeInteraction();
  await respond(fresh, { content: 'x' });
  assert.equal(fresh.calls.replies.length, 1);
  assert.equal(fresh.calls.replies[0].ephemeral, true);

  const deferred = makeInteraction();
  assert.equal(await deferEphemeral(deferred), true);
  assert.equal(await deferEphemeral(deferred), false);
  await respond(deferred, { content: 'y' });
  assert.equal(deferred.calls.defers.length, 1);
  assert.equal(deferred.calls.edits.length, 1);
  assert.equal('ephemeral' in deferred.calls.edits[0], false);

  const replied = makeInteraction();
  replied.replied = true;
  await respond(replied, { content: 'z' });
  assert.equal(replied.calls.follows.length, 1);
  assert.equal(replied.calls.follows[0].ephemeral, true);
});

test('router: bilinmeyen slash komutu ephemeral uyarı embed’i ile yanıtlanır', async () => {
  commands.clear();
  const interaction = makeInteraction({ commandName: 'eski-komut' });
  await interactionCreate.execute(interaction, {});

  assert.equal(interaction.calls.replies.length, 1);
  assert.equal(interaction.calls.replies[0].ephemeral, true);
  const embed = embedOf(interaction.calls.replies[0]);
  assert.equal(embed.title, 'Unknown Command');
  assert.ok(embed.footer.text.endsWith(BRAND));
});

test('router: deferred komut hatası editReply ile hata embed’i döner', async () => {
  commands.clear();
  commands.set('patlayan', {
    data: { name: 'patlayan' },
    cooldown: 0,
    execute: async (interaction) => {
      await interaction.deferReply({ ephemeral: true });
      throw new Error('boom');
    },
  });
  const interaction = makeInteraction({ commandName: 'patlayan' });
  await interactionCreate.execute(interaction, {});

  assert.equal(interaction.calls.defers.length, 1);
  assert.equal(interaction.calls.edits.length, 1);
  assert.equal(interaction.calls.follows.length, 0);
  const embed = embedOf(interaction.calls.edits[0]);
  assert.equal(embed.title, 'Command Error');
  assert.doesNotMatch(embedText(interaction.calls.edits[0]), /boom/);
});

test('router: bilinmeyen buton ve hata veren buton handler’ı embed ile yanıtlanır', async () => {
  buttons.clear();
  const unknown = makeInteraction({ type: 'button', customId: 'yok:1' });
  await interactionCreate.execute(unknown, {});
  assert.equal(unknown.calls.replies.length, 1);
  assert.equal(embedOf(unknown.calls.replies[0]).title, 'Unknown Component');
  assert.equal(embedOf(unknown.calls.replies[0]).footer.text, BRAND);

  buttons.set('bozuk:1', {
    execute: async () => {
      throw new Error('handler patladı');
    },
  });
  const broken = makeInteraction({ type: 'button', customId: 'bozuk:1' });
  await interactionCreate.execute(broken, {});
  assert.equal(broken.calls.replies.length, 1);
  const embed = embedOf(broken.calls.replies[0]);
  assert.equal(embed.title, 'Component Error');
  assert.doesNotMatch(embedText(broken.calls.replies[0]), /handler patladı/);
});

test('/ping: marka footer’lı embed ve güvenli alanlar döner', async () => {
  const interaction = makeInteraction();
  interaction.createdTimestamp = Date.now();
  const client = { ws: { ping: 42 } };
  await pingCmd.execute(interaction, client);

  assert.equal(interaction.calls.defers.length, 1);
  assert.equal(interaction.calls.edits.length, 1);
  const embed = embedOf(interaction.calls.edits[0]);
  assert.match(embed.title, /Pong/);
  assert.match(embed.footer.text, /Requested by User#0001 • Taslak/);
  assert.ok(embed.fields.every((f) => f.value.length <= 1024));
});

test('/help: komut listesi info, bilinmeyen komut warn embed’i döner', async () => {
  commands.clear();
  commands.set('ping', { ...pingCmd });
  const overview = makeInteraction();
  await helpCmd.execute(overview, {});
  assert.equal(overview.calls.edits.length, 1);
  const overviewEmbed = embedOf(overview.calls.edits[0]);
  assert.equal(overviewEmbed.color, 0x5865f2);
  assert.match(overviewEmbed.footer.text, /• Taslak$/);
  assert.ok(overviewEmbed.fields.some((f) => f.name.includes('Utility')));

  const missing = makeInteraction({ options: { strings: { command: 'yok' } } });
  await helpCmd.execute(missing, {});
  const missingEmbed = embedOf(missing.calls.edits[0]);
  assert.equal(missingEmbed.title, 'Command Not Found');
  assert.equal(missingEmbed.color, 0xfee75c);
});

test('exampleButton: marka footer’lı embed ile yanıtlar', async () => {
  commands.clear();
  buttons.clear();
  const interaction = makeInteraction({ type: 'button', customId: 'example:hello' });
  await exampleButton.execute(interaction);
  assert.equal(interaction.calls.replies.length, 1);
  const embed = embedOf(interaction.calls.replies[0]);
  assert.ok(embed.footer.text.endsWith(BRAND));
  assert.match(embed.description, /Merhaba User/);
});
