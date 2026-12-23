// The app editor on the version that runs outside claude.ai: changes stay on this iPad until the settings file goes in the code.
import test from 'node:test';
import assert from 'node:assert/strict';
import {IPad, sleep} from './ipad.mjs';
const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const set = async (d, id, v) => { const x = d.$(id); x.value = v; x.dispatchEvent(new d.w.Event(x.tagName === 'SELECT' ? 'change' : 'input', {bubbles: true})); await sleep(20) };
const E = (d, c, ms = 40) => d.tap(`[data-e="${c}"]`, ms);

test('the editor is hidden until settings are shown, and a published change reaches other iPads by the settings file', async () => {
  const d = await new IPad().open(); await d.main('me'); assert.equal(d.$('[data-edlay]'), null); await d.tap('[data-hostask]'); await d.tap('#own-yes'); await d.open(); await d.tap('[data-edlay]', 100); assert(d.$('#edbar'));
  await E(d, 'b:text'); await set(d, '#ep-h', 'Van checklist'); await E(d, 'done'); await E(d, 'q:txt').catch(() => {}); await E(d, 'publish'); assert.match(d.txt('#dlg'), /This iPad gets the new version/); await E(d, 'pubgo', 200); await E(d, 'close', 60); await d.main('home'); assert.match(d.txt(), /Van checklist/);
  d.w.localStorage.setItem('mhiaudit.host.config/m_unused1', JSON.stringify({d: PNG}));
  const L = JSON.parse(d.w.localStorage.getItem('mhiaudit.host.config/layout')); L.home.push({b: 'img', id: 'b_pic00001', m: 'm_used0001', alt: 'Van'}); d.w.localStorage.setItem('mhiaudit.host.config/layout', JSON.stringify(L)); d.w.localStorage.setItem('mhiaudit.host.config/m_used0001', JSON.stringify({d: PNG}));
  await d.open(); await sleep(80); assert.equal(d.$('.lbi img').getAttribute('src'), PNG); const c = JSON.parse(await d.w.MHIHOST.settingsFile()); assert.deepEqual(Object.keys(c).sort(), ['config/layout', 'config/m_used0001', 'config/pricing']); assert.deepEqual(d.errs, []);
  await d.tap('[data-edlay]', 100); await E(d, 'b:div'); await E(d, 'publish'); await E(d, 'pubgo', 200); assert.equal(d.w.localStorage.getItem('mhiaudit.host.config/m_unused1'), null, 'pictures nobody uses go'); assert(d.w.localStorage.getItem('mhiaudit.host.config/m_used0001')); await d.close();
  const e = await new IPad({config: c}).open(); await sleep(80); assert.match(e.txt(), /Van checklist/); assert.equal(e.$('.lbi img').getAttribute('src'), PNG); assert.equal(e.$('[data-edlay]'), null);
  await e.open({offline: true}); await sleep(80); assert.match(e.txt(), /Van checklist/, 'kept with no signal'); assert.equal(e.$('.lbi img').getAttribute('src'), PNG); await e.open({config: {}}); await sleep(80); assert(!/Van checklist/.test(e.txt()), 'gone when the file is emptied'); assert.deepEqual(e.errs, []); await e.close();
});
test('a settings file loaded by hand brings the layout and its pictures, and can be cleared again', async () => {
  const d = await new IPad().open(); await d.tap('[data-hostask]'); await d.tap('#own-yes'); await d.open();
  d.w.MHIHOST.loadSettings(d.file(JSON.stringify({'config/layout': {v: 1, n: 3, home: [{k: 'start'}, {b: 'img', id: 'b_pic00001', m: 'm_one00001', alt: 'x'}, {b: 'text', id: 'b_txt00001', h: 'Hello crew'}]}, 'config/m_one00001': {d: PNG}, 'config/m_extra0001': {d: PNG}, 'config/other': {a: 1}}), 'c.json')); await sleep(300); d.errs = d.errs.filter(x => !/navigation/.test(x));
  assert.equal(d.w.localStorage.getItem('mhiaudit.host.config/m_extra0001'), null); assert.equal(d.w.localStorage.getItem('mhiaudit.host.config/other'), null);
  await d.open(); await sleep(80); assert.match(d.txt(), /Hello crew/); assert(d.$('.lbi img')); for (const k of ['start', 'audits', 'store', 'about']) assert(d.w.localStorage && d.txt().length > 200, k); assert(d.$('[data-new]') && d.$('.job')); await d.main('me'); assert(d.$('[data-backup]'));
  await d.tap('[data-admin]'); await d.tap('[data-hostcfgclear]', 200); d.errs = d.errs.filter(x => !/navigation/.test(x)); await d.open(); await sleep(80); assert(!/Hello crew/.test(d.txt())); assert.deepEqual(d.errs, []); await d.close();
});
test('Owner tools in Settings asks first, then shows both tools with a note that changes stay on this iPad', async () => {
  const d = await new IPad().open(); assert.equal(d.$('[data-admin]'), null); await d.tap('[data-hostask]'); assert.match(d.txt('#hostown'), /Changes stay on this iPad/); await d.tap('#own-no'); assert.equal(d.$('[data-edlay]'), null);
  await d.tap('[data-hostask]'); await d.tap('#own-yes', 60); assert(d.$('[data-edlay]') && d.$('[data-admin]')); assert.equal(d.$('[data-hostask]'), null); await d.open(); await d.main('me'); assert(d.$('[data-edlay]'), 'kept after reopening');
  await d.tap('[data-edlay]', 100); assert.match(d.txt('#edside'), /Changes stay on this iPad, even after you publish/); await E(d, 'b:div'); await E(d, 'publish'); await E(d, 'pubgo', 200); assert.match(d.txt('#edbar'), /which this iPad shows/); assert.deepEqual(d.errs, []); await d.close();
});
