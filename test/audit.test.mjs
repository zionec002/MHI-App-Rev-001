// One made-up audit from the first screen to the last submission, done the way an auditor would: only by tapping and typing.
import test from 'node:test';
import assert from 'node:assert/strict';
import {IPad, sleep} from './ipad.mjs';
const SAY = {pid: 'AMIL0009999999', zip: '62701', phone: '2175550123', cname: 'Pat Example', addr: '12 Oak Ln', city: 'Springfield', auditor: 'Test Auditor', amb_co: '0', lel: '0', year: '1998', area: '1100', beds: '3', hyear: '2005', bellyR: '11', attR: '11', cfm_pre: '2600', pa_pre: '50', cfm_post: '1400',
  era: 'Post-HUD', leak: 'No', sections: 'Single-wide', roofcond: 'Good', extwater: 'No', stories: '1', mold: 'None', moist: 'No', heat: 'Electric furnace', hworks: 'Yes', cool: 'None', whfuel: 'Electric', whhud: 'Yes', whloc: 'Interior closet', range: 'Electric', unvented: 'No', belly: 'Good', bellyfall: 'No', bpest: 'No', standing: 'No', attacc: 'Yes', atttype: 'Fiberglass batts', kit: 'No', kitwhy: 'Bundle on back order, program was told', dryerterm: 'Outside the skirting', anc: 'No'};
const before = w => { w.Image = class { set src(v) { this.width = 800; this.height = 600; setTimeout(() => this.onload?.(), 0) } }; w.scrollBy = () => {} };
class Auditor extends IPad {
  async shoot(key) {
    const i = this.$(`input[multiple][data-cap="${key}"]`) || this.$(`input[data-cap="${key}"]`); assert(i, 'camera for ' + key);
    Object.defineProperty(i, 'files', {value: [this.file('x', 'a.jpg', 'image/jpeg')], configurable: true}); i.dispatchEvent(new this.w.Event('change', {bubbles: true})); await sleep(60);
  }
  // answer everything still highlighted on this step
  async fill() {
    for (let n = 0; n < 60; n++) {
      const f = this.$('section .f.lf, section .f.e'); if (!f) return;
      const box = f.querySelector('input:not([type=file]),select,textarea'), seg = f.querySelector('.seg'), ph = f.querySelector('[data-cap]'), name = f.textContent;
      if (ph) await this.shoot(ph.dataset.cap);
      else if (seg) { const b = [...seg.querySelectorAll('button')], want = SAY[b[0].dataset.seg] || 'No'; await this.tap(b.find(x => x.dataset.v === want) || b[0]) }
      else if (box.tagName === 'SELECT') { const o = [...box.options].map(x => x.value).filter(Boolean); await this.type(box, SAY[box.dataset.f] || o[0]) }
      else { await this.type(box, SAY[box.dataset.f] || 'Written for this test, long enough'); await sleep(700) }
      assert(n < 59, 'cannot fill ' + name);
    }
  }
  open_() { return [...this.$$('#whatsleft li.msg')].map(x => x.textContent) }
  async sign(key) {
    await this.tap(`[data-sigopen="${key}"]`); const c = this.$(`canvas[data-sig="${key}"]`); c.getBoundingClientRect = () => ({left: 0, top: 0, width: 600, height: 200}); c.setPointerCapture = () => {};
    const p = (t, x, y) => c['onpointer' + t]({clientX: x, clientY: y, pointerId: 1, preventDefault() {}});
    p('down', 20, 20); for (let i = 1; i < 12; i++) p('move', 20 + i * 30, 20 + (i % 2) * 40); p('up', 0, 0); await sleep(60); await this.tap('[data-sigdone]');
  }
}
test('a full audit, start to finish, with no signal', async () => {
  const d = await new Auditor({offline: true, homeScreen: true, before}).open(); d.offline = true; await d.tap('[data-new]');
  const steps = [...d.$$('.rail [data-step]')].map(b => b.dataset.step);
  for (const s of steps) { if (s === 'review') continue; await d.step(s); await d.fill() }
  await d.step('pp'); for (const [k, v] of [['-2', '2.5'], ['+1', '1.2'], ['+5', '0.8']]) await d.type(`[data-pp="ppi|${k}"]`, v);
  await d.step('vent'); await d.tap('[data-fanadd="Bath"]'); await d.type('[data-fan="0|cfm"]', '20'); await d.tap('[data-fanadd="Kitchen"]'); await d.type('[data-fan="1|cfm"]', '0');
  await d.step('scope'); for (const c of ['FEE-INF', 'EE-AS', 'EE-BELLY', 'RCM-VB', 'EE-FANL']) await d.tap(`[data-addm="${c}"]`);
  await d.type('#sq-4', '1'); await sleep(800);
  for (const [k, v] of [['mfr', 'Testco'], ['model', 'FAN-50'], ['es', '1234567']]) await d.type(`[data-path="eqp.EE-FANL.${k}"]`, v);
  await sleep(700); await d.step('vent'); await d.fill();
  await d.step('review'); assert.deepEqual(d.open_(), [], 'ready for the reservation');
  await d.tap('[data-reserve]'); await d.tap('[data-yes]', 300); const pack = await d.take(0); assert.match(pack.name, /\.zip$/); assert(pack.buf.length > 1000);
  await d.step('scope'); assert(d.$('#sq-1').disabled || !d.$('[data-q="1"]:not([disabled])'), 'the scope is locked');
  await d.step('review'); await d.tap('[data-testok]', 200); await d.tap('[data-final]'); await d.tap('[data-yes]', 300);
  for (const s of steps) { if (s === 'review') continue; await d.step(s); await d.fill() }
  await d.step('install'); await d.shoot('eq_EE-FANL'); await d.type('[data-fan="0|post"]', '52'); await d.type('[data-fan="1|post"]', '0');
  await d.step('costs'); await d.tap('[data-seg="anc"][data-v="No"]');
  await d.step('review'); for (const k of ['cust', 'ally']) { await d.sign('job|' + k); await sleep(950); await d.tap(`[data-terms="${k}"]`) }
  await sleep(300); assert.deepEqual(d.open_(), [], 'ready to submit');
  await d.open(); d.offline = true; await d.step('review'); assert.deepEqual(d.open_(), [], 'still ready after closing the app');
  await d.tap('[data-incent]'); await d.tap('[data-yes]', 300); const last = await d.take(0); assert.match(last.name, /\.zip$/); await sleep(500);
  const j = (await d.jobs())[0]; assert.equal(j.status, 'Awaiting Incentive Approval'); assert.equal(j.v.cname, 'Pat Example'); assert(j.sig.cust && j.sig.ally && j.terms.cust && j.terms.ally); assert.equal(j.scope.length, 5);
  assert(!d.$('[data-incent]') && !d.$('section input:not([disabled]):not([type=file])'), 'read only after submitting'); assert.deepEqual(d.errs, []); await d.close();
});
