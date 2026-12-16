/**
 * @file src/utils/interactionGate.js
 * @description Guild-context gate. Commands are guild-only by default so a
 * command that was written assuming a guild can never run in a DM with the
 * permission checks skipped. Opt out with `guildOnly: false`.
 */

/**
 * Returns true when the interaction must be blocked before running.
 * @param {{inGuild: boolean, guildOnly?: boolean}} options
 * @returns {boolean} true when the interaction should be rejected
 */
export function isGuildContextBlocked({ inGuild, guildOnly }) {
  // Guild interactions are always fine; only DMs need a decision.
  if (inGuild) {
    return false;
  }

  // Explicit opt-out: command declares itself DM-safe.
  return guildOnly !== false;
}
