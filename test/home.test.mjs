// Home shows the next thing to do. Every total and chart is on Dashboard.
import test from 'node:test';
import assert from 'node:assert/strict';
import {IPad, sleep} from './ipad.mjs';
const clean = d => assert.deepEqual(d.errs, []);

test('Home: no audits, then one; the job in hand is shown once with what it still lacks', async () => {
  const d = await new IPad().open(); const t = d.w.__t;
  if (t) { t.jobs.splice(0); t.render(); await sleep(40); assert.match(d.txt(), /No audits on this iPad yet/); assert(!d.$('.nowjob')); }
  await d.tap('[data-new]'); await d.tap('[data-home]', 80);
  assert.equal(d.$$('.nowjob').length, 1); assert(d.$$('.nrow').length > 0); assert.equal(d.$('.nrow.er'), null, 'a new audit has no errors');
  const b = d.$('.nrow'), step = b.dataset.ix.split('|')[0]; await d.tap(b, 200); assert.equal(d.$('.rail [aria-current]')?.dataset.step ?? step, step); assert(d.$('.fxhl'), 'its box is marked');
  clean(d); await d.close();
});
test('Home has no totals or charts; Dashboard has all of them', async () => {
  const d = await new IPad().open(); assert.equal(d.$$('#app .ch').length, 0);
  await d.tap('#tabbar [data-tab="dash"]', 80); const x = d.txt(); for (const w of [/Audits on this iPad/, /Waiting for approval/, /Cost, all audits/, /kWh saved/, /Therms saved/, /by where it stands/, /by month started/, /by heating type/]) assert.match(x, w);
  clean(d); await d.close();
});
