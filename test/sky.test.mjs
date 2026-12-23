// Logos on white, the night and day sky, light or dark asked once, the foot of the screens, and the ring around buttons.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {deflateSync, inflateSync, crc32} from 'node:zlib';
import {IPad, sleep} from './ipad.mjs';
const clean = d => assert.deepEqual(d.errs, []), YEAR = new Date().getFullYear(), COPY = new RegExp('© 2026' + (YEAR > 2026 ? '-' + YEAR : '') + ' Audit Go\\. All rights reserved\\.');
const mode = async (d, m) => { for (let i = 0; i < 320 && d.w.MHIGATE.mode !== m; i++) await sleep(25); assert.equal(d.w.MHIGATE.mode, m) };
const chunk = (t, b) => { const o = Buffer.alloc(b.length + 12); o.writeUInt32BE(b.length); o.write(t, 4, 'latin1'); b.copy(o, 8); o.writeUInt32BE(crc32(o.subarray(4, b.length + 8)) >>> 0, b.length + 8); return o };
// a made-up picture: px(x, y) gives red, green, blue, clear. f is the line filter to use
const png = (w, h, px, f = 0) => { const raw = Buffer.alloc((w * 4 + 1) * h), at = (x, y) => x < 0 || y < 0 ? [0, 0, 0, 0] : px(x, y); for (let y = 0; y < h; y++) { const t = f < 0 ? y % 5 : f; raw[y * (w * 4 + 1)] = t; for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) { const v = at(x, y)[k], a = at(x - 1, y)[k], b = at(x, y - 1)[k], c = at(x - 1, y - 1)[k], p = a + b - c, [A, B, C] = [a, b, c].map(z => Math.abs(p - z)), e = [0, a, b, a + b >> 1, A <= B && A <= C ? a : B <= C ? b : c][t]; raw[y * (w * 4 + 1) + 1 + x * 4 + k] = v - e & 255 } } const hd = Buffer.alloc(13); hd.writeUInt32BE(w); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 6; return 'data:image/png;base64,' + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]).toString('base64') };
const read = u => { const b = Buffer.from(u.split(',')[1], 'base64'); assert.equal(b[25], 2, 'three colors and nothing clear'); let p = 8; const id = []; while (p < b.length) { const n = b.readUInt32BE(p); assert.equal(b.readUInt32BE(p + 8 + n), crc32(b.subarray(p + 4, p + 8 + n)) >>> 0); if (b.toString('latin1', p + 4, p + 8) === 'IDAT') id.push(b.subarray(p + 8, p + 8 + n)); p += n + 12 } const w = b.readUInt32BE(16), r = inflateSync(Buffer.concat(id)); return (x, y) => [...r.subarray(y * (w * 3 + 1) + 1 + x * 3).subarray(0, 3)] };
// black letters on nothing, soft edges, a little green: like a partner's logo
const LOGO = (x, y) => x < 3 ? [0, 0, 0, 0] : x < 6 ? [0, 0, 0, 255] : x < 8 ? [0, 0, 0, 128] : [65, 150, 57, y % 2 ? 255 : 60], SOLID = () => [38, 55, 138, 255];
const tools = {before: w => Object.assign(w, {CompressionStream, DecompressionStream, Uint8Array})};
const pack = (a, b) => JSON.stringify({mhiProgramFile: 1, brand: {logo: a, mark: b, implLogo: b, org: 'O', prog: 'P', impl: 'I'}});

test('a logo with a clear background is shown on white, with its own colors unchanged', async () => {
  const d = await new IPad(tools).open(), W = d.w.MHIWHITE;
  for (const f of [0, 1, 2, 3, 4, -1]) { const at = read(await W.p(png(12, 10, LOGO, f))); assert.deepEqual(at(0, 0), [255, 255, 255], 'clear becomes white, not black'); assert.deepEqual(at(4, 7), [0, 0, 0], 'black letters stay black'); assert.deepEqual(at(9, 3), [65, 150, 57]); assert.deepEqual(at(6, 2), [127, 127, 127]); assert.deepEqual(at(10, 4), [65, 150, 57].map(c => Math.round((c * 60 + 255 * 195) / 255))) }
  const s = png(5, 5, SOLID); assert.equal(await W.p(s), s, 'a solid picture is left as it is'); for (const x of ['data:image/png;base64,iVBORw0KGgo=', 'data:image/jpeg;base64,/9j/', 'brand/a.png', '']) assert.equal(await W.p(x), x);
  clean(d); await d.close();
});
test('the logo already on the iPad is fixed everywhere, with nothing to load again', async () => {
  const a = png(12, 10, LOGO), b = png(6, 6, SOLID), d = new IPad({...tools, gate: 1}); d.ls['mhiaudit.pack'] = pack(a, b); d.ls['mhiaudit.pl'] = '{"logo":"pack","mark":"pack","implLogo":"pack"}';
  const src = s => d.$$(s + ' .plate img').map(i => i.getAttribute('src'));
  for (let n = 0; n < 2; n++) { await d.open(); await mode(d, 'hello'); for (const p of ['#gate', '#band']) { const x = src(p); assert.equal(x.length, 3, p); assert(!x.includes(a), 'never the clear one'); assert.deepEqual(read(x[0])(0, 0), [255, 255, 255]); assert.deepEqual(x.slice(1), [b, b]) } }
  assert.equal(JSON.parse(d.w.localStorage.getItem('mhiaudit.pack')).brand.logo, a, 'the program file is untouched');
  await d.open(); assert.equal(d.w.MHIGATE.mode, 'load'); assert.equal(src('#gate').length, 3, 'on the loading screen from the start'); clean(d); await d.close();
});
test('loading: the sky goes from night to day, and nobody waits for it', async () => {
  const d = new IPad({gate: 1}), html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8'); assert.match(html, /id="gate"[^>]*data-sky="night"/); assert.match(html, /#gate\.g-load\{--sd:3s\}/); await d.open(); const g = d.$('#gate'), T = d.w.MHIGATE.T; assert(T.min >= T.hold + 3000, 'the sky finishes before the next screen'); assert.equal(d.w.MHIGATE.mode, 'load'); await sleep(T.hold + 60); assert.equal(g.dataset.sky, 'day'); assert.equal(d.w.MHIGATE.mode, 'load'); assert.equal(d.$$('#gate .gart .sc.n svg').length, 2); assert.equal(d.$$('#gate .gart .sc.d svg').length, 2); assert(d.$('.gart.turn'));
  const art = d.$('#gate .gart'); await d.tap('#gate h1'); assert.equal(d.w.MHIGATE.mode, 'hello', 'a tap goes straight on'); assert.equal(d.$('#gate .gart'), art, 'the same picture carries on'); assert.match(d.txt('#gate .gsub'), /one section at a time/);
  await d.tap('[data-gate="go"]'); clean(d); await d.close();
  // dark: day, then the sun goes down again on the welcome
  d.ls['mhiaudit.look'] = '"dark"'; await d.open(); await sleep(560); assert.equal(d.$('#gate').dataset.sky, 'day'); const t0 = Date.now(); await mode(d, 'hello'); assert(Date.now() - t0 > 2500, 'the whole sky change is shown'); assert.equal(d.$('#gate').dataset.sky, 'night'); clean(d); await d.close();
  // an iPad set to reduce motion: no change of sky, and a shorter wait
  const r = new IPad({gate: 1, before: w => { w.matchMedia = q => ({matches: /reduce/.test(q), addEventListener() {}}) }}); r.ls['mhiaudit.look'] = '"dark"'; await r.open(); assert.equal(r.$('#gate').dataset.sky, 'night'); assert(!r.$('.gart.turn')); await sleep(450); assert.equal(r.w.MHIGATE.mode, 'hello'); clean(r); await r.close();
});
test('light or dark: asked once after the terms, shown at once, and kept', async () => {
  const d = new IPad({gate: 1, terms: 1, look: 1}); await d.open(); await mode(d, 'terms'); await d.tap('[data-gate="agree"]'); assert.equal(d.w.MHIGATE.mode, 'look'); assert.match(d.txt('#gate'), /Light or dark\?/); assert.match(d.txt('#gate'), /asked once/);
  const on = () => d.$$('.glook [aria-pressed="true"]').map(b => b.textContent), root = d.w.document.documentElement; assert.deepEqual(on(), ['Match the iPad']);
  await d.tap('[data-gate="lk-dark"]'); assert.equal(root.dataset.look, 'dark'); assert.equal(d.$('#gate').dataset.sky, 'night'); assert.deepEqual(on(), ['Dark']); await d.tap('[data-gate="lk-light"]'); assert.equal(d.$('#gate').dataset.sky, 'day'); await d.tap('[data-gate="lk-auto"]'); assert.equal(root.dataset.look, undefined);
  await d.tap('[data-gate="lk-dark"]'); await d.open(); await mode(d, 'look'); assert.deepEqual(on(), ['Dark'], 'closing the app is not answering, and the pick is kept'); await d.tap('[data-gate="lookok"]'); assert.equal(d.w.MHIGATE.mode, 'hello'); await d.tap('[data-gate="go"]'); assert.equal(root.dataset.look ?? 'dark', 'dark');
  await d.open(); await mode(d, 'hello'); await d.tap('[data-gate="go"]'); await d.main('me'); assert.equal(d.$('button[data-look="dark"]').getAttribute('aria-pressed'), 'true'); clean(d); await d.close();
});
test('switching in Settings: the sky passes over once, a tap ends it, and no motion means no sky', async () => {
  const d = await new IPad().open(), root = d.w.document.documentElement, flip = () => d.$('#flip'); await d.main('me');
  await d.tap('.setc [data-look="dark"]'); assert(flip()); assert.equal(flip().dataset.sky, 'night'); assert.equal(d.$('.setc [data-look="dark"]').getAttribute('aria-pressed'), 'true'); await sleep(450); assert.equal(root.dataset.look, 'dark'); await sleep(1700); assert(flip(), 'slow enough to watch'); await sleep(1000); assert(!flip(), 'gone by itself');
  await d.tap('.setc [data-look="light"]'); assert.equal(flip().dataset.sky, 'day'); await d.tap(flip()); assert(!flip()); assert.equal(root.dataset.look, 'light', 'a tap finishes it'); await d.tap('.setc [data-look=""]'); assert(!flip(), 'nothing to show when it looks the same'); assert.equal(root.dataset.look, undefined);
  d.w.matchMedia = q => ({matches: /reduce/.test(q), addEventListener() {}}); await d.tap('.setc [data-look="dark"]'); assert(!flip()); assert.equal(root.dataset.look, 'dark'); clean(d); await d.close();
});
test('the foot: a Powered by badge and the full copyright line, centered under each main screen, not in an audit', async () => {
  const d = await new IPad().open(), html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8'), gate = readFileSync(new URL('../docs/gate.js', import.meta.url), 'utf8');
  for (const v of ['home', 'dash', 'help', 'me']) { await d.main(v); assert.match(d.txt('#foot'), COPY); assert.equal(d.txt('#foot .pwr'), 'Powered by Audit Go'); assert.equal(d.$$('#app').filter(x => COPY.test(x.textContent)).length, 0, 'said once') }
  assert.match(html, /body\.front #foot\{display:block;text-align:center/); assert.match(html, /#foot\{display:none\}/); assert.equal(gate.split("by:'").length, 2, 'the name is set in one place'); clean(d); await d.close();
});
test('the ring around a button waits for a keyboard', async () => {
  const html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8'); assert.match(html, /html:not\(\[data-kb\]\) #gate button:focus\{outline:0\}/);
  const d = new IPad({gate: 1}); await d.open(); await mode(d, 'hello'); const r = d.w.document.documentElement; assert(!('kb' in r.dataset)); d.w.document.dispatchEvent(new d.w.KeyboardEvent('keydown', {key: 'Tab', bubbles: true})); assert('kb' in r.dataset); d.$('#gate').dispatchEvent(new d.w.Event('pointerdown', {bubbles: true})); assert(!('kb' in r.dataset)); clean(d); await d.close();
});
