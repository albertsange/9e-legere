// 9e Simulator · web3d prototype: the service worker (3 December 2026, docs/WEB3D_PERFORMANCE.md).
// A returning player downloads nothing that has not changed:
// - the page itself (a navigation): from the network first, so that a new version is seen at once; the cached copy
//   only when the network fails (the game then opens offline);
// - files with «?v=» in the address (the scripts, the translations): from the cache, since a new version has a new
//   address; the copies of older versions are removed when a new one is stored;
// - the other files of the game (pictures, music, the fanion), three.js from its pinned address on jsDelivr and the
//   web fonts: from the cache at once, refreshed in the background (stale-while-revalidate);
// - everything else (Supabase, the version check with «?v=<time>», the voice engine and its model, which the game
//   caches itself in «9e-vosk-v1»): straight to the network, untouched.
// It is registered by index.html only on the published site (not on localhost, so that the files being edited are
// always fresh), or anywhere with «?sw» in the address for tests.
const CACHE = 'web3d-1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('web3d-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

const SAME = self.location.origin;
const SCOPE = new URL(self.registration.scope).pathname;
const CDN = /^https:\/\/(cdn\.jsdelivr\.net\/npm\/three@\d|fonts\.googleapis\.com\/|fonts\.gstatic\.com\/)/;

async function put(req, res) {
  if (!res || !res.ok) return;                        // never an error, nor an opaque answer (the fonts' style sheet)
  const c = await caches.open(CACHE), u = new URL(req.url);
  if (u.origin === SAME && u.searchParams.has('v'))   // drop the copies of the same file from older versions
    for (const k of await c.keys()) { const o = new URL(k.url); if (o.origin === SAME && o.pathname === u.pathname && o.search !== u.search) await c.delete(k); }
  await c.put(req, res);
}
async function networkFirst(e) {
  try { const r = await fetch(e.request); e.waitUntil(put(e.request, r.clone())); return r; }
  catch (err) { const hit = await caches.match(e.request, { ignoreSearch: true }); if (hit) return hit; throw err; }
}
async function cacheFirst(e) {
  const hit = await caches.match(e.request); if (hit) return hit;
  const r = await fetch(e.request); e.waitUntil(put(e.request, r.clone())); return r;
}
async function staleWhileRevalidate(e) {
  const hit = await caches.match(e.request);
  const net = fetch(e.request).then(r => { e.waitUntil(put(e.request, r.clone())); return r; });
  if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
  return net;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const u = new URL(req.url);
  if (u.origin === SAME) {
    if (!u.pathname.startsWith(SCOPE) || u.pathname.endsWith('/sw.js')) return;
    if (req.mode === 'navigate') return e.respondWith(networkFirst(e));
    if (/\.html?$|\/$/.test(u.pathname)) return;           // the version check fetches the page itself with «?v=<time>»
    if (u.searchParams.has('v')) return e.respondWith(cacheFirst(e));
    return e.respondWith(staleWhileRevalidate(e));
  }
  if (CDN.test(req.url)) return e.respondWith(staleWhileRevalidate(e));
});
