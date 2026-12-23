// Overviews say how many sections are incomplete. How many boxes shows only inside a section, or once one is opened.
import test from 'node:test';
import assert from 'node:assert/strict';
import {IPad, sleep} from './ipad.mjs';
const clean = d => assert.deepEqual(d.errs, []);
const BOXES = /\d+ (to fill in|empty box|error|box)/, NEAR = /.{0,40}\d+ (to fill in|empty box|error|box).{0,10}/;
// what a person sees before opening anything
const shut = (d, sel) => {
  const c = d.$(sel).cloneNode(true);
  c.querySelectorAll('details:not([open]) > :not(summary)').forEach(x => x.replaceWith(''));
  return c.textContent;
};
const noBoxes = (d, at) => { const x = shut(d, '#app'); assert(!BOXES.test(x), at + ': ' + x.match(NEAR)?.[0]); };

test('no overview counts boxes, and the section counts are right', async () => {
  const d = await new IPad().open(); await d.tap('[data-new]'); const id = (await d.jobs())[0].id;
  await d.type('[data-f="cname"]', 'Pat Example'); await sleep(800); await d.tap('[data-next]');
  assert.match(d.txt('.stephead'), /\d+ to fill in/, 'inside a section the count shows');
  const marks = k => d.$$('.rail [data-step] .pill.' + k).length;
  assert(!/\d/.test(d.$$('.rail [data-step] .cts').map(x => x.textContent).join('')), 'the section list has marks, not numbers');
  const open = marks('lf'); assert.equal(marks('er'), 1); assert(open > 5);
  await d.tap('[data-home]', 80); noBoxes(d, 'Home');
  assert(d.txt('.nowjob').includes(`Fix 1 section and finish ${open} more, then`), d.txt('.nowjob'));
  await d.tap('#tabbar [data-tab="dash"]', 80); noBoxes(d, 'Dashboard');
  await d.tap('#tabbar [data-tab="home"]', 80); await d.tap(`[data-open="${id}"]`, 80); await d.step('review'); noBoxes(d, 'Review');
  await d.tap('[data-reserve]', 40); assert.match(d.txt('#toast'), /Before you can submit: fix 1 section and finish \d+ more/);
  assert(!(await d.jobs()).find(x => x.id === id).resAt, 'nothing was submitted');
  clean(d); await d.close();
});
test('opening a section on Home or Review shows how many boxes, and every one of them', async () => {
  const d = await new IPad().open(); await d.tap('[data-new]'); const inside = +d.txt('.stephead').match(/(\d+) to fill in/)[1];
  await d.tap('[data-home]', 80); const s = d.$('.nsec'); assert(!s.open); assert(!/\d/.test(s.querySelector('summary').textContent));
  s.open = true; await sleep(30); assert.equal(+s.querySelector('.nin').textContent.match(/^(\d+) box/)[1], inside);
  assert.equal(s.querySelectorAll('.nrow').length, inside);
  await d.tap('#tabbar [data-tab="help"]', 80); await d.tap('#tabbar [data-tab="home"]', 80); assert(d.$('.nsec').open, 'it stays open when you come back');
  await d.tap('.nsec [data-sec]', 100); assert.equal(d.$('.rail [aria-current="step"]').dataset.step, 'job');
  await d.step('review'); const x = d.$('#whatsleft details'); assert(!x.open);
  assert.equal(+x.querySelector('p').textContent.match(/^(\d+) box/)[1], inside); assert.equal(x.querySelectorAll('li').length, inside, 'nothing required was dropped');
  clean(d); await d.close();
});
