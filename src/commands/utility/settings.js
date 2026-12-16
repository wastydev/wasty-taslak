/**
 * @file src/commands/utility/settings.js
 * @description /settings slash command: read and manage the per-server
 * guild_settings key-value store (list, get, set, reset).
 */

import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { success, error, warn, info, field } from '../../utils/embedBuilder.js';
import {
  getGuildSetting,
  setGuildSetting,
  getAllGuildSettings,
} from '../../database/guildSettings.js';

/** Allowed setting key format: lowercase letters, digits, _, ., :, - (max 64 chars). */
const KEY_PATTERN = /^[a-z0-9][a-z0-9_.:-]{0,63}$/;

/** Maximum stored value length accepted through the command. */
const MAX_VALUE_LENGTH = 4000;

/** Sentinel returned by getGuildSetting when a key is absent. */
const MISSING = Symbol('missing-setting');

/** Command metadata structure. */
export const data = new SlashCommandBuilder()
  .setName('settings')
  .setDescription('Read and manage per-server settings.')
  .addSubcommand((subcommand) =>
    subcommand.setName('list').setDescription('List all settings stored for this server.'),
  )
  .addSubcommand((subcommand) =>
    subcommand
      .setName('get')
      .setDescription('Show the value of a setting.')
      .addStringOption((option) =>
        option.setName('key').setDescription('Setting key').setRequired(true).setAutocomplete(true),
      ),
  )
  .addSubcommand((subcommand) =>
    subcommand
      .setName('set')
      .setDescription('Create or update a setting (valid JSON is parsed automatically).')
      .addStringOption((option) =>
        option.setName('key').setDescription('Setting key').setRequired(true).setAutocomplete(true),
      )
      .addStringOption((option) =>
        option.setName('value').setDescription('Setting value').setRequired(true),
      ),
  )
  .addSubcommand((subcommand) =>
    subcommand
      .setName('reset')
      .setDescription('Remove a setting from this server.')
      .addStringOption((option) =>
        option.setName('key').setDescription('Setting key').setRequired(true).setAutocomplete(true),
      ),
  );

/** Command cooldown in seconds */
export const cooldown = 2;

/** Command category for organization and help menus */
export const category = 'Admin';

/** Whether this command is restricted to developers only */
export const devOnly = false;

/** Commands are guild-only by default */
export const guildOnly = true;

/** Required user Discord permissions */
export const userPermissions = [PermissionFlagsBits.ManageGuild];

/** Required bot Discord permissions */
export const botPermissions = [];

function footer(interaction) {
  return `Requested by ${interaction.user.tag}`;
}

function normalizeKey(raw) {
  return String(raw ?? '')
    .trim()
    .toLowerCase();
}

function invalidKey(interaction, key) {
  return error(
    'Invalid Key',
    `\`${key || '(empty)'}\` is not a valid key. Use 1-64 characters: lowercase letters, numbers, _, ., : or -.`,
  );
}

/**
 * Autocomplete handler for the "key" option.
 * @param {import('discord.js').AutocompleteInteraction} interaction
 * @returns {Promise<void>}
 */
export async function autocomplete(interaction) {
  const focused = interaction.options.getFocused(true);
  if (focused.name !== 'key') return;

  const query = String(focused.value ?? '').toLowerCase();
  const keys = Object.keys(getAllGuildSettings(interaction.guildId)).sort();
  const choices = keys
    .filter((key) => key.startsWith(query))
    .slice(0, 25)
    .map((key) => ({ name: key, value: key }));

  await interaction.respond(choices);
}

/**
 * Executes the settings command.
 * @param {import('discord.js').ChatInputCommandInteraction} interaction
 * @returns {Promise<void>}
 */
export async function execute(interaction) {
  const subcommand = interaction.options.getSubcommand();

  if (subcommand === 'list') {
    await listSettings(interaction);
  } else if (subcommand === 'get') {
    await getSetting(interaction);
  } else if (subcommand === 'set') {
    await setSetting(interaction);
  } else if (subcommand === 'reset') {
    await resetSetting(interaction);
  }
}

async function listSettings(interaction) {
  const settings = getAllGuildSettings(interaction.guildId);
  const keys = Object.keys(settings).sort();

  if (keys.length === 0) {
    await interaction.reply({
      embeds: [
        info('Server Settings', 'No settings stored for this server yet.', {
          footer: footer(interaction),
        }),
      ],
      ephemeral: true,
    });
    return;
  }

  const fields = keys.slice(0, 25).map((key) => field(key, JSON.stringify(settings[key])));

  const suffix = keys.length > 25 ? ' Showing the first 25.' : '';
  const embed = info('Server Settings', `**${keys.length}** setting(s) stored.${suffix}`, {
    fields,
    footer: footer(interaction),
  });

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

async function getSetting(interaction) {
  const key = normalizeKey(interaction.options.getString('key'));
  if (!KEY_PATTERN.test(key)) {
    await interaction.reply({ embeds: [invalidKey(interaction, key)], ephemeral: true });
    return;
  }

  const value = getGuildSetting(interaction.guildId, key, MISSING);
  if (value === MISSING) {
    await interaction.reply({
      embeds: [
        warn('Setting Not Found', `\`${key}\` is not set for this server.`, {
          footer: footer(interaction),
        }),
      ],
      ephemeral: true,
    });
    return;
  }

  const embed = info(`Setting: ${key}`, null, {
    fields: [field('📦 Value', JSON.stringify(value, null, 2))],
    footer: footer(interaction),
  });

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

async function setSetting(interaction) {
  const key = normalizeKey(interaction.options.getString('key'));
  const raw = interaction.options.getString('value');

  if (!KEY_PATTERN.test(key)) {
    await interaction.reply({ embeds: [invalidKey(interaction, key)], ephemeral: true });
    return;
  }

  if (raw === null || raw.trim() === '') {
    await interaction.reply({
      embeds: [error('Invalid Value', 'Value cannot be empty.', { footer: footer(interaction) })],
      ephemeral: true,
    });
    return;
  }

  if (raw.length > MAX_VALUE_LENGTH) {
    await interaction.reply({
      embeds: [
        error('Invalid Value', `Value must be at most ${MAX_VALUE_LENGTH} characters.`, {
          footer: footer(interaction),
        }),
      ],
      ephemeral: true,
    });
    return;
  }

  // Parse valid JSON values; "null" is kept as text because null deletes the row
  let value;
  try {
    const parsed = JSON.parse(raw);
    value = parsed === null ? raw : parsed;
  } catch {
    value = raw;
  }

  setGuildSetting(interaction.guildId, key, value);

  const embed = success('Setting Saved', `\`${key}\` updated.`, {
    fields: [field('📦 Value', JSON.stringify(value, null, 2))],
    footer: footer(interaction),
  });
  await interaction.reply({ embeds: [embed], ephemeral: true });
}

async function resetSetting(interaction) {
  const key = normalizeKey(interaction.options.getString('key'));
  if (!KEY_PATTERN.test(key)) {
    await interaction.reply({ embeds: [invalidKey(interaction, key)], ephemeral: true });
    return;
  }

  const existing = getGuildSetting(interaction.guildId, key, MISSING);
  if (existing === MISSING) {
    await interaction.reply({
      embeds: [
        warn('Setting Not Found', `\`${key}\` is not set for this server.`, {
          footer: footer(interaction),
        }),
      ],
      ephemeral: true,
    });
    return;
  }

  setGuildSetting(interaction.guildId, key, null);

  const embed = success('Setting Reset', `\`${key}\` was removed.`, {
    footer: footer(interaction),
  });
  await interaction.reply({ embeds: [embed], ephemeral: true });
}
