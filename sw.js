// EGO GENESIS service worker.
//  · Pages, scripts and styles: always ask the server first (so updates arrive right away); the cache is only an offline fallback.
//  · Pictures and music (assets/…, audio/bgm/…): use the copy already on the phone at once, and refresh it from the server in the
//    background, checking each file again at most every 12 hours, so a replaced picture shows on a later launch. These are the big files, so the second launch is lighter.
// When pictures or music are replaced in an update, raise M (eg-media-v2, …) so every phone fetches them again at once.
const C = 'eg-v2', M = 'eg-media-v1';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== M).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const isMedia = u => (/\/(assets\/|audio\/bgm\/|lab\/sfx\/|lab\/fx2\/)/.test(u.pathname) && /\.(webp|png|jpe?g|svg|mp3)$/i.test(u.pathname)) || /\/beta\/fx\/snd\/\w+\.json$/.test(u.pathname);
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url); if (u.origin !== location.origin) return;
  if (isMedia(u) && !r.headers.has('range')) {
    e.respondWith(caches.open(M).then(c => c.match(r).then(hit => {
      const net = () => fetch(r).then(res => { if (res.ok && res.status === 200) c.put(r, res.clone()); return res; });
      // refresh in the background at most every 12 hours per file (a replaced picture appears on a later launch)
      if (hit) { const age = Date.now() - (Date.parse(hit.headers.get('date') || '') || 0); if (age > 12 * 3600e3) e.waitUntil(net().catch(() => {})); return hit; }
      return net().catch(() => caches.match(r).then(m => m || Response.error()));
    })));
    return;
  }
  e.respondWith(fetch(r.url, { cache: 'no-cache' }).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r).then(m => m || caches.match('./index.html'))));
});
