/**
 * @file tests/components.test.js
 * @description Component loader discovers files in src/components and
 * registers them by kind and customId.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { buttons, selectMenus, modals, loadComponents } from '../src/handlers/componentHandler.js';

test('loadComponents registers the example button, select menu and modal', async () => {
  await loadComponents();

  assert.equal(buttons.has('example:hello'), true);
  assert.equal(selectMenus.has('example:select'), true);
  assert.equal(modals.has('example:modal'), true);
});

test('loadComponents registers every example handler with an execute function', async () => {
  await loadComponents();

  assert.equal(selectMenus.size, 1);
  assert.equal(modals.size, 1);
  assert.equal(typeof buttons.get('example:hello').execute, 'function');
  assert.equal(typeof selectMenus.get('example:select').execute, 'function');
  assert.equal(typeof modals.get('example:modal').execute, 'function');
});
