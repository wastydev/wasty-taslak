/**
 * @file tests/stabilization.test.js
 * @description Interaction router, respond helper and command/component edge cases.
 */

import './setup.js';
import test from 'node:test';
import assert from 'node:assert/strict';

import { commands } from '../src/handlers/commandHandler.js';
import { buttons, selectMenus, modals, loadComponents } from '../src/handlers/componentHandler.js';
import * as interactionCreate from '../src/events/interaction/interactionCreate.js';
import { deferEphemeral, respond } from '../src/utils/respond.js';
import * as pingCmd from '../src/commands/utility/ping.js';
import * as helpCmd from '../src/commands/utility/help.js';
import * as exampleButton from '../src/components/exampleButton.js';
import { BRAND } from '../src/utils/embedBuilder.js';
import { makeInteraction, embedOf, embedText } from './helpers/fakeInteraction.js';
import { makeClient } from './helpers/fakeClient.js';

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
  const client = makeClient({ ping: 42 });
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

test('router: example select menü ve modal seçim/form yanıtı döner', async () => {
  await loadComponents();

  const selectInteraction = makeInteraction({
    type: 'selectMenu',
    customId: 'example:select',
    values: ['mavi'],
  });
  await interactionCreate.execute(selectInteraction, {});
  assert.equal(selectInteraction.calls.replies.length, 1);
  const selectEmbed = embedOf(selectInteraction.calls.replies[0]);
  assert.ok(selectEmbed.footer.text.endsWith(BRAND));
  assert.match(selectEmbed.description, /mavi/);

  const modalInteraction = makeInteraction({
    type: 'modal',
    customId: 'example:modal',
    fields: { message: 'geri bildirim' },
  });
  await interactionCreate.execute(modalInteraction, {});
  assert.equal(modalInteraction.calls.replies.length, 1);
  const modalEmbed = embedOf(modalInteraction.calls.replies[0]);
  assert.ok(modalEmbed.footer.text.endsWith(BRAND));
  assert.ok(embedText(modalInteraction.calls.replies[0]).includes('geri bildirim'));

  const emptyModal = makeInteraction({ type: 'modal', customId: 'example:modal', fields: {} });
  await interactionCreate.execute(emptyModal, {});
  assert.ok(embedText(emptyModal.calls.replies[0]).includes('—'));
});

test('router: bilinmeyen select menü ve modal customId’si uyarı embed’i döner', async () => {
  selectMenus.clear();
  modals.clear();

  const selectInteraction = makeInteraction({ type: 'selectMenu', customId: 'yok:select' });
  await interactionCreate.execute(selectInteraction, {});
  assert.equal(embedOf(selectInteraction.calls.replies[0]).title, 'Unknown Component');

  const modalInteraction = makeInteraction({ type: 'modal', customId: 'yok:modal' });
  await interactionCreate.execute(modalInteraction, {});
  assert.equal(embedOf(modalInteraction.calls.replies[0]).title, 'Unknown Component');
});
