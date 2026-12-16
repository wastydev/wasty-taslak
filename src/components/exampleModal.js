/**
 * @file src/components/exampleModal.js
 * @description Minimal, working modal component. Copy this file to start a
 * new modal handler: export `kind`, `customId` and `execute`.
 */

import { info, field } from '../utils/embedBuilder.js';

/** Registry this component belongs to */
export const kind = 'modal';

/** customId matched by the component router (exact or prefix) */
export const customId = 'example:modal';

/**
 * Replies with the submitted text input.
 * @param {import('discord.js').ModalSubmitInteraction} interaction
 * @returns {Promise<void>}
 */
export async function execute(interaction) {
  let message = '—';
  try {
    message = interaction.fields?.getTextInputValue('message') || '—';
  } catch {
    // Missing modal field: fall back to the safe placeholder
  }

  const embed = info('📝 Form Alındı', 'Gönderdiğin metin:', {
    fields: [field('💬 Mesajın', message)],
  });
  await interaction.reply({ embeds: [embed], ephemeral: true });
}
