// The part that keeps the app on the iPad, run against a stand-in for the browser's cache.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync, existsSync} from 'node:fs';
import {DOCS, URL_} from './ipad.mjs';
const src = readFileSync(DOCS + 'sw.js', 'utf8'), files = JSON.parse(src.match(/const FILES = (\[[\s\S]*?\]);/)[1]);

class Site { // the web site and one iPad's cache storage
  constructor() { this.store = new Map(); this.up = true; this.change = {}; this.asked = [] }
  worker(code = src) {
    const L = {}, S = this, st = {skipped: false, claimed: false};
    const caches = {open: async n => { if (!S.store.has(n)) S.store.set(n, new Map()); const m = S.store.get(n); return {put: async (k, r) => void m.set(String(k), {status: r.status, body: Buffer.from(await r.arrayBuffer())}), match: async k => { const x = m.get(String(k)); return x && new Response(x.body, {status: x.status}) }} }, keys: async () => [...S.store.keys()], delete: async n => S.store.delete(n)};
    class Req { constructor(u, o = {}) { this.url = String(u); this.method = 'GET'; this.mode = 'cors'; Object.assign(this, o) } }
    const fetch_ = async r => { const u = r.url || String(r); S.asked.push(u); if (!S.up) throw new TypeError('offline'); if (S.slow) await new Promise(x => setTimeout(x, S.slow)); const p = u.replace(URL_, '') || 'index.html'; if (p in S.change) return S.change[p] === null ? new Response('', {status: 404}) : new Response(S.change[p]); return existsSync(DOCS + p) ? new Response(readFileSync(DOCS + p)) : new Response('', {status: 404}) };
    vm.runInNewContext(code, {self: {registration: {scope: URL_}, addEventListener: (t, f) => { L[t] = f }, skipWaiting: () => { st.skipped = true }, clients: {claim: async () => { st.claimed = true }}}, caches, fetch: fetch_, Request: Req, Response, URL, setTimeout, Promise, Error});
    const run = async (t, e = {}) => { let p; L[t]({...e, waitUntil: x => { p = x }, respondWith: x => { p = x }}); return p };
    return {st, install: () => run('install'), activate: () => run('activate'), message: d => run('message', {data: d}), get: (u, mode = 'cors', method = 'GET') => run('fetch', {request: {url: u.startsWith('http') ? u : URL_ + u, mode, method}})};
  }
}
test('after one visit, the app and every file open with no signal', async () => {
  const s = new Site(), w = s.worker(); await w.install(); await w.activate(); s.up = false; s.asked = [];
  for (const a of ['', '?x=1', 'index.html']) assert.equal(await (await w.get(a, 'navigate')).text(), readFileSync(DOCS + 'index.html', 'utf8'));
  for (const f of files) assert.deepEqual(Buffer.from(await (await w.get(f)).arrayBuffer()), readFileSync(DOCS + f), f);
  assert.deepEqual(s.asked.filter(u => !u.endsWith('config.json')), [], 'nothing but settings was looked for');
});
test('an install that breaks off keeps the version that works', async () => {
  const s = new Site(), a = s.worker(); await a.install(); await a.activate();
  const b = s.worker(src.replace(/const VERSION = "[^"]+"/, 'const VERSION = "next"')); s.change['app.js'] = null; await assert.rejects(b.install()); s.up = false;
  assert.equal(await (await a.get('app.js')).text(), readFileSync(DOCS + 'app.js', 'utf8'));
});
test('a new version waits until it is asked for, then replaces the old one', async () => {
  const s = new Site(), a = s.worker(); await a.install(); await a.activate();
  const b = s.worker(src.replace(/const VERSION = "[^"]+"/, 'const VERSION = "next"')); s.change['app.js'] = '// new'; await b.install(); assert.equal(b.st.skipped, false);
  assert.notEqual(await (await a.get('app.js')).text(), '// new'); await b.message('update'); assert.equal(b.st.skipped, true); await b.activate();
  assert.equal(s.store.size, 1); assert.equal(await (await b.get('app.js')).text(), '// new');
});
test('settings are the newest with signal, and the last ones seen without it or when it is slow', async () => {
  const s = new Site(), w = s.worker(); await w.install(); await w.activate();
  s.change['config.json'] = '{"a":1}'; assert.equal(await (await w.get('config.json')).text(), '{"a":1}');
  s.up = false; assert.equal(await (await w.get('config.json')).text(), '{"a":1}');
  s.up = true; s.change['config.json'] = '{"a":2}'; s.slow = 3400; assert.equal(await (await w.get('config.json')).text(), '{"a":1}');
  s.slow = 0; s.change['config.json'] = null; assert.equal(await (await w.get('config.json')).text(), '{"a":1}');
});
test('anything outside the app is left alone', async () => { const w = new Site().worker(); assert.equal(await w.get('https://field.example/other/x.js'), undefined); assert.equal(await w.get('app.js', 'cors', 'POST'), undefined) });
