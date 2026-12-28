// Only serve a local fallback on navigation failures. Never cache portal responses.
const offline = `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>UMADEMATS • Sem conexão</title>
<style>body{background:#071b10;color:white;font:18px system-ui;min-height:90vh;display:grid;place-items:center;margin:0}main{padding:24px;max-width:26rem}b{color:#c6ff00}button{background:#c6ff00;border:0;border-radius:14px;padding:16px 24px;font:bold 16px system-ui;color:#071b10}</style>
<main><b>UMADEMATS</b><h1>Sem conexão</h1><p>Confira sua internet para acessar o portal.</p><button onclick="location.reload()">Tentar novamente</button></main></html>`;

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || /^\/(api|games|jornadabiblica|_next)(\/|$)/.test(url.pathname)) return;
  event.respondWith(fetch(request).catch(() => new Response(offline, {
    status: 503, headers: {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}
  })));
});
