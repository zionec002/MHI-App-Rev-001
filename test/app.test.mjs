// The app on a stand-in iPad: first visit, saving, files, settings, the program file.
import test from 'node:test';
import assert from 'node:assert/strict';
import {IPad, sleep} from './ipad.mjs';
const PACK = {mhiProgramFile: 1, made: '2026-12-22', allies: ['Test Ally One', 'Test Ally Two'], equipment: [{f: 'Heat pump', mfr: 'Testco', model: 'TC-9000-X', ahri: '111', es: '222', seer: '16', hspf: '9', caph: '30000', capc: '30000', n: 1}], terms: {version: 'Test terms 1', cert: 'I certify the test.', contact: '', customer: ['Customer rule one'], ally: ['Ally rule one']}, brand: {logo: 'data:image/png;base64,iVBORw0KGgo=', org: 'Test program'}};
const clean = d => assert.deepEqual(d.errs, []);

test('first visit: explains the Home Screen and the practice copy, and shows samples', async () => {
  const d = await new IPad().open(); assert.match(d.txt(), /Add this app to your Home Screen/); assert.match(d.txt(), /Practice copy/); assert.equal(d.$$('.job').length, 3); assert.equal(d.$('[data-admin]'), null, 'program settings are hidden'); await d.main('me'); assert.equal(d.$('[data-admin]'), null); await d.main('home'); assert(!/undefined|NaN|claude/i.test(d.txt()+d.txt('#band'))); clean(d);
  await d.open({homeScreen: true}); assert(!/Add this app to your Home Screen/.test(d.txt())); clean(d); await d.close();
});
test('an audit is there after closing the app, with no signal, at the same step', async () => {
  const d = await new IPad({offline: true, homeScreen: true}).open(); d.offline = true; await d.tap('[data-new]'); assert.match(d.txt('#band'), /No signal/);
  await d.type('[data-f="cname"]', 'Pat Example'); await d.type('[data-f="addr"]', '12 Oak Ln'); await d.step('ext'); await sleep(500);
  await d.open(); assert.match(d.txt('#band'), /Pat Example/); assert.equal(d.$('.rail [aria-current="step"]').dataset.step, 'ext'); assert.equal((await d.jobs())[0].v.addr, '12 Oak Ln'); clean(d); await d.close();
});
test('looking through a new audit makes no errors; a step filled in part and passed does', async () => {
  const d = await new IPad().open(); await d.tap('[data-new]');
  for (let i = 0; i < 15 && d.$('[data-next]'); i++) { await d.tap('[data-next]'); assert(!d.$('.rail [data-step] .pill.er'), 'no error by looking'); }
  await d.step('review'); assert.match(d.txt('.sums'), /\d+ sections? incomplete/); assert(!/\d+ errors?/.test(d.txt()));
  await d.step('job'); assert(d.$('.f.lf')); await d.type('[data-f="cname"]', 'Pat'); await sleep(800); await d.tap('[data-next]'); assert(d.$('.rail [data-step="job"] .pill.er')); assert(!d.$('.rail [data-step="arrive"] .pill.er')); clean(d); await d.close();
});
test('a deleted audit can be put back, also after closing the app', async () => {
  const d = await new IPad().open(); await d.tap('[data-new]'); await d.type('[data-f="cname"]', 'Come Back'); await sleep(800); await d.tap('[data-home]'); await sleep(200);
  const b = [...d.$$('.job')].find(x => /Come Back/.test(x.textContent)).querySelector('[data-del]'); await d.tap(b); assert.match(d.txt('#dlg'), /Delete Come Back\?/); await d.tap('[data-delok]', 500);
  assert(![...(await d.jobs())].some(j => j.v.cname === 'Come Back')); await d.close(); await d.open(); await sleep(200); await d.main('me'); assert.match(d.txt('#bin'), /Come Back/); await d.tap('[data-binback]', 500); assert((await d.jobs()).some(j => j.v.cname === 'Come Back')); clean(d); await d.close();
});
test('test-out stays locked until the final scope is started', async () => {
  const d = await new IPad().open(); await d.tap('[data-new]'); await d.step('install'); assert.match(d.txt(), /Locked until the work is done/); assert(!d.$('#f-cfm_post')); await d.step('bd'); assert(!d.$('#f-cfm_post')); clean(d); await d.close();
});
test('saving goes through the iPad share sheet; cancelling says so and saves nothing', async () => {
  const d = await new IPad().open(); d.cancelShare = true; await d.tap('[data-trackcsv]'); await sleep(200); assert(d.$('#hostdlg').open); await d.tap('#host-save'); assert.match(d.txt('#hostdlg'), /Not saved yet/); assert.equal(d.saved.length, 0);
  d.cancelShare = false; await d.tap('#host-save', 100); assert.match(d.saved[0].name, /\.csv$/); assert(!d.$('#hostdlg').open); clean(d); await d.close();
});
test('a backup made on one iPad opens on another', async () => {
  const d = await new IPad().open(); await d.tap('[data-new]'); await d.type('[data-f="cname"]', 'Move Me'); await sleep(500); await d.tap('[data-home]'); await sleep(200); await d.tap('[data-backup]'); const f = await d.take(900); assert.match(f.name, /^Audit-Go-backup_.*\.zip$/); clean(d);
  const e = await new IPad().open(); await e.tap('[data-openbk]'); const inp = e.$('#bkfile'); Object.defineProperty(inp, 'files', {value: [e.file(new Uint8Array(f.buf), 'b.zip', 'application/zip')], configurable: true}); inp.dispatchEvent(new e.w.Event('change', {bubbles: true})); await sleep(900);
  assert.match(e.txt('#dlg'), /Move Me/); await e.tap([...e.$$('#dlg button')].find(b => /^Add/.test(b.textContent)), 900); await sleep(500); assert((await e.jobs()).some(j => j.v.cname === 'Move Me')); clean(e); await d.close(); await e.close();
});
test('program file: adds allies, terms, logo and equipment, and stays after closing', async () => {
  let d = await new IPad().open(); const H = () => d.w.MHIHOST; assert.equal(H().readPack({}), null); assert.equal(H().readPack({mhiProgramFile: 1, brand: {logo: 'https://x.example/a.png'}}), null, 'no outside pictures'); assert.equal(H().readPack({mhiProgramFile: 1, brand: {logo: 'data:image/svg+xml;base64,AAAA'}}), null);
  assert.equal(H().readPack({mhiProgramFile: 1, terms: {version: 'x', cert: 'x', customer: [1], ally: []}}), null); assert.equal(await H().loadPack(d.file('nope', 'x.json')), false); assert.equal(d.w.localStorage.getItem('mhiaudit.pack'), null);
  H().loadPack(d.file(JSON.stringify(PACK), 'p.json')); await sleep(400); d.errs = d.errs.filter(x => !/navigation/.test(x)); await d.open();
  assert(!/Practice copy/.test(d.txt())); await d.tap('[data-new]'); const o = [...d.$('[data-f="ally"]').options].map(x => x.textContent); assert(o.includes('Test Ally One')); assert(!o.includes('Sample Energy Services')); assert(d.$('#band .plate img.plogo')); assert.equal(d.w.TERMS.version, 'Test terms 1'); assert.equal(d.w.D.EQLIB.length, 1); clean(d); await d.close();
});
test('settings: hidden, then this iPad only; the settings file gives every iPad the same prices', async () => {
  const d = await new IPad().open(); await d.tap('[data-hostask]'); await d.tap('#own-yes'); await d.tap('[data-admin]'); assert.match(d.txt(), /change this iPad only/); const pr = d.$('[data-adm="EE-BELLY|price"]'); assert.equal(pr.value, '3.65'); await d.type(pr, '4.25'); await d.tap('[data-admsave]', 200);
  await d.open(); await d.main('me'); assert(d.$('[data-admin]'), 'still shown after closing'); await d.tap('[data-admin]'); assert.equal(d.$('[data-adm="EE-BELLY|price"]').value, '4.25'); await d.tap('[data-hostcfgsave]'); const f = await d.take(); assert.equal(f.name, 'config.json'); const c = JSON.parse(f.buf); assert.equal(+c['config/pricing'].prices['EE-BELLY'].price, 4.25); clean(d); await d.close();
  const e = await new IPad({config: c}).open(); await e.tap('[data-hostask]'); await e.tap('#own-yes'); await e.tap('[data-admin]'); assert.equal(e.$('[data-adm="EE-BELLY|price"]').value, '4.25'); assert.match(e.txt(), /the app’s own settings file/);
  await e.open({offline: true}); await e.tap('[data-admin]'); assert.equal(e.$('[data-adm="EE-BELLY|price"]').value, '4.25', 'kept with no signal'); clean(e);
  await e.open({config: {}}); await e.tap('[data-admin]'); assert.equal(e.$('[data-adm="EE-BELLY|price"]').value, '3.65', 'back to built in when the file is emptied'); assert.equal(await e.w.MHIHOST.loadSettings(e.file('{"config/pricing":{"prices":{"EE-BELLY":{"price":"abc"}}}}', 'c.json')), false); clean(e); await e.close();
});
test('every step of every sample opens with nothing broken', async () => {
  const d = await new IPad().open(); for (const id of ['sample-a', 'sample-b', 'sample-c']) { await d.tap(`.job [data-open="${id}"]`); for (const s of d.$$('.rail [data-step]').map(b => b.dataset.step)) { await d.step(s); assert(!/undefined|NaN|\[object/.test(d.txt()), id + ' ' + s) } await d.tap('[data-home]') } clean(d); await d.close();
});
test('two companies on a job: each step can say who did it, and one company sees nothing extra', async () => {
  const d = await new IPad({offline: true}).open(); await d.tap('[data-new]'); await d.step('mech'); assert.equal(d.$('.whoby'), null);
  await d.step('job'); await d.tap('[data-seg="ally2role"][data-v="Subcontractor to prime"]'); await d.type('[data-f="ally2"]', 'Other'); await sleep(100); await d.type('[data-f="ally2name"]', 'Second Example'); await sleep(900);
  await d.step('mech'); const b = () => d.$$('[data-who]'); assert.equal(b().length, 2); assert.equal(b()[0].getAttribute('aria-pressed'), 'true');
  await d.tap(b()[1]); assert.equal(b()[1].getAttribute('aria-pressed'), 'true'); await d.step('review'); assert.match(d.txt('#who'), /Second Example \(subcontractor\)Audit: Mechanicals/);
  await d.open(); await d.step('mech'); assert.equal(b()[1].getAttribute('aria-pressed'), 'true'); clean(d); await d.close();
});
