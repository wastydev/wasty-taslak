/**
 * @file tests/components.test.js
 * @description Component loader discovers files in src/components and
 * registers them by kind and customId.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { buttons, selectMenus, modals, loadComponents } from '../src/handlers/componentHandler.js';

test('loadComponents registers the example button', async () => {
  await loadComponents();

  assert.equal(buttons.has('example:hello'), true);
  const handler = buttons.get('example:hello');
  assert.equal(typeof handler.execute, 'function');
});

test('loadComponents leaves other registries untouched', async () => {
  await loadComponents();

  assert.equal(selectMenus.size, 0);
  assert.equal(modals.size, 0);
});
