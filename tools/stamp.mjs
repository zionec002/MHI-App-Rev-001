// Gives this build a version and writes the list of files the iPad keeps for use with no signal.
// Run "npm run stamp" after changing anything in docs/. With --check it only says whether that was done.
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, readdirSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), docs = join(root, 'docs');
const skip = new Set(['sw.js', 'version.js', '.nojekyll']);
const walk = (d, p = '') => readdirSync(join(d, p), {withFileTypes: true}).flatMap(f => f.isDirectory() ? walk(d, p + f.name + '/') : [p + f.name]);
const files = walk(docs).filter(f => !skip.has(f) && !f.endsWith('.txt')).sort();
const h = createHash('sha256');
// config.json is read fresh whenever there is signal, so changing it alone needs no new version
for (const f of files) if (f !== 'config.json') h.update(f + '\0').update(readFileSync(join(docs, f)));
h.update(readFileSync(join(root, 'tools/sw.template.js')));
const version = h.digest('hex').slice(0, 10);
const sw = readFileSync(join(root, 'tools/sw.template.js'), 'utf8').replace("'__VERSION__'", JSON.stringify(version)).replace('__FILES__', JSON.stringify([...files, 'version.js'].sort(), null, 1));
const vj = `window.MHIVERSION = ${JSON.stringify(version)};\n`;
const same = (f, s) => existsSync(join(docs, f)) && readFileSync(join(docs, f), 'utf8') === s;
if (process.argv.includes('--check')) {
  if (!same('sw.js', sw) || !same('version.js', vj)) { console.error('docs/ changed since the last stamp. Run: npm run stamp'); process.exit(1) }
  console.log('Version ' + version + ' is up to date.');
} else { writeFileSync(join(docs, 'sw.js'), sw); writeFileSync(join(docs, 'version.js'), vj); console.log('Stamped version ' + version + ', ' + files.length + ' files.') }
