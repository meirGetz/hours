// Shared test helpers: a tiny logger that writes every test step to tests/logs/unit.log
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'logs');
mkdirSync(dir, {recursive: true});
export const LOG_FILE = join(dir, 'unit.log');
export const tlog = (suite, msg, data) => appendFileSync(LOG_FILE, `${new Date().toISOString()} [${suite}] ${msg}${data !== undefined ? ' ' + JSON.stringify(data) : ''}\n`);
export const S = {std: 9, thu: 8.5, nsUser: {name: '', customer: '', task: ''}};
