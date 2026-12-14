/**
 * @file tests/embedBuilder.test.js
 * @description Characterization tests for the shared embed factory.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmbed, success, error, warn, info, EmbedColor } from '../src/utils/embedBuilder.js';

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
});

test('success, error, warn and info use their palette colors', () => {
  assert.equal(success('ok', 'body').toJSON().color, EmbedColor.SUCCESS);
  assert.equal(error('bad', 'body').toJSON().color, EmbedColor.ERROR);
  assert.equal(warn('careful', 'body').toJSON().color, EmbedColor.WARN);
  assert.equal(info('note', 'body').toJSON().color, EmbedColor.INFO);
});

test('options add footer and fields without dropping the default color', () => {
  const embed = success('Saved', 'All good', {
    footer: 'footer text',
    fields: [{ name: 'Field', value: 'Value', inline: true }],
  }).toJSON();

  assert.equal(embed.footer.text, 'footer text');
  assert.deepEqual(embed.fields, [{ name: 'Field', value: 'Value', inline: true }]);
  assert.equal(embed.color, EmbedColor.SUCCESS);
});
