/**
 * @file scripts/doctor.js
 * @description CLI wrapper around src/utils/doctor.js. Loads .env, checks
 * environment variables and the SQLite database, prints a report and exits
 * non-zero when an error is found.
 *
 * Usage: npm run doctor
 */

import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

import { runDoctor, formatReport } from '../src/utils/doctor.js';

dotenv.config();

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const dbPath = process.env.DB_PATH || join(projectRoot, 'data', 'bot.db');

const result = runDoctor({ env: process.env, dbPath });
console.log(formatReport(result));
process.exit(result.exitCode);
