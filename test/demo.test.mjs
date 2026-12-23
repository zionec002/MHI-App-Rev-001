// Demo homes: each opens at every checkpoint, runs through to the end by hand, resets, and never touches another audit.
import test from 'node:test';
import assert from 'node:assert/strict';
import {IPad, sleep} from './ipad.mjs';
const L = {url: 'http://localhost/'}, T = p => p.w.__t;
const before = w => { w.Image = class { set src(v) { this.width = 800; this.height = 600; setTimeout(() => this.onload?.(), 0) } }; w.scrollBy = () => {} };
const demo = async (p, k, n) => { await p.tap('[data-demos]'); await p.tap(`#dlg [data-dm="${k}|${n}"]`, 200) };
const J = (p, id) => T(p).jobs.find(j => j.id === id), errs = (p, j) => Array.from(T(p).issues(j)).filter(i => i.lv === 'err').map(i => `${i.k} ${i.s} ${i.f} ${i.m}`);
const yes = async p => { await p.tap('#dlg [data-yes]', 300); if (p.$('#hostdlg')?.open) await p.tap('#host-save', 120); await sleep(500) };
const go = k => k === 'p' || k === 'e';
const left = p => [...p.$$('#whatsleft li.msg')].map(x => x.textContent);
const shoot = async (p, key) => {
  const i = p.$(`input[multiple][data-cap="${key}"]`) || p.$(`input[data-cap="${key}"]`); assert(i, 'camera for ' + key);
  Object.defineProperty(i, 'files', {value: [p.file('x', 'a.jpg', 'image/jpeg')], configurable: true}); i.dispatchEvent(new p.w.Event('change', {bubbles: true})); await sleep(200);
};
const sign = async (p, key) => {
  await p.tap(`[data-sigopen="${key}"]`); const c = p.$(`canvas[data-sig="${key}"]`); c.getBoundingClientRect = () => ({left: 0, top: 0, width: 600, height: 200}); c.setPointerCapture = () => {};
  const e = (t, x, y) => c['onpointer' + t]({clientX: x, clientY: y, pointerId: 1, preventDefault() {}});
  e('down', 20, 20); for (let i = 1; i < 12; i++) e('move', 20 + i * 30, 20 + (i % 2) * 40); e('up', 0, 0); await sleep(60); await p.tap('[data-sigdone]'); await sleep(950);
};
const photos = p => new Promise((r, x) => { const q = p.idb.open('mhiaudit', 2); q.onerror = x; q.onsuccess = () => { const db = q.result, g = db.transaction('ph').objectStore('ph').getAllKeys(); g.onsuccess = () => { db.close(); r([...g.result].sort()) } } });
const bare = ({opened, step, seen, ...j}) => j, own = js => js.filter(j => !j.demo).map(bare).sort((a, b) => a.id < b.id ? -1 : 1);

test('every checkpoint is at its stage, with only the planned gaps', async () => {
  const p = await new IPad(L).open(), t = T(p);
  const st = {p: ['Draft', 'Awaiting Reservation Approval', 'Reservation Request Approved', 'Reservation Request Approved', 'Awaiting Incentive Approval', 'Project Complete'], w: ['Draft', 'Awaiting Reservation Approval', 'Reservation Request Approved', 'Awaiting Incentive Approval', 'Project Complete']};
  for (const k of ['p', 'e', 'w', 'x']) for (const [n, s] of st[go(k) ? 'p' : 'w'].entries()) {
    await t.dmOpen(k, n); const j = J(p, 'demo-' + k), e = errs(p, j), at = k + n;
    assert.equal(j.status, s); assert.equal(t.dmAt(j), n, at); assert.equal(t.dmFacts(k, n).length, 4);
    if (go(k) && !n) { assert.equal(e.length, 2, e.join('\n')); assert(e.some(x => /^error int hs_co/.test(x))); assert(e.some(x => /^left vent fans/.test(x))) }
    else if (go(k) ? n === 3 : n === 0) assert.deepEqual(e, ['left review sig Customer signature']);
    else assert.deepEqual(e, [], at);
    for (const f of [...t.FIELDS]) if (f.o && f.id !== 'ally' && j.v[f.id]) for (const v of [].concat(j.v[f.id])) assert([...f.o].includes(v), `${at} ${f.id}: ${v} is a real choice`);
    assert.match(p.txt('.dmbar'), new RegExp(`Checkpoint ${n + 1} of ${st[go(k) ? 'p' : 'w'].length}`));
    if (n && !(go(k) && n === 3)) { t.go(j.id, 'review'); assert.match(p.txt(), /Uploaded ✓/, at + ': nothing asks for a file again') }
    t.go(j.id, 'job'); assert.equal(p.$('#f-ally').value, 'Demo Program Ally');
  }
  assert.deepEqual(p.errs, []); await p.close();
});
test('the home that goes ahead can be finished by hand, with no signal, up to the last submission', async () => {
  const p = await new IPad({offline: true, homeScreen: true, before}).open(); p.offline = true;
  await demo(p, 'p', 0); assert.match(p.txt('.dmbar'), /Checkpoint 1 of 6: Finish the audit/);
  await p.step('review'); assert.equal(left(p).length, 3, left(p).join(' / ')); assert.match(p.txt('#whatsleft'), /2 Sections to fix/, 'the missed alarm question is an error');
  await p.tap('[data-reserve]', 40); assert.match(p.txt('#toast'), /Before you can submit/); assert(!(await p.jobs()).find(j => j.demo).resAt);
  await p.step('int'); await p.tap('[data-seg="hs_co"][data-v="Yes"]'); await p.step('vent'); await p.type('[data-fan="1|cfm"]', '104'); await sleep(100);
  await p.step('scope'); await p.tap('[data-addm="HS-COMBO"]'); await p.step('review'); assert.deepEqual(left(p), []);
  await p.tap('[data-reserve]'); await yes(p); assert.match(p.txt('.dmbar'), /Checkpoint 2 of 6/, 'the checkpoint follows the work');
  await p.step('review'); await p.tap('[data-testok]', 200); assert.match(p.txt('.dmbar'), /Checkpoint 3 of 6/);
  await p.tap('[data-final]'); await p.tap('[data-yes]', 300); assert.match(p.txt('.dmbar'), /Checkpoint 4 of 6/); assert.match(p.txt('.dmbar'), /Fill in the final numbers/);
  await p.tap('.dmbar [data-dm="p|3"]', 200); await p.step('review'); assert.equal(left(p).length, 1, left(p).join(' / '));
  await sign(p, 'job|cust'); await p.tap('[data-terms="cust"]'); await sleep(200); assert.deepEqual(left(p).filter(x => !/^Walk-away: measures are skipped/.test(x)), []);
  await p.tap('[data-incent]'); await yes(p);
  assert.match(p.txt('.dmbar'), /Checkpoint 5 of 6/); assert(p.$('.dmbar [data-dm="p|5"]') && !p.$('.dmbar button[disabled]'), 'the strip still works on a locked audit');
  await p.tap('.dmbar [data-dm="p|5"]', 200); assert.match(p.txt('.dmbar'), /Checkpoint 6 of 6: Paid and closed/); assert.deepEqual(p.errs, []); await p.close();
});
for (const [k, tot, want] of [['w', '$100.00', [['FEE-AUD', 1, 100]]], ['x', '$390.00', [['FEE-AUD', 1, 100], ['FEE-CST', 1, 290]]]]) test(`walk-away ${k}: two submissions, and it totals ${tot}`, async () => {
  const p = await new IPad({offline: true, before}).open(); p.offline = true; const job = async () => (await p.jobs()).find(j => j.id === 'demo-' + k);
  await demo(p, k, 0); await p.step('review'); assert(p.txt().includes(tot)); assert.equal(left(p).length, 2, left(p).join(' / '));
  await sign(p, 'job|cust'); await p.tap('[data-terms="cust"]'); await sleep(200); assert.deepEqual(left(p).filter(x => !/^Walk-away: measures are skipped/.test(x)), []);
  await p.tap('[data-reserve]'); await yes(p); let j = await job(); assert.deepEqual(j.rr[0].scope.map(l => [l.code, l.q, l.lk]), want); assert.match(p.txt('.dmbar'), /Checkpoint 2 of 5/);
  await p.step('review'); await p.tap('[data-testok]', 200); assert.match(p.txt('.dmbar'), /Checkpoint 3 of 5/);
  await p.tap('[data-incent]'); await yes(p); j = await job(); assert.equal(j.status, 'Awaiting Incentive Approval'); assert.match(p.txt('.dmbar'), /Checkpoint 4 of 5/); assert(p.txt().includes(tot));
  assert.deepEqual(p.errs, []); await p.close();
});
test('demo homes never touch another audit, its photos or the samples, and reset exactly', async () => {
  const p = await new IPad({before}).open(); await p.tap('[data-new]'); await sleep(500);
  await p.type('[data-f="cname"]', 'Real Person'); await sleep(700); await p.step('arrive'); await shoot(p, 'p_front'); await sleep(600); await p.tap('[data-home]', 600);
  const mine = own(await p.jobs()), ph = await photos(p); assert.equal(ph.length, 1); assert(mine.length > 1); const id = mine.find(j => j.v.cname === 'Real Person')?.id; assert(id, 'my audit is saved');
  const same = async at => { await sleep(500); assert.deepEqual(own(await p.jobs()), mine, at); assert((await photos(p)).includes(ph[0]), at + ': photo') };
  const dem = async () => { const {opened, updated, ...j} = (await p.jobs()).find(j => j.id === 'demo-p'); return j };
  await demo(p, 'p', 0); await same('open'); const first = await dem();
  await p.step('vent'); await p.type('[data-fan="1|cfm"]', '99'); await p.step('arrive'); await shoot(p, 'p_front'); await sleep(700); assert.equal((await photos(p)).length, 2); assert.notDeepEqual(await dem(), first);
  await p.tap('.dmbar [data-dm="p|0"]', 300); await same('start over'); assert.deepEqual(await photos(p), ph, 'the demo photo is gone, the real one is not'); assert.deepEqual(await dem(), first, 'back to exactly how it was');
  await p.tap('.dmbar [data-demos]'); await p.tap('#dlg [data-dmall]', 300); await same('all four'); assert.deepEqual((await p.jobs()).filter(j => j.demo).map(j => j.id).sort(), ['demo-e', 'demo-p', 'demo-w', 'demo-x']); assert.match(p.txt(), /Demo Customer 1/);
  await p.main('me'); await p.tap('[data-reset]'); if (p.$('#dlg')?.open) await p.tap('#dlg [data-yes]', 200); await sleep(500); assert.equal((await p.jobs()).filter(j => j.demo).length, 4, 'reloading the samples keeps the demos');
  await p.tap('[data-demos]'); await p.tap('#dlg [data-dmaway]', 300); await sleep(500); assert.equal((await p.jobs()).filter(j => j.demo).length, 0); assert((await p.jobs()).some(j => j.id === id && j.v.cname === 'Real Person')); assert.deepEqual(await photos(p), ph);
  assert.deepEqual(p.errs, []); await p.close();
});
test('a deleted demo comes back as a demo, not as a second audit', async () => {
  const p = await new IPad({...L, before}).open(), t = T(p); await t.dmOpen('w', 2); await p.tap('[data-home]', 80); await p.tap('[data-del="demo-w"]'); await p.tap('[data-delok]', 300); assert(!J(p, 'demo-w'));
  await t.dmOpen('w', 0); await p.tap('[data-home]', 80); await p.main('me'); await p.tap('[data-binback="demo-w"]', 300);
  assert.equal(t.jobs.filter(j => j.demo).length, 1); assert.equal(t.dmAt(J(p, 'demo-w')), 2); assert.deepEqual(p.errs, []); await p.close();
});
test('the demo homes hold up on other days: the January demo, the year end and the deadline week', async () => {
  for (const day of ['2026-12-14', '2026-12-29', '2027-01-13', '2027-03-01', '2027-12-16']) {
    const p = await new IPad({...L, before: w => { const R = w.Date, now = +new Date(day + 'T16:00:00Z'); w.Date = class extends R { constructor(...a) { a.length ? super(...a) : super(now) } static now() { return now } } }}).open(), t = T(p);
    for (const k of ['p', 'e', 'w', 'x']) for (let n = 0; n < (go(k) ? 6 : 5); n++) {
      const j = t.dmBuild(k, n), m = Array.from(t.issues(j)).filter(i => i.lv === 'err' || i.lv === 'warn').map(i => i.m), dates = [j.v.adate, j.resAt, j.resOkAt, j.v.done, j.subAt].filter(Boolean);
      assert.equal(m.length, go(k) ? n === 0 ? 3 : n === 3 ? 1 : 0 : n ? 0 : 1, `${day} ${k}${n}: ${m.join(' / ')}`);
      assert.deepEqual(dates, [...dates].sort(), `${day} ${k}${n}: dates in order`); assert(dates.every(x => x <= day), `${day} ${k}${n}: no date ahead`);
    }
    assert.deepEqual(p.errs, []); await p.close();
  }
});
test('an old walk-away with no fee line, or with measures left in, totals the audit fee', async () => {
  const p = await new IPad(L).open(), t = T(p), w = t.seed().find(j => t.outcome(j) !== 'go') || t.dmBuild('w', 0);
  for (const scope of [[], [{code: 'EE-BELLY', q: 900}], [{code: 'FEE-AUD', q: 1}]]) {
    const j = {...JSON.parse(JSON.stringify(w)), scope}, was = JSON.stringify(j);
    assert.deepEqual([...t.PJ(j).scope].map(l => l.code + l.q), ['FEE-AUD1']); assert.equal(JSON.stringify(j), was, 'the saved audit does not change');
  }
  await p.close();
});
test('the two homes add up at the app prices, one near the average and one in the upper 20s', async () => {
  const p = await new IPad(L).open(), t = T(p), tot = (k, n) => +t.dmTot(t.dmBuild(k, n)).toFixed(2);
  assert.deepEqual([tot('p', 1), tot('p', 5)], [16193.6, 15539]); assert.deepEqual([tot('e', 1), tot('e', 5)], [27815.4, 27194.4]);
  assert.match(t.dmFacts('p', 5)[3], /\$15,539\.00/); assert.match(t.dmFacts('x', 4)[3], /combustion testing, \$390\.00/); assert.match(t.dmFacts('w', 4)[3], /audit fee only, \$100\.00/);
  await p.close();
});
test('testing before a walk-away: the pages open, combustion testing is paid once it is on record, infiltration testing is not', async () => {
  const p = await new IPad(L).open(), t = T(p); await t.dmOpen('w', 0); const j = J(p, 'demo-w'), codes = () => [...t.PJ(j).scope].map(l => l.code);
  await p.step('walk'); assert(!j.v.walktest); assert.equal(p.$('.rail [data-step="cst"]').classList.contains('skip'), true); assert.deepEqual(codes(), ['FEE-AUD']);
  await p.tap('[data-multi="walktest"][data-v^="Infiltration"]'); assert.deepEqual(codes(), ['FEE-AUD'], 'infiltration testing adds no payment'); assert.equal(p.$('.rail [data-step="bd"]').classList.contains('skip'), false); assert(errs(p, j).some(x => /bd cfm_pre/.test(x)));
  await p.tap('[data-multi="walktest"][data-v^="Combustion"]'); assert.deepEqual(codes(), ['FEE-AUD', 'FEE-CST']); assert(errs(p, j).some(x => /cst apps/.test(x)), 'no reading, no submission');
  await p.step('review'); await p.tap('[data-reserve]', 40); assert.match(p.txt('#toast'), /Before you can submit/); assert(!J(p, 'demo-w').resAt);
  await p.step('walk'); await p.tap('[data-multi="walktest"][data-v^="Infiltration"]'); await p.tap('[data-multi="walktest"][data-v^="Combustion"]'); assert.deepEqual(errs(p, j), ['left review sig Customer signature']); assert.deepEqual(codes(), ['FEE-AUD']);
  assert.deepEqual(p.errs, []); await p.close();
});
test('a demo home saved by an older version says so, and starting over brings the new one', async () => {
  const p = await new IPad(L).open(), t = T(p); await t.dmOpen('x', 2); delete J(p, 'demo-x').dv; await p.step('job'); assert.match(p.txt('.dmbar'), /from before the last update/);
  await p.tap('.dmbar [data-dm="x|2"]', 200); assert(!/from before the last update/.test(p.txt('.dmbar'))); assert.deepEqual(p.errs, []); await p.close();
});
test('the demo reports read clean: no blanks shown as values, and the new fan is one the home needs', async () => {
  const p = await new IPad(L).open(), t = T(p);
  for (const [k, n] of [['p', 5], ['e', 5], ['w', 4], ['x', 4]]) { const h = await t.snapshotDoc(t.dmBuild(k, n)); assert(!/undefined|NaN|R-\?/.test(h), k);
    if (go(k)) { assert.match(h, /fan required<\/span> · Fan put in: 82 CFM/) } else assert(!/Ventilation 62\.2/.test(h)) }
  await p.close();
});
