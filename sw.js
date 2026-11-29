const CACHE = 'alecia-v1';
const AUDIO = 'alecia-audio-v1';
const SHELL = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
  'js/core.js', 'js/lesson.js', 'js/games.js', 'js/ui.js',
  'content/units1.js', 'content/units2.js', 'content/slang.js', 'content/chats.js', 'content/stories.js', 'content/wotd.json'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== AUDIO).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // never cache the GitHub API
  if (u.pathname.includes('/audio/')) { // audio never changes for a given hash: cache first
    e.respondWith(caches.open(AUDIO).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
    return;
  }
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
// Pushed by the remind workflow in the private alecia-data repo
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Alecia', { body: d.body || 'Time to practice Spanish.', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || 'alecia', renotify: true, data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => { for (const w of ws) { if ('navigate' in w) return w.navigate(url).then((c) => c && c.focus()); } return clients.openWindow(url); }));
});
