// A stand-in iPad: loads docs/ the way Safari would and keeps its storage between visits.
import {JSDOM, VirtualConsole} from 'jsdom';
import {IDBFactory} from 'fake-indexeddb';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
export const DOCS = fileURLToPath(new URL('../docs/', import.meta.url));
export const URL_ = 'https://field.example/MHI-App-Rev-001/';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export class IPad {
  constructor(o = {}) { this.o = o; this.idb = new IDBFactory(); this.ls = {}; this.errs = []; this.saved = []; this.fetched = [] }
  async open(o = {}) {
    if (this.w) await this.close();
    o = {...this.o, ...o};
    const vc = new VirtualConsole(); vc.on('jsdomError', e => { if (this.w && !/Not implemented|Could not load/.test(e.message)) this.errs.push(e.message + (e.detail?.stack || '')) });
    const html = readFileSync(DOCS + 'index.html', 'utf8'), names = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
    const w = this.w = new JSDOM(html.replace(/<link[^>]*>/g, '').replace(/<script[^>]*><\/script>/g, ''), {url: o.url || URL_, runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc}).window;
    w.indexedDB = this.idb; for (const [k, v] of Object.entries(this.ls)) w.localStorage.setItem(k, v);
    if (!o.look && !w.localStorage.getItem('mhiaudit.lookok')) w.localStorage.setItem('mhiaudit.lookok', '1'); // light or dark is already answered, except in the tests about it
    if (!o.terms && !w.localStorage.getItem('mhiaudit.tou')) w.localStorage.setItem('mhiaudit.tou', '{"v":"1","at":1766500000000}'); // the terms are already agreed to, except in the tests about them
    w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
    w.HTMLDialogElement.prototype.showModal = function () { this.open = true }; w.HTMLDialogElement.prototype.close = function () { this.open = false };
    Object.assign(w, {TextEncoder, TextDecoder, DecompressionStream, CSS: {escape: s => String(s).replace(/[^\w-]/g, c => '\\' + c)}});
    w.fetch = async u => { this.fetched.push(String(u)); if (o.offline) throw new TypeError('offline'); if (u === 'config.json') return {ok: true, json: async () => JSON.parse(JSON.stringify(o.config || {}))}; throw new TypeError('no ' + u) };
    Object.defineProperty(w.navigator, 'onLine', {get: () => !this.offline, configurable: true});
    if (o.share !== false) { w.navigator.canShare = () => true; w.navigator.share = async x => { if (this.cancelShare) { const e = new Error('no'); e.name = 'AbortError'; throw e } const f = x.files[0]; this.saved.push({name: f.name, type: f.type, buf: await this.bytes(f)}) } }
    w.matchMedia = q => ({matches: /standalone/.test(q) && !!o.homeScreen, addEventListener() {}, addListener() {}});
    w.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, {get: (t, k) => k in t ? t[k] : k === 'getImageData' ? (x, y, W, H) => ({data: new Uint8ClampedArray(W * H * 4)}) : k === 'measureText' ? () => ({width: 10}) : /Gradient/.test(String(k)) ? () => ({addColorStop() {}}) : () => {}, set: (t, k, v) => (t[k] = v, true)});
    w.HTMLCanvasElement.prototype.toDataURL = t => 'data:' + (t || 'image/png') + ';base64,iVBORw0KGgo=';
    if (o.before) o.before(w);
    for (const n of names) { const s = w.document.createElement('script'); s.textContent = readFileSync(DOCS + n, 'utf8'); w.document.body.appendChild(s) }
    const G = w.MHIGATE; if (G && !o.gate) G.T.min = 0;
    await sleep(300); if (o.gate) return this;
    for (let i = 0; i < 40 && G.mode === 'load'; i++) await sleep(50);
    if (G.mode) await this.tap('#gate [data-gate="go"]', 20); // the welcome, one tap to pass
    return this;
  }
  async close() { await sleep(450); const l = this.w.localStorage; this.ls = {}; for (let i = 0; i < l.length; i++) this.ls[l.key(i)] = l.getItem(l.key(i)); const w = this.w; this.w = null; w.close() }
  bytes(b) { return new Promise((r, x) => { const f = new this.w.FileReader(); f.onload = () => r(Buffer.from(new Uint8Array(f.result))); f.onerror = x; f.readAsArrayBuffer(b) }) }
  $(s) { return this.w.document.querySelector(s) }
  $$(s) { return [...this.w.document.querySelectorAll(s)] }
  txt(s = '#app') { return (this.$(s)?.textContent || '').replace(/\s+/g, ' ') }
  // the four main screens, by the bar at the bottom
  main(v) { const b = this.$(`#tabbar [data-tab="${v}"]`); assert(b, 'no bar here'); b.dispatchEvent(new this.w.MouseEvent('click', {bubbles: true, cancelable: true})); return sleep(60) }
  async tap(s, ms = 60) { if (typeof s === 'string' && !this.$(s) && this.$('body.front')) for (const v of ['home', 'dash', 'help', 'me']) { await this.main(v); if (this.$(s)) break }
    const e = typeof s === 'string' ? this.$(s) : s; assert(e, 'nothing to tap: ' + s); e.dispatchEvent(new this.w.MouseEvent('click', {bubbles: true, cancelable: true})); await sleep(ms) }
  async type(s, v) { const e = typeof s === 'string' ? this.$(s) : s; assert(e, 'no field: ' + s); e.value = v; for (const t of ['input', 'change']) e.dispatchEvent(new this.w.Event(t, {bubbles: true})); await sleep(15) }
  step(id) { return this.tap(`.rail [data-step="${id}"]`) }
  // what is on this iPad, read from its database
  jobs() { return new Promise((r, x) => { const q = this.idb.open('mhiaudit', 2); q.onerror = x; q.onsuccess = () => { const db = q.result, g = db.transaction('kv').objectStore('kv').get('jobs'); g.onsuccess = () => { db.close(); r(JSON.parse(JSON.stringify(g.result || []))) } } }) }
  file(data, name, type = 'application/json') { return new this.w.File([data], name, {type}) }
  // the app's save dialog: press Save or share, and get the file
  async take(ms = 400) { await sleep(ms); assert(this.$('#hostdlg')?.open, 'the save dialog is open'); const n = this.saved.length; await this.tap('#host-save', 80); assert.equal(this.saved.length, n + 1); return this.saved[n] }
}
