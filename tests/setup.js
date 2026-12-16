/**
 * @file tests/setup.js
 * @description Sets dummy env values before modules that import src/config/config.js.
 */

process.env.DISCORD_TOKEN ||= 'dummy';
process.env.CLIENT_ID ||= '123456789012345678';
