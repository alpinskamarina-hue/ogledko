// Ogledko service worker: app shell cached for fast start and offline notice; data always from the network.
const V = 'ogledko-v22';
// Old address: retire this worker, clear its cache and move open tabs to ogledko.app.
const OLD = location.hostname === 'ogledko.vercel.app';
if (OLD) {
  self.addEventListener('install', () => self.skipWaiting());
  self.addEventListener('activate', e => e.waitUntil((async () => {
    await self.clients.claim();
    for (const k of await caches.keys()) await caches.delete(k);
    for (const c of await self.clients.matchAll({ type: 'window' })) { const u = new URL(c.url); await c.navigate('https://ogledko.app' + u.pathname + u.search + u.hash).catch(() => {}); }
    await self.registration.unregister();
  })()));
}
const SHELL = ['/app/', '/login/', '/assets/app.css', '/assets/sb.js', '/assets/supabase.js', '/assets/icons/icon-192.png'];
if (!OLD) self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
if (!OLD) self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (OLD) return;
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // Supabase, Telegram etc. go straight to the network
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('/app/'))));
});
