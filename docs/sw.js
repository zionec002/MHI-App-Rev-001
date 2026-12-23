// Keeps the whole app on the iPad so it opens with no signal.
// VERSION and FILES are filled in by tools/stamp.mjs. Run it after any change, or iPads keep the old version.
const VERSION = "b77a9656b0";
const FILES = [
 "app.js",
 "config.json",
 "data.js",
 "editor.js",
 "fonts/inter.woff2",
 "fonts/outfit.woff2",
 "gate.js",
 "host.js",
 "icons/apple-touch-icon.png",
 "icons/icon-192.png",
 "icons/icon-512-maskable.png",
 "icons/icon-512.png",
 "index.html",
 "labels.js",
 "manifest.webmanifest",
 "terms.js",
 "trm.js",
 "version.js"
];
const CACHE = 'mhi-field-audit-' + VERSION;
const url = p => new URL(p, self.registration.scope).href;

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  // straight from the site, not the browser's own cache, so the set always belongs together; one failure and the old version stays
  await Promise.all(FILES.map(async f => { const r = await fetch(new Request(url(f), {cache: 'reload'})); if (!r.ok) throw new Error(f + ' ' + r.status); await c.put(url(f), r) }));
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('mhi-field-audit-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting() });

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  const path = u.origin + u.pathname;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (r.mode === 'navigate') return (await c.match(url('index.html'))) || fetch(r);
    // the program's settings: newest when there is signal, the last ones seen when there isn't
    if (path === url('config.json')) {
      const old = await c.match(path);
      const net = fetch(r).then(async x => { if (x.ok) await c.put(path, x.clone()); return x });
      if (!old) return net;
      return Promise.race([net.then(x => x.ok ? x : old).catch(() => old), new Promise(s => setTimeout(() => s(old), 3000))]);
    }
    return (await c.match(path)) || fetch(r);
  })());
});
