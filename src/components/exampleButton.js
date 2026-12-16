/**
 * @file src/components/exampleButton.js
 * @description Minimal, working button component. Copy this file to start a
 * new component: export `kind`, `customId` and `execute`.
 */

import { info } from '../utils/embedBuilder.js';

/** Registry this component belongs to */
export const kind = 'button';

/** customId matched by the component router (exact or prefix) */
export const customId = 'example:hello';

/**
 * Replies with a private greeting.
 * @param {import('discord.js').ButtonInteraction} interaction
 * @returns {Promise<void>}
 */
export async function execute(interaction) {
  const embed = info('👋 Merhaba!', `Merhaba ${interaction.user.username}! Bu bir örnek butondur.`);
  await interaction.reply({ embeds: [embed], ephemeral: true });
}
