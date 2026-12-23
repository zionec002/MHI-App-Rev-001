// The opening screens (loading, passcode, welcome) and the four main screens with the bar between them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {IPad, sleep} from './ipad.mjs';
const MIN = 60000;
// time can be moved forward, and the passcode check is available, as on a real iPad
class Lock extends IPad {
  constructor(o = {}) { super({homeScreen: true, gate: 1, ...o, before: w => { Object.defineProperty(w, 'crypto', {value: webcrypto, configurable: true}); const D = w.Date, me = this; w.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + me.ahead) } static now() { return D.now() + me.ahead } }; for (const [k, v] of Object.entries(this.same && this.ses || {})) w.sessionStorage.setItem(k, v); o.before?.(w) }}); this.ahead = 0 }
  get G() { return this.w.MHIGATE }
  async open(o) { this.same = o?.same; await super.open(o); await this.until(() => this.G.mode !== 'load'); return this }
  async close() { const s = this.w.sessionStorage; this.w.dispatchEvent(new this.w.Event('pagehide')); this.ses = {}; for (let i = 0; i < s.length; i++) this.ses[s.key(i)] = s.getItem(s.key(i)); await super.close() }
  async until(f, ms = 4000) { for (let i = 0; i < ms / 25; i++) { if (f()) return; await sleep(25) } assert.fail('waited too long for ' + f) }
  async code(p) { for (const n of p) await this.tap(`#gate [data-gk="${n}"]`, 5); await sleep(110); await this.until(() => !this.$('#gdots') || !this.$('#gdots i.on') || this.G.mode === '') }
  async leave(min) { const set = v => Object.defineProperty(this.w.document, 'hidden', {value: v, configurable: true}), go = () => this.w.document.dispatchEvent(new this.w.Event('visibilitychange')); set(true); go(); this.ahead += min * MIN; set(false); go(); await sleep(30) }
  key(k) { this.w.document.dispatchEvent(new this.w.KeyboardEvent('keydown', {key: k, bubbles: true})) }
  async setUp(p = '2580') { await this.code(p); await this.code(p); await this.until(() => this.G.mode === 'hello'); await this.tap('#gate [data-gate="go"]') }
}
const clean = d => assert.deepEqual(d.errs, []);

test('opening: loading, then choose a passcode, then the welcome, then Home', async () => {
  const d = new Lock(); const p = IPad.prototype.open.call(d); await sleep(60); assert.equal(d.G.mode, 'load'); assert(d.$('#gate').open); await p; await d.until(() => d.G.mode !== 'load');
  assert.equal(d.G.mode, 'new'); assert.match(d.txt('#gate'), /Choose a passcode/); assert.match(d.txt('#gate'), /Not now/);
  await d.code('2580'); assert.match(d.txt('#gate h1'), /Type it once more/); await d.code('2581'); assert.match(d.txt('#gmsg'), /didn’t match/); assert.equal(d.w.localStorage.getItem('mhiaudit.gate'), null);
  await d.code('2580'); await d.code('2580'); await d.until(() => d.G.mode === 'hello'); assert.match(d.txt('#gate h1'), /Welcome/); assert.equal(d.$$('#gate button').length, 1, 'one tap to pass');
  await d.tap('#gate [data-gate="go"]'); assert(!d.$('#gate').open); assert.equal(d.G.on, false); assert(d.$('.homehead'));
  const kept = JSON.stringify(Object.entries(d.w.localStorage)); assert(!/2580/.test(kept), 'the passcode itself is not kept'); clean(d); await d.close();
});
test('the passcode and the welcome come up on every open; without the passcode nothing opens', async () => {
  const d = await new Lock().open(); await d.setUp();
  for (let i = 0; i < 2; i++) { await d.open(); assert.equal(d.G.mode, 'code'); assert(d.$('#gate').open); await d.code('1111'); assert.match(d.txt('#gmsg'), /isn’t it/); assert.equal(d.G.mode, 'code'); for (const k of '2580') d.key(k); await d.until(() => d.G.mode === 'hello'); await d.tap('#gate [data-gate="go"]'); assert(!d.$('#gate').open) }
  clean(d); await d.close();
});
test('Not now is remembered, the welcome still shows, and a passcode can be set and turned off in Settings', async () => {
  const d = await new Lock().open(); await d.tap('[data-gate="nocode"]'); assert.equal(d.G.mode, 'hello'); await d.tap('[data-gate="go"]'); await d.open(); assert.equal(d.G.mode, 'hello'); await d.tap('[data-gate="go"]');
  await d.main('me'); assert.match(d.txt(), /Anyone holding this iPad can open the app/); await d.tap('[data-gate="set"]'); assert.equal(d.G.mode, 'new'); await d.code('1234'); await d.code('1234'); await d.until(() => d.G.mode === ''); assert.match(d.txt(), /Asked for each time the app opens/);
  await d.tap('[data-gmin="60"]'); assert.equal(d.G.code.min, 60); await d.leave(30); assert.equal(d.G.mode, ''); await d.leave(61); assert.equal(d.G.mode, 'code'); await d.code('1234'); await d.until(() => d.G.mode === 'hello'); await d.tap('[data-gate="go"]');
  await d.main('me'); await d.tap('[data-gate="change"]'); await d.code('1234'); await d.until(() => d.G.mode === 'new'); await d.code('9999'); await d.code('9999'); await d.until(() => d.G.mode === ''); assert.equal(d.G.code.min, 60, 'the time setting stays');
  await d.tap('[data-gate="off"]'); await d.tap('[data-gate="cancel"]'); assert(d.G.code); await d.tap('[data-gate="off"]'); await d.code('1234'); assert.equal(d.G.mode, 'code', 'the old one no longer works'); await d.code('9999'); await d.until(() => d.G.mode === ''); assert.equal(d.G.code, null); clean(d); await d.close();
});
test('five wrong tries bring a wait that outlasts closing the app', async () => {
  const d = await new Lock().open(); await d.setUp(); await d.open(); for (let i = 0; i < 5; i++) await d.code('0000'); assert.match(d.txt('#gmsg'), /Too many tries. Try again in 0:\d\d/);
  await d.open(); assert.match(d.txt('#gmsg'), /Too many tries/); await d.tap('[data-gk="2"]'); assert(!d.$('#gdots i.on'), 'keys rest while waiting');
  d.ahead += 31000; await sleep(600); assert.equal(d.txt('#gmsg'), ''); await d.code('0000'); assert.match(d.txt('#gmsg'), /Try again in (1:00|0:5\d)/); d.ahead += 61000; await sleep(600); await d.code('2580'); await d.until(() => d.G.mode === 'hello'); assert.equal(d.G.fail.n, 0); clean(d); await d.close();
});
test('a forgotten passcode: a 10 minute wait, then a new one, and every audit is untouched', async () => {
  const d = await new Lock().open(); await d.setUp(); await d.tap('[data-new]'); await d.type('[data-f="cname"]', 'Keep Me'); await sleep(900); const was = JSON.stringify(await d.jobs());
  await d.open(); await d.tap('[data-gate="forgot"]'); assert.match(d.txt('#gate'), /Nothing is erased/); await d.tap('[data-gate="startreset"]'); assert.match(d.txt('#gclock'), /^(10:00|9:5\d)$/); assert(!d.$('[data-gate="newcode"]'));
  d.ahead += 5 * MIN; await d.open(); assert.equal(d.G.mode, 'code'); await d.tap('[data-gate="forgot"]'); assert.match(d.txt('#gclock'), /^[45]:\d\d$/); d.ahead += 5 * MIN; await sleep(600); await d.tap('[data-gate="newcode"]'); await d.code('7777'); await d.code('7777'); await d.until(() => d.G.mode === 'hello'); await d.tap('[data-gate="go"]', 100); assert.match(d.txt('#toast'), /passcode was reset/);
  assert.equal(JSON.stringify((await d.jobs()).map(j => j.v)), JSON.stringify(JSON.parse(was).map(j => j.v))); await d.open(); await d.code('2580'); assert.equal(d.G.mode, 'code'); await d.code('7777'); await d.until(() => d.G.mode === 'hello'); clean(d);
  // someone else starts a reset: the owner's passcode stops it and says so
  await d.open(); await d.tap('[data-gate="forgot"]'); await d.tap('[data-gate="startreset"]'); await d.open(); await d.code('7777'); await d.until(() => d.G.mode === 'hello'); await d.tap('[data-gate="go"]', 100); assert.match(d.txt('#toast'), /reset was stopped/); assert.equal(d.G.fail.r, 0); clean(d); await d.close();
});
test('an audit keeps its place and its entries when the app locks, and opens right back to it', async () => {
  const d = await new Lock().open(); await d.setUp(); await d.tap('[data-new]'); await d.step('ext'); await d.step('job'); const f = d.$('[data-f="addr"]'); f.focus(); f.value = '12 Oak'; f.dispatchEvent(new d.w.Event('input', {bubbles: true}));
  await d.leave(3); assert.equal(d.G.mode, '', 'a short look away asks nothing'); await d.leave(6); assert.equal(d.G.mode, 'code'); assert(d.$('#gate').open); d.w.history.back(); await sleep(50); assert.equal(d.w.__t?.S?.view ?? 'audit', 'audit'); d.key('5'); assert.equal(f.value, '12 Oak'); d.key('Backspace');
  await d.code('2580'); await d.until(() => d.G.mode === ''); assert.equal(d.$('.rail [aria-current="step"]').dataset.step, 'job'); assert.equal(d.$('[data-f="addr"]').value, '12 Oak');
  // the iPad drops the page from memory and loads it again later
  await d.open({same: 1}); assert.equal(d.G.mode, '', 'at once: straight back'); assert.equal(d.$('.rail [aria-current="step"]').dataset.step, 'job'); assert.equal(d.$('[data-f="addr"]').value, '12 Oak');
  await d.close(); d.ahead += 20 * MIN; await d.open({same: 1, x: 1}); assert.equal(d.G.mode, 'code');
  // closed and opened afresh: passcode, then the welcome offers the audit or Home
  await d.open(); await d.code('2580'); await d.until(() => d.G.mode === 'hello'); assert.match(d.txt('#gate'), /Back to my audit/); await d.tap('#gate [data-gate="home"]', 100); assert(d.$('.homehead')); clean(d); await d.close();
});
test('leaving the app while the welcome or a passcode change is up does not leave it unlocked', async () => {
  const d = await new Lock().open(); await d.setUp(); await d.open(); await d.code('2580'); await d.until(() => d.G.mode === 'hello'); await d.leave(30); assert.equal(d.G.mode, 'code'); assert(d.$('[data-gate="forgot"]')); await d.code('2580'); await d.until(() => d.G.mode === 'hello'); await d.tap('[data-gate="go"]');
  await d.main('me'); await d.tap('[data-gate="off"]'); await d.leave(30); assert.equal(d.G.mode, 'code'); assert.equal(d.$('[data-gate="cancel"]'), null); await d.code('2580'); await d.until(() => d.G.mode === 'hello'); assert(d.G.code, 'still on'); clean(d); await d.close();
});
test('the bar: four screens, hidden in an audit and while typing; each part has one home', async () => {
  const d = await new IPad({homeScreen: true}).open(), bar = () => !d.$('#tabbar').hidden; assert(bar()); assert.deepEqual(d.$$('#tabbar button').map(b => b.textContent.trim()), ['Home', 'Dashboard', 'Help', 'Settings']);
  await d.main('dash'); assert.match(d.txt('#app h1'), /Dashboard/); assert(d.$('[data-trackcsv]')); await d.main('help'); assert.match(d.txt(), /10 minute wait|What if there’s no signal/); await d.main('me'); assert(d.$('[data-backup]')); assert(d.$('[data-me="auditor"]')); assert.equal(d.$('#tabbar [aria-current="page"]').dataset.tab, 'me');
  d.$('[data-me="auditor"]').focus(); assert(d.w.document.body.classList.contains('typing')); d.$('[data-me="auditor"]').blur(); assert(!d.w.document.body.classList.contains('typing'));
  await d.main('home'); assert(!d.$('[data-backup]')); await d.tap('[data-new]'); assert(!bar(), 'no bar over an audit'); assert(!d.w.document.body.classList.contains('front')); await d.tap('[data-home]'); assert(bar());
  await d.main('help'); await d.open(); assert(d.$('.homehead') || /Help/.test(d.txt('#app h1'))); clean(d); await d.close();
});
test('Settings: your name and company fill in on a new audit; light or dark stays after closing', async () => {
  const d = await new IPad().open(); await d.main('me'); await d.type('[data-me="auditor"]', 'Test Auditor'); const a = [...d.$('[data-me="ally"]').options].at(-1).value; await d.type('[data-me="ally"]', a); await d.tap('[data-look="dark"]'); assert.equal(d.$('[data-me="auditor"]').value, 'Test Auditor');
  await d.open(); assert.equal(d.w.document.documentElement.dataset.look, 'dark'); await d.main('me'); assert.equal(d.$('button[data-look="dark"]').getAttribute('aria-pressed'), 'true'); await d.tap('[data-new]'); assert.equal(d.$('[data-f="auditor"]').value, 'Test Auditor'); assert.equal(d.$('[data-f="ally"]').value, a); clean(d); await d.close();
});
test('sliding: a clear sideways drag changes the screen; up and down, small, edge and field drags do not', async () => {
  const d = await new IPad().open(); const A = d.$('#app'), W = d.w.innerWidth;
  const drag = async (pts, on = A, gap = 40) => { let ts = 0; const ev = (t, p) => { const e = new d.w.Event(t, {bubbles: true, cancelable: true}); Object.defineProperty(e, 'touches', {value: p ? [{clientX: p[0], clientY: p[1]}] : []}); Object.defineProperty(e, 'timeStamp', {value: ts += gap}); on.dispatchEvent(e); return e }; ev('touchstart', pts[0]); let last; for (const p of pts.slice(1)) last = ev('touchmove', p); ev('touchend'); await sleep(60); return last };
  const at = () => d.$('#tabbar [aria-current="page"]').dataset.tab, left = [[W * .8, 300], [W * .7, 302], [W * .5, 303], [W * .3, 303]], right = left.map(([x, y]) => [W - x, y]);
  const e = await drag(left); assert.equal(at(), 'dash'); assert(e.defaultPrevented, 'the page does not scroll as well'); await drag(left); assert.equal(at(), 'help'); await drag(right); assert.equal(at(), 'dash'); await drag(right); await drag(right); assert.equal(at(), 'home', 'stops at the end');
  await drag([[500, 200], [498, 260], [480, 400]]); assert.equal(at(), 'home'); await drag([[500, 200], [480, 200], [470, 200]], A, 200); assert.equal(at(), 'home'); await drag([[10, 200], [300, 200], [600, 200]]); assert.equal(at(), 'home'); await drag([[W - 5, 200], [W * .4, 200], [W * .2, 200]]); assert.equal(at(), 'home');
  await d.main('me'); await drag(right, d.$('[data-me="auditor"]')); assert.equal(at(), 'me', 'not from a box'); d.$('[data-me="auditor"]').focus(); await drag(right); assert.equal(at(), 'me', 'not while typing'); d.$('[data-me="auditor"]').blur();
  await d.tap('[data-new]'); await drag(left); assert(d.$('.rail'), 'nothing in an audit'); assert.equal(d.$$('.ghost').length, 0); clean(d); await d.close();
});
test('the back gesture goes through the screens in order', async () => {
  const d = await new IPad().open(); const at = () => d.$('#tabbar [aria-current="page"]').dataset.tab; await d.main('dash'); await d.main('me'); d.w.history.back(); await sleep(80); assert.equal(at(), 'dash'); d.w.history.back(); await sleep(80); assert.equal(at(), 'home'); clean(d); await d.close();
});
