// Everything the app needs from the place it runs in, when it runs as its own web app.
// app.js never talks to a server: saving files, settings and the program file all go through here.
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get = (k, d) => { try { const v = localStorage.getItem('mhiaudit.' + k); return v ? JSON.parse(v) : d } catch (e) { return d } };
const set = (k, v) => { try { v === null ? localStorage.removeItem('mhiaudit.' + k) : localStorage.setItem('mhiaudit.' + k, JSON.stringify(v)); return true } catch (e) { return false } };
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
let app = null;                       // set by app.js once it has started
const toast = t => app ? app.toast(t) : 0;
const redraw = () => { if (app) app.redraw() };

/* ---------- the program file: ally list, program terms, logos and known equipment, kept out of the code ---------- */
// Loaded once on each iPad from a file the program owner keeps. Everything in it is checked, because a file can come from anywhere.
const str = (v, n) => typeof v === 'string' && v.length <= n;
const img = v => v === '' || (str(v, 9e5) && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v));
const EQKEYS = ['f','mfr','model','ahri','es','serial','afue','seer','hspf','caph','capc','uef'];
function readPack(p) {
  if (!isObj(p) || p.mhiProgramFile !== 1) return null;
  const out = {mhiProgramFile: 1, made: str(p.made, 40) ? p.made : ''};
  if (Array.isArray(p.allies)) { const a = p.allies.filter(x => str(x, 80) && x.trim()); if (a.length && a.length < 500) out.allies = [...new Set(a)] }
  if (Array.isArray(p.equipment) && p.equipment.length < 3000) out.equipment = p.equipment.filter(x => isObj(x) && str(x.f, 60) && str(x.model, 80)).map(x => { const o = {n: Number(x.n) || 1}; EQKEYS.forEach(k => { if (str(x[k], 80)) o[k] = x[k] }); return o });
  if (isObj(p.terms)) { const t = p.terms, L = a => Array.isArray(a) && a.length < 200 && a.every(x => str(x, 20000));
    if (str(t.version, 120) && t.version && str(t.cert, 5000) && L(t.customer) && L(t.ally)) out.terms = {version: t.version, cert: t.cert, contact: str(t.contact, 2000) ? t.contact : '', customer: t.customer, ally: t.ally} }
  if (isObj(p.brand)) { const b = p.brand, o = {}; ['logo','mark','implLogo'].forEach(k => { if (img(b[k])) o[k] = b[k] }); ['org','prog','impl'].forEach(k => { if (str(b[k], 120)) o[k] = b[k] }); if (Object.keys(o).length) out.brand = o }
  return out.allies || out.equipment || out.terms || out.brand ? out : null;
}
const pack = readPack(get('pack', null));
if (pack) {
  if (pack.allies) window.D.ALLIES = pack.allies;
  if (pack.equipment) window.D.EQLIB = pack.equipment;
  if (pack.brand) window.D.BRAND = {...window.D.BRAND, ...pack.brand};
  if (pack.terms) window.TERMS = pack.terms;
}

/* ---------- saving a file: the iPad share sheet, or a normal download ---------- */
function askSave(name, blob) {
  return new Promise((done, fail) => {
    let d = $('#hostdlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'hostdlg'; document.body.appendChild(d) }
    let file = null; try { file = new File([blob], name, {type: blob.type || 'application/octet-stream'}) } catch (e) {}
    const share = !!(file && navigator.canShare && navigator.share && navigator.canShare({files: [file]}));
    const kb = blob.size > 1e6 ? (blob.size / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(blob.size / 1e3)) + ' KB';
    d.innerHTML = `<div class="dlg"><h3>Your file is ready</h3><p><b>${esc(name)}</b><br><span class="muted">${kb}</span></p><p class="muted">${share ? 'Tap Save or share, then choose Save to Files, Mail or another app.' : 'Tap Save file. It goes to your Downloads folder.'}</p><div class="row" style="margin-top:14px"><button type="button" id="host-save">${share ? 'Save or share' : 'Save file'}</button><button type="button" class="g" id="host-no">Cancel</button></div><p class="muted" id="host-msg" role="status"></p></div>`;
    let over = false; const end = (f, x) => { if (over) return; over = true; if (d.open) d.close(); f(x) };
    d.oncancel = e => { e.preventDefault(); end(fail, {code: 'declined'}) };
    $('#host-no').onclick = () => end(fail, {code: 'declined'});
    $('#host-save').onclick = async () => {
      if (share) {
        try { await navigator.share({files: [file], title: name}); return end(done) }
        catch (e) { if (e && e.name === 'AbortError') { $('#host-msg').textContent = 'Not saved yet. Tap Save or share to try again.'; return } }
      }
      try { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); end(done) }
      catch (e) { $('#host-msg').textContent = 'This iPad could not save the file.' }
    };
    if (!d.open) d.showModal();
  });
}
const downloads = {save: ({filename, data}) => askSave(filename, data instanceof Blob ? data : new Blob([data]))};

/* ---------- settings: this iPad's own, else the ones shipped with the app (config.json), else built in ---------- */
// Only someone who can change the app's repository can change config.json, so that is what makes settings official.
let site = null;
const siteConfig = () => site || (site = fetch('config.json', {cache: 'no-cache'}).then(r => { if (r.ok) return r.json(); throw 0 }).then(c => isObj(c) ? c : {}).catch(() => { site = null; return null }));   // null: could not be read, so nothing changes
const localKey = p => 'host.' + p, watchers = {};
const tell = async p => { const L = get(localKey(p), null), s = L ? {} : await siteConfig(); if (!s) return; const c = s[p], v = L || (isObj(c) ? c : null);
  if (!v && p === 'config/pricing' && get('cfg', null) && app) app.cfgIn({});   // the settings file was emptied: back to the built-in prices
  (watchers[p] || []).forEach(f => f({exists: !!v, data: () => JSON.parse(JSON.stringify(v)), src: L ? 'this iPad only' : 'the app’s own settings file'})) };
const db = {doc: p => ({
  onSnapshot: f => { (watchers[p] = watchers[p] || []).push(f); tell(p); return () => { watchers[p] = watchers[p].filter(x => x !== f) } },
  get: async () => { const L = get(localKey(p), null), c = L || ((await siteConfig()) || {})[p]; return {exists: isObj(c), data: () => c} },
  set: async v => { if (/^pricelog\//.test(p)) { const l = get('host.log', []); l.unshift(v); set('host.log', l.slice(0, 50)); return } if (!set(localKey(p), v)) throw new Error('full'); if (p === 'config/layout') tidyPics() }
})};
const DOCS = ['config/pricing', 'config/layout'], isPic = p => /^config\/m_[a-z0-9]{1,24}$/.test(p);
// everything saved here as this iPad's own settings: prices, the layout, its earlier versions and its pictures
const localAll = () => Object.keys(localStorage).filter(k => k.startsWith('mhiaudit.host.config/')).map(k => k.slice(14));
const picsIn = o => new Set(JSON.stringify(o || '').match(/\bm_[a-z0-9]{1,24}\b/g) || []);
const tidyPics = () => { const L = localAll(), used = new Set(L.filter(p => !isPic(p)).flatMap(p => [...picsIn(get(localKey(p), null))])); L.filter(p => isPic(p) && !used.has(p.slice(7))).forEach(p => set(localKey(p), null)) };
const localDocs = () => DOCS.filter(p => get(localKey(p), null));

const isOwner = () => get('settingsOn', false) === true;
if (!window.claude) window.claude = {use: async n => n === 'downloads' ? downloads : n === 'db' ? db : n === 'user' ? {isOwner: async () => isOwner()} : null};

/* ---------- Home Screen, signal and updates ---------- */
const onHome = () => navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
let ready = false, waiting = null;
const upH = () => { const b = $('#upbar'); document.documentElement.style.setProperty('--uph', b ? b.offsetHeight + 'px' : '0px') };
addEventListener('resize', upH);
function updateBar() {
  if (window.MHIGATE) window.MHIGATE.upd(!!waiting); let b = $('#upbar'); if (!waiting) { if (b) b.remove(); upH(); return }
  if (!b) { b = document.createElement('div'); b.id = 'upbar'; b.setAttribute('role', 'status'); document.body.insertBefore(b, $('.band')) }
  b.innerHTML = '<div class="in"><span>A new version of the app is ready. Your audits stay as they are.</span><button type="button" data-hostupdate>Update now</button></div>'; upH();
}
if ('serviceWorker' in navigator) {
  let had = !!navigator.serviceWorker.controller, going = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && going) location.reload(); had = true; ready = true; redraw() });
  addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('sw.js', {scope: './'});
      const see = w => { if (!w) return; const f = () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { waiting = w; updateBar() } }; f(); w.addEventListener('statechange', f) };
      see(reg.waiting); reg.addEventListener('updatefound', () => see(reg.installing));
      await navigator.serviceWorker.ready; ready = true; redraw();
      document.addEventListener('visibilitychange', () => { if (!document.hidden && navigator.onLine) reg.update().catch(() => {}) });
    } catch (e) {}
  });
  document.addEventListener('click', async e => { if (!e.target.closest || !e.target.closest('[data-hostupdate]') || !waiting) return; going = true; if (app) await app.flush(); waiting.postMessage('update') });
}
['online', 'offline'].forEach(t => addEventListener(t, () => { const c = $('#netchip'); if (c) c.outerHTML = HOST.band() }));

/* ---------- what the app shows only in this version ---------- */
const HOST = window.MHIHOST = {
  lock: true, // this version has no sign-in, so it offers a passcode (gate.js)
  page: 'the audit app',
  shared: 'this iPad only',
  saved: 'Pricing saved on this iPad',
  nofile: 'This iPad could not save the file. Try again.',
  adminNote: 'These settings change this iPad only. Allies and auditors see the prices locked in an audit. To give every iPad the same settings, save the settings file below and put it in the app’s code as config.json.',
  band: () => navigator.onLine === false ? '<span class="tag net off" id="netchip">No signal · saving on this iPad</span>' : '<span class="tag net" id="netchip" hidden></span>',
  home: () => {
    const L = [];
    if (!onHome()) L.push('<div class="banner info hostcard"><b>Add this app to your Home Screen before your first audit.</b> In Safari, tap Share, then Add to Home Screen, and open it from the new icon. Audits started in Safari stay in Safari, so start them from the icon.</div>');
    if (!window.TERMS || window.TERMS.practice) L.push('<div class="banner warn hostcard"><span><b>Practice copy.</b> The program’s terms, ally list and logos aren’t loaded yet. Load your program file once on this iPad.</span><button type="button" class="g" data-hostpack>Load program file</button></div>');
    return L.join('');
  },
  about: () => `<ul class="hostlist">
   <li>${ready ? '✓ Ready to open with no signal' : 'Not ready for no signal yet. Keep the app open with signal for a moment.'}</li>
   <li>${onHome() ? '✓ Opened from the Home Screen' : 'Opened in a browser tab, not from the Home Screen'}</li>
   <li>${pack ? `✓ Program file loaded${pack.made ? ' (' + esc(pack.made) + ')' : ''}` : 'No program file loaded'}</li>
   <li>Version <span id="ver">${esc(window.MHIVERSION || '')}</span></li></ul>
   <p class="muted" style="max-width:70ch">Audits and photos are saved on this iPad only. Nothing is sent anywhere unless you save or share a file. Back up before you delete the app, because deleting it removes its audits.</p>
   <div class="row"><button type="button" class="g" data-hostpack>Load program file</button>${isOwner() ? '<button type="button" class="g" data-hostowner>Hide owner tools</button>' : ''}</div>`,
  admin: () => `<div class="banner info hostcard"><span><b>Settings file.</b> ${localDocs().length ? 'This iPad has its own settings.' : 'This iPad uses the settings that came with the app.'}</span><span class="row"><button type="button" class="g" data-hostcfgsave>Save settings file</button><button type="button" class="g" data-hostcfgload>Load settings file</button>${localDocs().length ? '<button type="button" class="g" data-hostcfgclear>Use the app’s own settings</button>' : ''}</span></div>`,
  owner: () => isOwner() ? '' : '<p class="muted">Change the screens, the look and the prices. Changes stay on this iPad.</p><div class="row"><button type="button" class="g" data-hostask>Show owner tools</button></div>',
  edNote: '<b>Changes stay on this iPad, even after you publish.</b> To give them to every iPad, open Program settings and save the settings file. It then goes in the app’s code as config.json.',
  ready: a => { app = a },
  readPack
};

const setOwner = v => { set('settingsOn', v); app.setAdmin(v); toast(v ? 'Owner tools are on in Settings' : 'Owner tools are hidden') };
function askOwner() {
  let d = $('#hostown'); if (!d) { d = document.createElement('dialog'); d.id = 'hostown'; document.body.appendChild(d) }
  d.innerHTML = '<div class="dlg"><h3>Show owner tools on this iPad?</h3><p>App editor changes the screens, and Program settings changes the prices. Both then show here in Settings.</p><p class="muted">Changes stay on this iPad until your settings file goes in the app’s code. You can hide the tools again in Settings, under This iPad.</p><div class="row" style="margin-top:14px"><button type="button" id="own-yes">Show owner tools</button><button type="button" class="g" id="own-no">Not now</button></div></div>';
  $('#own-no').onclick = () => d.close(); $('#own-yes').onclick = () => { d.close(); setOwner(true) };
  if (!d.open) d.showModal();
}
function pick(accept) { return new Promise(r => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none'; i.onchange = () => { r(i.files[0] || null); i.remove() }; document.body.appendChild(i); i.click() }) }
const text = f => new Promise((r, x) => { const q = new FileReader(); q.onload = () => r(q.result); q.onerror = x; q.readAsText(f) });
HOST.loadPack = async f => {
  if (!f) return false; let p = null; try { if (f.size < 6e6) p = readPack(JSON.parse(await text(f))) } catch (e) {}
  if (!p) { toast('That isn’t a program file'); return false }
  if (!set('pack', p)) { toast('Not enough room on this iPad for the program file'); return false }
  if (p.brand) { const b = get('brand2', null); if (b) { ['logo','mark','implLogo'].forEach(k => { if (p.brand[k]) b[k] = p.brand[k] }); set('brand2', b) } }
  if (app) await app.flush(); location.reload(); return true;
};
HOST.settingsFile = async () => { const s = (await siteConfig()) || {}, o = {}; DOCS.forEach(p => { const v = get(localKey(p), null) || s[p]; if (isObj(v)) o[p] = v }); picsIn(o['config/layout']).forEach(i => { const p = 'config/' + i, v = get(localKey(p), null) || s[p]; if (isObj(v)) o[p] = v }); if (!o['config/pricing'] && app) o['config/pricing'] = app.cfg(); return JSON.stringify(o, null, 1) };
HOST.loadSettings = async f => {
  let c = null; try { if (f && f.size < 8e6) c = JSON.parse(await text(f)) } catch (e) {}
  const P = isObj(c) ? c['config/pricing'] : null, ok = isObj(c) && DOCS.some(p => isObj(c[p])) && (!P || (isObj(P.prices) && Object.values(P.prices).every(x => isObj(x) && (x.price === undefined || Number.isFinite(Number(x.price)))) && (P.added === undefined || Array.isArray(P.added))));
  if (!ok) { toast('That isn’t a settings file'); return false }
  localAll().filter(p => isPic(p) || /\/h_\d+$/.test(p)).forEach(p => { if (isObj(c['config/layout'])) set(localKey(p), null) });
  const put = [...DOCS, ...[...picsIn(c['config/layout'])].map(i => 'config/' + i)].filter(p => isObj(c[p])).map(p => set(localKey(p), c[p]));
  if (put.includes(false)) { toast('This iPad has no room for these settings'); return false }
  if (app) await app.flush(); location.reload(); return true;
};
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.hostpack !== undefined) return void HOST.loadPack(await pick('.json,application/json'));
  if (d.hostowner !== undefined) { setOwner(!isOwner()); return }
  if (d.hostask !== undefined) return askOwner();
  if (d.hostcfgsave !== undefined) { try { await askSave('config.json', new Blob([await HOST.settingsFile()], {type: 'application/json'})) } catch (x) {} return }
  if (d.hostcfgload !== undefined) return void HOST.loadSettings(await pick('.json,application/json'));
  if (d.hostcfgclear !== undefined) { localAll().forEach(p => set(localKey(p), null)); set('cfg', null); set('lay', null); if (app) await app.flush(); location.reload() }
});
})();
