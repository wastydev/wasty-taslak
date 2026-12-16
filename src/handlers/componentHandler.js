/**
 * @file src/handlers/componentHandler.js
 * @description Modular handlers for Buttons, Select Menus, and Modals with
 * customId prefix routing. Future interactive components work out of the box.
 */

import { Collection } from 'discord.js';
import { readdirSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { warn } from '../utils/logger.js';

/**
 * Registry for button handlers keyed by customId.
 * @type {Collection<string, Object>}
 */
export const buttons = new Collection();

/**
 * Registry for select menu handlers keyed by customId.
 * @type {Collection<string, Object>}
 */
export const selectMenus = new Collection();

/**
 * Registry for modal handlers keyed by customId.
 * @type {Collection<string, Object>}
 */
export const modals = new Collection();

/**
 * Registers a button handler.
 * @param {string} customId - The customId to match (exact match)
 * @param {Object} handler - Handler object with an execute method
 * @returns {void}
 */
export function registerButton(customId, handler) {
  buttons.set(customId, handler);
}

/**
 * Registers a select menu handler.
 * @param {string} customId - The customId to match (exact match)
 * @param {Object} handler - Handler object with an execute method
 * @returns {void}
 */
export function registerSelectMenu(customId, handler) {
  selectMenus.set(customId, handler);
}

/**
 * Registers a modal handler.
 * @param {string} customId - The customId to match (exact match)
 * @param {Object} handler - Handler object with an execute method
 * @returns {void}
 */
export function registerModal(customId, handler) {
  modals.set(customId, handler);
}

/**
 * Resolves a handler by customId using prefix matching.
 * Falls back to exact match if no prefix match is found.
 * @param {Collection} registry - The handler collection to search
 * @param {string} customId - The customId to resolve
 * @returns {Object|null} The matching handler or null
 */
export function resolveHandler(registry, customId) {
  // Try exact match first
  if (registry.has(customId)) {
    return registry.get(customId);
  }

  // Try prefix match (e.g., "button:settings" matches "button:")
  for (const [id, handler] of registry.entries()) {
    if (customId.startsWith(id)) {
      return handler;
    }
  }

  return null;
}

/** Directory scanned by loadComponents(), resolved relative to this file */
const COMPONENTS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'components');

/** Maps an exported `kind` to its registry */
const KIND_REGISTRIES = {
  button: buttons,
  selectMenu: selectMenus,
  modal: modals,
};

/**
 * Recursively loads component modules from src/components and registers each
 * one by its exported `kind` and `customId`. A module must export
 * `kind`, `customId` and an `execute(interaction, client)` function.
 * @param {string} [dir=COMPONENTS_DIR] - Directory to scan
 * @returns {Promise<number>} Number of registered components
 */
export async function loadComponents(dir = COMPONENTS_DIR) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    // No components directory yet: nothing to load.
    return 0;
  }

  let registered = 0;

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);

    if (entry.isDirectory()) {
      registered += await loadComponents(fullPath);
      continue;
    }

    if (extname(entry.name) !== '.js') {
      continue;
    }

    const module = await import(pathToFileURL(fullPath).href);
    const registry = KIND_REGISTRIES[module.kind];

    if (!registry) {
      warn(`Component skipped (unknown kind "${module.kind}"): ${entry.name}`, 'COMPONENT');
      continue;
    }

    if (typeof module.customId !== 'string' || typeof module.execute !== 'function') {
      warn(`Component skipped (missing customId/execute): ${entry.name}`, 'COMPONENT');
      continue;
    }

    registry.set(module.customId, { customId: module.customId, execute: module.execute });
    registered += 1;
  }

  return registered;
}
