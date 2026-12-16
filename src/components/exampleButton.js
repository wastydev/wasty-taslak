/**
 * @file src/components/exampleButton.js
 * @description Minimal, working button component. Copy this file to start a
 * new component: export `kind`, `customId` and `execute`.
 */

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
  await interaction.reply({
    content: `Merhaba ${interaction.user.username}! Bu bir örnek butondur.`,
    ephemeral: true,
  });
}
