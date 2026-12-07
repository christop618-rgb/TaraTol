// TaraTol service worker: keeps the app pages, Leaflet and the map tiles you have viewed so the map and the
// Start Navigation guide keep working with no internet. Registered by nav-guide.js (map page).
// Needs https or localhost. Bump VERSION when you change the SHELL list.
const VERSION = 'taratol-shell-v131';
const TILES = 'taratol-tiles-v1';
const TILE_LIMIT = 900;                                  // roughly 25-40 MB of tiles at most

const SHELL = ['terms.html', 'welcome.js', 'dialog.js', 'favicon.svg', 'favicon.ico', 'favicon-32.png', 'apple-touch-icon.png', 'map.html', 'places.js', 'all-places.js', 'dashboard.html', 'index.html', 'login.html', 'search.html', 'detail.html', 'diary.html', 'photos.html', 'feed.html', 'newsfeed.js', 'home-extras.js', 'pw-toggle.js', 'field-check.js', 'supabase.js', 'sync.js', 'site-sync.js', 'admin-online.js', 'image-compress.js', 'img-roll.js', 'municipalities.json', 'awards.html', 'admin-overlay.js', 'notice-bar.js', 'user-notify.js', 'auth.js',
  'transparencies.html', 'profile.html', 'recover.html', 'styles.css', 'glass.css', 'responsive.css', 'nav-guide.css', 'bundle.js', 'nav-early.js',
  'tara-fab.js', 'tara-ai.js', 'tara-voice.js', 'settings.js', 'extra-places.js', 'footer.js', 'cn-boundaries.js', 'featured.js', 'card.js', 'trip.js', 'admin-reviews.js', 'extras.js', 'guide-builtin.js', 'guide.html', 'reviews.js', 'trip.html', 'theme.js', 'fare-engine.js', 'fare-chain.js', 'fare-live.js', 'nav-guide.js', 'img/camarines_norte_map.png', 'img/calaguas.jpg', 'img/bagasbas.jpg', 'img/mercedes.jpg', 'img/josepanganiban.jpg', 'img/capalonga.jpg'];
const LEAFLET = ['https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png', 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png', 'https://unpkg.com/leaflet@1.9.4/dist/images/layers.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.allSettled(
    SHELL.map(u => c.add(u)).concat(LEAFLET.map(u => c.add(new Request(u, { mode: 'cors' }))))   // one missing file must not stop the rest
  )).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== TILES).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function networkFirst(req) {                       // the site's own files: fresh when online, saved copy when not
  const cache = await caches.open(VERSION);
  try {
    const res = await fetch(req);
    if (res.ok && res.status === 200) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
}
async function cacheFirst(req, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
  return res;
}
async function tile(req) {
  const cache = await caches.open(TILES);
  const hit = await cache.match(req);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res.ok) {
      await cache.put(req, res.clone());
      const keys = await cache.keys();
      if (keys.length > TILE_LIMIT) await Promise.all(keys.slice(0, keys.length - TILE_LIMIT).map(k => cache.delete(k)));   // oldest first
    }
    return res;
  } catch (err) { return Response.error(); }             // no tile offline: Leaflet just shows grey there
}
async function swr(req) {                                // web fonts: show the saved copy, refresh it in the background
  const cache = await caches.open(VERSION);
  const hit = await cache.match(req);
  const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') cache.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || net;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.hostname.endsWith('tile.openstreetmap.org')) return e.respondWith(tile(req));
  if (u.hostname === 'unpkg.com') return e.respondWith(cacheFirst(req, VERSION));
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') return e.respondWith(swr(req));
  if (u.origin === location.origin) return e.respondWith(networkFirst(req));
  // everything else (OSRM routes, the online voice...) goes straight to the network
});
