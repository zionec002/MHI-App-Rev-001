// The files themselves: nothing from outside, everything present, hidden from search.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, readdirSync} from 'node:fs';
import {DOCS} from './ipad.mjs';
const rd = f => readFileSync(DOCS + f, 'utf8'), html = rd('index.html'), man = JSON.parse(rd('manifest.webmanifest'));

test('the page loads nothing from another site, and only relative addresses', () => {
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g), ...html.matchAll(/url\(([^)]+)\)/g)].map(m => m[1].replace(/^["']|["']$/g, ''));
  assert(refs.length > 8);
  for (const r of refs) { assert(!/^(\/|[a-z]+:)/i.test(r), r + ' is not relative'); assert(existsSync(DOCS + r), r + ' is missing') }
  for (const k of ['start_url', 'scope', 'id']) assert.equal(man[k], './');
  for (const i of man.icons) assert(existsSync(DOCS + i.src));
  const csp = html.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  assert.match(csp, /default-src 'none'/); assert.match(csp, /script-src 'self';/); assert(!/https?:/.test(csp));
  assert(!/<script>/.test(html), 'no inline script, the policy would block it'); assert(!/\son[a-z]+=/i.test(html.replace(/content="[^"]*"/g, '')));
});
test('search engines are told to stay away', () => assert.match(html, /name="robots" content="noindex/));
test('installs to the Home Screen', () => { assert.equal(man.display, 'standalone'); assert.match(html, /apple-touch-icon/); assert.match(html, /apple-mobile-web-app-capable" content="yes"/) });
test('every file the app needs is kept for no signal', () => {
  const list = JSON.parse(rd('sw.js').match(/const FILES = (\[[\s\S]*?\]);/)[1]);
  const all = (d = '') => readdirSync(DOCS + d, {withFileTypes: true}).flatMap(f => f.isDirectory() ? all(d + f.name + '/') : [d + f.name]).filter(f => !/\.txt$|^sw\.js$|^\.nojekyll$/.test(f)).sort();
  assert.deepEqual([...list].sort(), all());
});
test('no program terms, known equipment or logos in the code', () => {
  assert.match(rd('terms.js'), /practice: true/); assert.match(rd('data.js'), /const EQLIB=\[\];/); assert.match(rd('data.js'), /Sample Energy Services/);
  assert(!existsSync(DOCS + 'brand')); assert.deepEqual(readdirSync(DOCS + 'icons').filter(f => !/^(icon-|apple-touch)/.test(f)), []);
});
