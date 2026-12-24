// Restrito a /games/. Não interceptar o restante do portal nem o ranking.
const PREFIX = 'portal-umademats-games-';
const CACHE = PREFIX + 'v2';
const assets = [
  'index.html', 'game.js', 'game.css', 'manifest.json', 'iconejogo.png',
  'iconejogo.JPG', 'mascote.png', 'mascoteuma.png', 'mascoteaviao.png',
  'cenario.png', 'backgournd.png', 'selecaojogo.JPG', 'image.PNG', 'musica.mp3'
].map(path => new URL(path, self.registration.scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(assets)));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(PREFIX) && key !== CACHE)
    .map(key => caches.delete(key))
  )));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !assets.includes(request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.status === 200) await cache.put(request, response.clone());
      return response;
    } catch (error) {
      const offline = await cache.match(request);
      if (offline) return offline;
      throw error;
    }
  })());
});
