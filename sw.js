/* Офлайн-режим: все файлы кэшируются при первом запуске.
   После правок в игре увеличь версию, чтобы телефоны скачали новые файлы. */
const CACHE = 'escape13-v1';
const FILES = [
  './', 'index.html', 'manifest.json',
  'css/style.css', 'css/menu.css', 'css/game.css',
  'js/settings.js', 'js/save.js', 'js/audio.js', 'js/inventory.js', 'js/story.js', 'js/art.js',
  'js/ui.js', 'js/puzzles.js', 'js/rooms.js', 'js/game.js', 'js/main.js',
  'assets/fonts/tiny5-cyrillic-400-normal.woff2', 'assets/fonts/tiny5-latin-400-normal.woff2',
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/icons/icon-maskable-512.png', 'assets/icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('escape13-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
