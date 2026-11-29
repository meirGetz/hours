// Regenerates the offline file list and bumps the cache version in sw.js.
// Run after adding, removing or renaming a file:  node scripts/update-sw.mjs
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(import.meta.url), '..', '..');
const walk = d => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
const files = ['./', './index.html', './config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  ...['css', 'js'].flatMap(d => walk(join(root, d))).map(f => './' + relative(root, f).split('\\').join('/')).sort()];
let sw = readFileSync(join(root, 'sw.js'), 'utf8');
sw = sw.replace(/const SHELL = \[[\s\S]*?\];/, 'const SHELL = [\n  ' + files.map(f => `'${f}'`).join(',\n  ') + '\n];');
sw = sw.replace(/const CACHE = 'hours-v(\d+)';/, (m, n) => `const CACHE = 'hours-v${+n + 1}';`);
writeFileSync(join(root, 'sw.js'), sw);
console.log(`sw.js: ${files.length} files, ${sw.match(/hours-v\d+/)[0]}`);
