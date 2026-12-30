// The game opens straight from the saved copy (no waiting on the network). A new version downloads quietly, then takes over.
const CACHE = 'red-thread-v8';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'src/style.css', 'vendor/three.module.min.js', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'src/main.js', 'src/game.js', 'src/rig.js', 'src/world.js', 'src/fx.js', 'src/input.js', 'src/sfx.js', 'src/data.js', 'src/hazards.js', 'src/run.js', 'src/map.js', 'src/moves.js', 'src/foes.js', 'src/ride.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
