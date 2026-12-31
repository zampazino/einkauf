const CACHE = 'einkauf-2';
const DATEIEN = ['./', 'stil.css', 'katalog.js', 'symbole.js', 'angebote.js', 'app.js', 'schrift.woff2', 'icon.png', 'manifest.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(DATEIEN.map(d => new Request(d, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE && x.startsWith('einkauf-')).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// Erst das Netz, damit Änderungen sofort ankommen. Im Laden ohne Empfang aus dem Speicher.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('stand.txt')) return;
  u.search = '';
  e.respondWith((async () => {
    const c = await caches.open(CACHE), alt = await c.match(u.href);
    // no-cache fragt immer beim Server nach, statt bis zu zehn Minuten alte Dateien zu nehmen
    const netz = fetch(u.href, {cache: 'no-cache'}).then(r => { if (r.ok) c.put(u.href, r.clone()); return r; });
    if (!alt) return netz;
    netz.catch(() => {});
    return Promise.race([netz.catch(() => alt), new Promise(r => setTimeout(() => r(alt), 2500))]);
  })());
});
