/**
 * @file tests/helpers/fakeInteraction.js
 * @description Shared interaction test double for commands, autocomplete and
 * components. Records every reply channel so tests can assert real payloads.
 */

let seq = 0;

/**
 * Creates a fake interaction that mimics the discord.js methods used by the
 * router and commands.
 * @param {object} [input]
 * @param {'command'|'autocomplete'|'button'|'selectMenu'|'modal'} [input.type='command']
 * @param {string} [input.commandName='']
 * @param {string} [input.customId='']
 * @param {string} [input.userId='user1']
 * @param {string} [input.username='User']
 * @param {string} [input.tag='User#0001']
 * @param {string} [input.guildId='guild1']
 * @param {object} [input.options] - subcommand, strings, integers, users, focused
 * @param {string[]} [input.values] - Selected values for string select menus
 * @param {Record<string, string>} [input.fields] - Modal text inputs
 * @param {(permission: string) => boolean} [input.hasPermission]
 * @returns {object} Fake interaction with a `calls` recorder
 */
export function makeInteraction({
  type = 'command',
  commandName = '',
  customId = '',
  userId = 'user1',
  username = 'User',
  tag = 'User#0001',
  guildId = 'guild1',
  options = {},
  values = [],
  fields = {},
  hasPermission = () => true,
} = {}) {
  const calls = { replies: [], updates: [], defers: [], edits: [], follows: [], choices: [] };
  const flags = { replied: false, deferred: false };

  return {
    id: `int-${++seq}`,
    commandName,
    customId,
    guildId,
    values,
    user: { id: userId, username, tag },
    member: { permissions: { has: hasPermission } },
    guild: { members: { me: { permissions: { has: () => true } } } },
    fields: {
      getTextInputValue: (name) => fields[name] ?? '',
    },
    inGuild: () => true,
    get replied() {
      return flags.replied;
    },
    set replied(value) {
      flags.replied = value;
    },
    get deferred() {
      return flags.deferred;
    },
    set deferred(value) {
      flags.deferred = value;
    },
    options: {
      getSubcommand: () => options.subcommand ?? '',
      getString: (name) => options.strings?.[name] ?? null,
      getInteger: (name) => options.integers?.[name] ?? null,
      getUser: (name) => options.users?.[name] ?? null,
      getFocused: () => options.focused ?? { name: 'command', value: '' },
    },
    async reply(payload) {
      flags.replied = true;
      calls.replies.push(payload);
      return { id: 'r' };
    },
    async deferReply(payload) {
      flags.deferred = true;
      calls.defers.push(payload);
    },
    async editReply(payload) {
      calls.edits.push(payload);
      return { id: 'e' };
    },
    async followUp(payload) {
      calls.follows.push(payload);
      return { id: 'f' };
    },
    async update(payload) {
      flags.replied = true;
      calls.updates.push(payload);
      return { id: 'u' };
    },
    async respond(choices) {
      calls.choices.push(choices);
    },
    isChatInputCommand: () => type === 'command',
    isAutocomplete: () => type === 'autocomplete',
    isButton: () => type === 'button',
    isStringSelectMenu: () => type === 'selectMenu',
    isModalSubmit: () => type === 'modal',
    calls,
  };
}

/**
 * Returns the JSON (or raw) form of an embed from a reply payload.
 * @param {object} payload
 * @param {number} [index=0]
 * @returns {object|undefined}
 */
export function embedOf(payload, index = 0) {
  const embed = payload?.embeds?.[index];
  return embed && typeof embed.toJSON === 'function' ? embed.toJSON() : embed;
}

/**
 * Flattens all visible text of an embed for assertions.
 * @param {object} payload
 * @param {number} [index=0]
 * @returns {string}
 */
export function embedText(payload, index = 0) {
  const embed = embedOf(payload, index);
  if (!embed) return '';
  return [
    embed.title,
    embed.description,
    embed.footer?.text,
    ...(embed.fields || []).flatMap((f) => [f.name, f.value]),
  ]
    .filter(Boolean)
    .join('\n');
}
