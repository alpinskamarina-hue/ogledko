// Ogledko service worker: app shell cached for fast start and offline notice; data always from the network.
const V = 'ogledko-v28';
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

// Уведомления на телефон (Web Push): сървърът праща {title, body, url, tag}.
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Огледко', {
    body: d.body || '', tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || '/app/' },
    icon: '/assets/icons/icon-192.png', badge: '/assets/icons/badge-72.png', lang: 'bg'
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/app/', self.location.origin).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const base = url.split('#')[0];
    const same = all.find(c => c.url.split('#')[0] === base) || all.find(c => new URL(c.url).pathname.split('/')[1] === new URL(url).pathname.split('/')[1]);
    if (same) { await same.focus(); try { await same.navigate(url); } catch (_) {} return; }
    await self.clients.openWindow(url);
  })());
});
