// Regenerates the offline file list and bumps the cache version in sw.js, and the module preload list in index.html.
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

// index.html: ask the browser for every module at once (instead of discovering them one import at a time)
const preload = files.filter(f => f.startsWith('./js/')).map(f => `<link rel="modulepreload" href="${f.slice(2)}">`).join('\n');
let html = readFileSync(join(root, 'index.html'), 'utf8');
html = html.replace(/<!-- modulepreload:start -->[\s\S]*?<!-- modulepreload:end -->/, `<!-- modulepreload:start -->\n${preload}\n<!-- modulepreload:end -->`);
writeFileSync(join(root, 'index.html'), html);
console.log(`sw.js: ${files.length} files, ${sw.match(/hours-v\d+/)[0]}`);
