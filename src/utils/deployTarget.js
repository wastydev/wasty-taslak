/**
 * @file src/utils/deployTarget.js
 * @description Pure deploy-scope resolver. Kept separate from the REST
 * script so the dangerous "development silently deploys globally" path is
 * unit-tested.
 */

/**
 * Decides where slash commands should be deployed.
 * @param {{isDev: boolean, devGuildId: string|null, forceGlobal: boolean}} input
 * @returns {{scope: 'guild', guildId: string}|{scope: 'global'}|{scope: 'error', reason: string}}
 */
export function resolveDeployTarget({ isDev, devGuildId, forceGlobal }) {
  if (forceGlobal || !isDev) {
    return { scope: 'global' };
  }

  if (devGuildId) {
    return { scope: 'guild', guildId: devGuildId };
  }

  return { scope: 'error', reason: 'missing-dev-guild-id' };
}
