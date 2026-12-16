/**
 * @file tests/embedBuilder.test.js
 * @description Characterization and safety tests for the shared embed factory.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BRAND,
  createEmbed,
  success,
  error,
  warn,
  info,
  EmbedColor,
  field,
  truncate,
} from '../src/utils/embedBuilder.js';

test('embed factory applies title, description and color', () => {
  const embed = createEmbed({
    title: 'Title',
    description: 'Description',
    color: EmbedColor.INFO,
  });
  const json = embed.toJSON();

  assert.equal(json.title, 'Title');
  assert.equal(json.description, 'Description');
  assert.equal(json.color, EmbedColor.INFO);
  assert.ok(json.timestamp);
  assert.equal(json.footer.text, BRAND);
});

test('success, error, warn and info use their palette colors', () => {
  assert.equal(success('ok', 'body').toJSON().color, EmbedColor.SUCCESS);
  assert.equal(error('bad', 'body').toJSON().color, EmbedColor.ERROR);
  assert.equal(warn('careful', 'body').toJSON().color, EmbedColor.WARN);
  assert.equal(info('note', 'body').toJSON().color, EmbedColor.INFO);
});

test('options add branded footer and fields without dropping the default color', () => {
  const embed = success('Saved', 'All good', {
    footer: 'footer text',
    fields: [{ name: 'Field', value: 'Value', inline: true }],
  }).toJSON();

  assert.equal(embed.footer.text, `footer text • ${BRAND}`);
  assert.deepEqual(embed.fields, [{ name: 'Field', value: 'Value', inline: true }]);
  assert.equal(embed.color, EmbedColor.SUCCESS);
});

test('embed factory truncates long values and fills empty fields safely', () => {
  const embed = createEmbed({
    title: 'T'.repeat(400),
    description: 'D'.repeat(5000),
    footer: 'F'.repeat(3000),
    fields: [{ name: 'Empty', value: '', inline: false }, field('Long', 'x'.repeat(1500), true)],
  }).toJSON();

  assert.equal(embed.title.length, 256);
  assert.equal(embed.description.length, 4096);
  assert.ok(embed.footer.text.length <= 2048);
  assert.ok(embed.footer.text.endsWith(`• ${BRAND}`));
  assert.equal(embed.fields[0].value, '—');
  assert.equal(embed.fields[1].value.length, 1024);
  assert.equal(embed.fields[1].inline, true);
});

test('helper functions enforce limits', () => {
  assert.equal(truncate('abc', 3), 'abc');
  assert.equal(truncate('abcd', 3), 'ab…');
  assert.equal(truncate(null, 5), '');
  assert.deepEqual(field('Ad', '   '), { name: 'Ad', value: '—', inline: false });
});
