/* Guarda el juego para jugar sin conexión. Con conexión pide siempre la última versión */
const CACHE = 'ultima-parada-7';
const FILES = ['./', 'index.html', 'style.css', 'three.min.js', 'modelos.js', 'modelos-autobuses.js', 'modelos-coches.js', 'modelos-entorno.js', 'modelos-manos.js', 'modelos-cabinas.js', 'hojas.webp', 'fachada0.webp', 'fachada0-luz.webp', 'fachada0-cristal.webp', 'fachada1.webp', 'fachada1-luz.webp', 'fachada1-cristal.webp', 'fachada2.webp', 'fachada2-luz.webp', 'fachada2-cristal.webp', 'tiendas.webp', 'tiendas-luz.webp', 'tiendas-cristal.webp', 'calles.js', 'cabina.js', 'paisaje.js', 'autobuses.js', 'cielo.js', 'game.js', 'manifest.webmanifest', 'icono-180.png', 'icono-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ultima-parada-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request, e.request.url.startsWith(self.location.origin) ? { cache: 'no-cache' } : undefined).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
