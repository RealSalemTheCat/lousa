// Lousa: guarda o app e as fontes para funcionar sem internet
const VERSION = 'lousa-v262';
const SHELL = ['./', './index.html', './app.css', './app.js', './vendor/qrcode.js', './vendor/trystero.js', './vendor/jsqr.js', './palavras.js', './perguntas.js', './final.js', './vendor/three.min.js',
  './manifest.webmanifest', './icon-leque-192.png', './icon-leque-512.png', './icon-leque-mask-192.png', './icon-leque-mask-512.png', './icon-leque-180.png'];
self.addEventListener('install', e => {
  // cache:'reload' ignora o cache HTTP do navegador, para a versão nova não guardar arquivos velhos
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, {cache:'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== VERSION + '-fonts').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// rede primeiro (para receber atualizações) e a cópia guardada sem internet
const fresh = (req, key) => fetch(req, {cache:'no-cache'})
  .then(r => { if (r.ok){ const cp = r.clone(); caches.open(VERSION).then(c => c.put(key || req, cp)); } return r; })
  .catch(() => caches.match(key || req, {ignoreSearch:true}));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // fontes do Google: usa a cópia guardada e atualiza em segundo plano
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com'){
    e.respondWith(caches.open(VERSION + '-fonts').then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate'){ e.respondWith(fresh(req, './index.html')); return; }
  // o código do app muda a cada versão: rede primeiro; bibliotecas e imagens: cópia guardada primeiro
  if (/\/(app\.(js|css)|palavras\.js|perguntas\.js|final\.js|index\.html)$/.test(url.pathname)){ e.respondWith(fresh(req)); return; }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
