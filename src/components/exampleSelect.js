/**
 * @file src/components/exampleSelect.js
 * @description Minimal, working string select menu component. Copy this file
 * to start a new select menu handler: export `kind`, `customId` and `execute`.
 */

import { info } from '../utils/embedBuilder.js';

/** Registry this component belongs to */
export const kind = 'selectMenu';

/** customId matched by the component router (exact or prefix) */
export const customId = 'example:select';

/**
 * Replies with the selected option.
 * @param {import('discord.js').StringSelectMenuInteraction} interaction
 * @returns {Promise<void>}
 */
export async function execute(interaction) {
  const selected = interaction.values?.[0] || '—';
  const embed = info('✅ Seçim Alındı', `Seçtiğin seçenek: **${selected}**`);
  await interaction.reply({ embeds: [embed], ephemeral: true });
}
