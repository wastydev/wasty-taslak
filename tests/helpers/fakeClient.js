/**
 * @file tests/helpers/fakeClient.js
 * @description Minimal Discord client stub for command tests.
 */

/**
 * Creates a fake client carrying the properties commands read.
 * @param {object} [input]
 * @param {number} [input.ping=42] - WebSocket ping reported by client.ws.ping
 * @returns {object} Fake client
 */
export function makeClient({ ping = 42 } = {}) {
  return {
    ws: { ping },
    user: { id: 'bot1', tag: 'Bot#0001' },
  };
}
