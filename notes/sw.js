const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/';
const V = 'codice-23', F = ['./', 'estilo.css', 'icone.png', 'js/app.js', 'js/tinta.js', 'js/gestos.js', 'js/pincel.js', 'js/caligrafia.js', 'js/banco.js', 'js/audio.js', 'js/analise.js', 'js/camera.js', 'js/dicas.js', 'js/exportar.js', 'js/nativo.js', 'js/elo.js', 'js/sinc.js', 'js/ouvido.js', 'js/glifos.json', 'fontes/shantell-sans-latin-wght-normal.woff2', 'fontes/hanken-grotesk-latin-wght-normal.woff2', 'vendor/ort-wasm-simd-threaded.asyncify.mjs', 'vendor/ort-wasm-simd-threaded.asyncify.wasm'];
// vendor é grande: entra no cache na primeira vez que a IA é usada
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.filter(x => !x.startsWith('vendor')))).then(() => skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('codice-') && k !== V).map(k => caches.delete(k)))).then(() => clients.claim())));
const isolar = r => { if (!r || r.status === 0) return r; const h = new Headers(r.headers); h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Embedder-Policy', 'require-corp'); h.set('Cross-Origin-Resource-Policy', 'same-origin'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }); };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // a biblioteca da IA tem versão fixa: depois de baixada, vale a cópia guardada
  if (e.request.url.startsWith(LIB)) return e.respondWith(caches.open(V).then(async c => { const g = await c.match(e.request.url); if (g) return g; const r = await fetch(e.request.url, { mode: 'cors', credentials: 'omit' }); if (r.ok) await c.put(e.request.url, r.clone()); return r; }));
  if (e.request.method !== 'GET' || u.origin !== location.origin || !e.request.url.startsWith(registration.scope)) return;
  const vend = u.pathname.includes('/vendor/');
  e.respondWith((async () => {
    const c = await caches.open(V); if (vend) { const g = await c.match(e.request); if (g) return isolar(g); }
    try { const r = await fetch(e.request, vend ? {} : { cache: 'no-cache' }); if (r.ok) e.waitUntil(c.put(e.request, r.clone()).catch(() => { })); return isolar(r); }
    catch (x) { const g = await c.match(e.request, { ignoreSearch: true }); if (g) return isolar(g); throw x; }
  })());
});
