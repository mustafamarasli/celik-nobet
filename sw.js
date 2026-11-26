// Service worker: once ag (guncel kod), ag yoksa onbellek (internetsiz acilis).
// Tum yollar goreli: GitHub Pages alt klasorunde de calisir.
const CACHE = 'celik-nobet-v0.1.5';
const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'vendor/phaser.min.js',
  'vendor/PHASER_LICENSE.md',
  'src/main.js',
  'src/ui/app.js',
  'src/scenes/GameScene.js',
  'src/input/controller.js',
  'src/audio/sfx.js',
  'src/art/sprites.js',
  'src/config/balance.js',
  'src/core/rng.js',
  'src/core/grid.js',
  'src/core/astar.js',
  'src/core/vision.js',
  'src/core/tank.js',
  'src/core/enemy.js',
  'src/core/game.js',
  'src/core/level.js',
  'src/core/input-logic.js',
  'src/storage/save.js',
  'levels/gorev-01.json',
  'levels/gorev-02.json',
  'levels/gorev-03.json',
  'levels/gorev-04.json',
  'levels/gorev-05.json',
  'levels/gorev-06.json',
  'levels/gorev-07.json',
  'levels/gorev-08.json',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    // no-cache: tarayicinin 10 dakikalik HTTP onbellegi eski dosya vermesin, sunucuya sorulsun.
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || Response.error())),
  );
});
