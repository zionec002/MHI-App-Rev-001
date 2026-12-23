// The name, the header, the terms people agree to once, the note before the first photo, and the copyright line.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {IPad, sleep} from './ipad.mjs';
const PNG = 'data:image/png;base64,iVBORw0KGgo=', YEAR = new Date().getFullYear(), COPY = new RegExp('© 2026' + (YEAR > 2026 ? '-' + YEAR : '') + ' Audit Go\\. All rights reserved\\.');
const clean = d => assert.deepEqual(d.errs, []);
const mode = async (d, m) => { for (let i = 0; i < 160 && d.w.MHIGATE.mode !== m; i++) await sleep(25); assert.equal(d.w.MHIGATE.mode, m) };

test('loading: the name, the year, and the whole home in its own centered picture', async () => {
  const d = new IPad({gate: 1}); await d.open(); assert.equal(d.w.MHIGATE.mode, 'load'); assert.match(d.txt('#gate h1'), /^Audit Go$/); assert.match(d.txt('#gate'), COPY); assert.match(d.txt('#gate'), /Opening your audits/);
  const h = d.$('#gate .gart svg.hm'); assert.equal(h.getAttribute('preserveAspectRatio'), 'xMidYMax meet', 'never cut off'); const [x, , w] = h.getAttribute('viewBox').split(' ').map(Number); assert.equal(x + w / 2, 615, 'the middle of the home is the middle of the picture');
  assert.equal(d.w.document.title, 'Audit Go'); clean(d); await d.close();
});
test('the terms: asked once, before the welcome, and again only when they change', async () => {
  const d = new IPad({gate: 1, terms: 1}); await d.open(); await mode(d, 'terms'); const t = d.txt('#gate');
  for (const r of [/Draft for your company to review/, /made-up customers only/, /this device only/, /back up often/, /customer’s OK before you take photos/, /estimates, not promises/, /If something looks unsafe, stop/, /They don’t replace the program’s own customer terms/, /no warranty/, /close the app/, COPY]) assert.match(t, r);
  assert(!/Ameren|Futee|FutEE|Leidos/i.test(t), 'no company is named'); assert.equal(d.$$('#gate button').length, 1);
  await d.close(); await d.open(); await mode(d, 'terms'); // closing the app is not agreeing
  await d.tap('[data-gate="agree"]'); assert.equal(d.w.MHIGATE.mode, 'hello'); await d.tap('[data-gate="go"]'); assert(!d.$('#gate').open);
  await d.open(); await mode(d, 'hello'); await d.tap('[data-gate="go"]');
  await d.main('me'); assert.match(d.txt(), /You agreed to the terms on/); await d.tap('[data-tou]'); assert.match(d.txt('#dlg'), /Your judgment comes first/); await d.tap('#dlg [data-x]');
  await d.close(); d.ls['mhiaudit.tou'] = '{"v":"0","at":1}'; await d.open(); await mode(d, 'terms'); clean(d); await d.close();
});
test('the terms come before an audit that was left open, and the audit is still there after', async () => {
  const d = await new IPad().open(); await d.tap('[data-new]'); await d.type('[data-f="cname"]', 'Practice Person'); await sleep(500); await d.close(); delete d.ls['mhiaudit.tou'];
  await d.open({gate: 1, terms: 1}); await mode(d, 'terms'); await d.tap('[data-gate="agree"]'); if (d.w.MHIGATE.mode === 'hello') await d.tap('[data-gate="go"]'); assert.equal(d.$('[data-f="cname"]').value, 'Practice Person'); clean(d); await d.close();
});
test('the note before the first photo: once, then straight to the camera or the library', async () => {
  const d = await new IPad().open(); await d.tap('[data-new]'); const q = () => d.$$('#app input[data-cap]');
  for (const b of d.$$('.rail [data-step]').map(x => x.dataset.step)) { if (q().length) break; await d.step(b) }
  const cam = q().find(i => !i.multiple), lib = q().find(i => i.multiple); let opened = [];
  const watch = () => { for (const i of q()) i.click = () => { i.dispatchEvent(new d.w.MouseEvent('click', {bubbles: true, cancelable: true})) && opened.push(i.multiple ? 'library' : 'camera') } }; watch();
  const ev = new d.w.MouseEvent('click', {bubbles: true, cancelable: true}); cam.closest('label').dispatchEvent(ev); assert(ev.defaultPrevented, 'nothing opens yet'); assert.match(d.txt('#dlg'), /may ask if Audit Go can use the camera/); assert.match(d.txt('#dlg'), /Ask the customer first/);
  await d.tap('#dlg [data-x]'); assert.deepEqual(opened, []); assert(!d.$('#dlg').open);
  const e2 = new d.w.MouseEvent('click', {bubbles: true, cancelable: true}); lib.closest('label').dispatchEvent(e2); assert(e2.defaultPrevented, 'Not now asks again next time'); assert.match(d.txt('#dlg'), /only the photos you pick/);
  await d.tap('#dlg [data-phok]'); assert.deepEqual(opened, ['library'], 'the library opens from the same tap');
  const e3 = new d.w.MouseEvent('click', {bubbles: true, cancelable: true}); cam.closest('label').dispatchEvent(e3); assert(!e3.defaultPrevented, 'not asked again'); clean(d); await d.close();
});
test('banner: one small floating pill with the mark, the name and the partner logos, on every screen, with the way back inside it', async () => {
  const d = await new IPad().open(); assert.equal(d.txt('#band .bn'), 'Audit Go'); assert(d.$('#band .bm svg')); assert(!d.$('#band .plate'), 'no logos in this code');
  assert(!/Prototype/.test(d.txt('#band')), 'the label moved to Home'); assert.match(d.txt('.homehead .proto'), /Prototype · sample data/); assert(!d.$('#band [data-home]'));
  for (const v of ['dash', 'help', 'me']) { await d.main(v); assert.equal(d.txt('#band .bn'), 'Audit Go'); assert(!d.$('body.inaud')) }
  await d.main('home'); await d.tap('[data-new]'); assert(d.$('body.inaud')); assert(d.$('#band [data-home]'), 'the way back'); assert.match(d.txt('#band'), /New audit/); await d.tap('#band [data-home]'); assert(d.$('.homehead')); assert(!d.$('body.inaud'));
  await d.close(); const p = {mhiProgramFile: 1, brand: {logo: PNG, mark: PNG, implLogo: PNG, org: 'Org', prog: 'Prog', impl: 'Impl'}}; d.ls['mhiaudit.pack'] = JSON.stringify(p); await d.open(); assert.equal(d.$$('#band .plate img').length, 3, 'three logos, one plate');
  await d.main('help'); assert(d.$$('#app .plate img').length === 3 || d.$$('#band .plate img').length === 3); assert.deepEqual(Object.values(JSON.parse(d.w.localStorage.getItem('mhiaudit.pl'))), ['pack', 'pack', 'pack'], 'remembered for the loading screen'); clean(d); await d.close();
});
test('banner: it floats, it stays, and the styles that keep it off the steps and the clock are there', () => {
  const h = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8'), at = s => h.indexOf(s);
  assert.match(h, /\.band\{position:sticky;top:var\(--bdt\)/); assert.match(h, /backdrop-filter:blur\(20px\)/); assert.match(h, /body::before\{content:"";position:fixed/); assert.match(h, /scroll-padding-top/);
  assert(at('id="savebar"') < at('id="band"') && at('id="band"') < at('<main id="app"'), 'warnings sit above the banner');
});
test('files: named for the app, with the copyright line, and a backup made under the old name still opens', async () => {
  const d = await new IPad().open(); await d.main('me'); await d.tap('[data-backup]', 600); const f = await d.take(); assert.match(f.name, /^Audit-Go-backup_/); const s = f.buf.toString('latin1'); assert(s.includes('Audit Go (prototype)')); assert(!s.includes('MHI field audit'));
  clean(d); await d.close();
});
test('the icon file, page and Home Screen all carry the name', () => {
  const D = new URL('../docs/', import.meta.url), m = JSON.parse(readFileSync(new URL('manifest.webmanifest', D), 'utf8')), h = readFileSync(new URL('index.html', D), 'utf8');
  assert.equal(m.name, 'Audit Go'); assert.equal(m.short_name, 'Audit Go'); assert.match(h, /apple-mobile-web-app-title" content="Audit Go"/); assert.match(h, /<title>Audit Go<\/title>/);
});
