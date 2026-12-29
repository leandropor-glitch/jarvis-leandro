// Porta de entrada dos aplicativos no domínio da Vinci: www.vinciautomacao.com/scopo, /leda e /felyx.
// Quem abre vê só este domínio. As páginas são buscadas na hospedagem e as chamadas passam por aqui, na mesma origem.
const HOSPEDAGEM = 'https://felyx-vinci.github.io/projeto-fx', DE_FORA = 'https://leandropor-glitch.github.io', API = 'https://ia.uservinci.com', LOGIN = 'https://scopo-login.leandropor.workers.dev';
const PASTAS = { '/scopo/': '/notes/', '/leda/': '/app-leda/', '/felyx/': '/app/', '/vinci/': '/vinci/', '/app-assets/': '/app-assets/', '/app/': '/app/' };
const ATALHOS = { '/scopo': '/scopo/', '/escopo': '/scopo/', '/escopo/': '/scopo/', '/leda': '/leda/', '/felyx': '/felyx/', '/felix': '/felyx/', '/felix/': '/felyx/' }, SOLTOS = new Set(['/cumprimento.js', '/iris.js', '/iris-sons.js', '/esqueci-senha.js']);
// só sai o que é página, estilo, imagem, som, letra ou modelo; documento e código de servidor nunca
const ABERTO = /(\/|\.(html|js|mjs|css|json|webmanifest|svg|png|jpe?g|webp|gif|ico|woff2?|ttf|wasm|onnx|bin|glb|gltf|hdr|mp3|m4a|wav|mp4|webm))$/i, CABECALHOS = ['content-type', 'authorization', 'accept', 'accept-language', 'user-agent', 'x-requested-with', 'x-vinci-session', 'x-vinci-app', 'x-vinci-casa', 'x-vinci-planta', 'x-file-size', 'idempotency-key', 'cf-connecting-ip'];
const FECHADO = /\.(md|ts|kt|swift|cjs|sh|py|gs|gradle|plist|jsonc|bak)$|\/\.|%2e|\.\.|backup|antes-|previa-controle|next-update|package(-lock)?\.json|CLAUDE|AGENTS|GEMINI|CONTINUAR/i;
// Política de conteúdo: só roda programa que veio deste domínio (ou com a impressão digital conferida aqui) e só fala com os serviços da lista.
const CDN = 'https://cdn.jsdelivr.net', REGRAS = {
  scopo: { script: `'self' 'wasm-unsafe-eval' blob:`, liga: `'self' blob: data: https://huggingface.co https://*.huggingface.co https://*.hf.co`, img: "'self' data: blob:", som: "'self' data: blob:", letra: "'self'", estilo: "'self' 'unsafe-inline'", quadro: "'self' blob:" },
  casa: { script: `'self' 'wasm-unsafe-eval' blob:`, liga: `'self' blob: data: https://ia.uservinci.com https://api.open-meteo.com https://api.binance.com https://fapi.binance.com https://www.binance.com https://api.frankfurter.app https://api.coingecko.com https://script.google.com https://script.googleusercontent.com https://commons.wikimedia.org https://api.liveavatar.com https://*.livekit.cloud wss://*.livekit.cloud https://api.simli.ai https://*.simli.ai wss://*.simli.ai https://generativelanguage.googleapis.com wss://generativelanguage.googleapis.com`, img: "'self' data: blob: https:", som: "'self' data: blob: https:", letra: "'self' data: https://fonts.gstatic.com", estilo: "'self' 'unsafe-inline' https://fonts.googleapis.com", quadro: "'self'" },
};
// bibliotecas de terceiros: versão fixa, guardadas neste mesmo site em /fixo/. Nada é buscado de fora.
const FIXO = { '/scopo/vendor/transformers.min.js': '/fixo/transformers-4.3.2.min.js' }, TROCAS = [[CDN + '/npm/livekit-client@2.9.0/+esm', '/fixo/livekit-2.9.0.js'], ['https://esm.sh/simli-client@3.2.0', '/fixo/simli-3.2.0.js']];
// freio por endereço de quem chama: 240 pedidos por minuto; nas entradas, 40
const ritmo = new Map(), freio = (k, max) => { const a = Date.now(); if (ritmo.size > 20000) for (const [q, v] of ritmo) if (v.ate < a) ritmo.delete(q); const f = ritmo.get(k); if (!f || f.ate < a) { ritmo.set(k, { n: 1, ate: a + 60e3 }); return true; } return ++f.n <= max; };
const digital = async s => "'sha256-" + btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))))) + "'";
async function politica(html, g) {
  const dentro = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1].replace(/\r\n?/g, '\n')).filter(s => s.trim()), gestos = [...html.matchAll(/\son[a-z]+="([^"]*)"/gi)].map(m => m[1]);
  const d = await Promise.all([...new Set([...dentro, ...gestos])].map(digital));
  return `default-src 'none'; script-src ${g.script} ${gestos.length ? "'unsafe-hashes' " : ''}${d.join(' ')}; connect-src ${g.liga}; img-src ${g.img}; media-src ${g.som}; font-src ${g.letra}; style-src ${g.estilo}; frame-src ${g.quadro}; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'; upgrade-insecure-requests`;
}
const diz = (s, t) => new Response(t, { status: s, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const base = h => { h.set('strict-transport-security', 'max-age=31536000'); h.set('x-content-type-options', 'nosniff'); h.set('referrer-policy', 'strict-origin-when-cross-origin'); h.set('x-frame-options', 'SAMEORIGIN'); };

export default {
  async fetch(r, env) {
    const u = new URL(r.url), p = u.pathname; if (ATALHOS[p]) return Response.redirect(u.origin + ATALHOS[p] + u.search, 301);
    const deApi = p.startsWith('/scopo/api/') ? [LOGIN, p.slice(10), env.LOGIN] : p.startsWith('/api/') || /^\/vinci\/noticias-(fotos\.json$|prints\/)/.test(p) ? [API, p, env.IA] : null; // as fotos das notícias são do servidor, atualizadas o dia todo
    if (deApi) {
      // só vale para página deste próprio domínio; pedido vindo de outro site é recusado aqui mesmo
      const o = r.headers.get('origin'), site = r.headers.get('sec-fetch-site'), app = deApi[0] === LOGIN ? ['scopo://localhost', 'https://appassets.androidplatform.net'].includes(o) : o === DE_FORA; // os aplicativos instalados se apresentam assim; site nenhum além do nosso consegue
      const foto = ['GET', 'HEAD'].includes(r.method) && /^\/vinci\/noticias-/.test(p); // foto de notícia é pública
      if (o && o !== u.origin && !app && !foto || !o && !foto && (!['GET', 'HEAD'].includes(r.method) || site !== 'same-origin' && !(r.headers.get('referer') || '').startsWith(u.origin + '/'))) return diz(403, 'Origem não permitida');
      if (deApi[0] === API && !foto) { const ip = r.headers.get('cf-connecting-ip') || '-'; if (!freio(ip, 240) || /login|senha|\/app\/?$/.test(p) && !freio('e' + ip, 150)) return diz(429, 'Muitos pedidos. Espere um minuto.'); }
      if (!/^(GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)$/.test(r.method)) return diz(405, 'Não permitido');
      if (deApi[1].startsWith('/fila')) return diz(404, 'Não encontrado');
      if (!deApi[2]) return diz(503, 'Em manutenção'); // sem a ligação interna, todos pareceriam o mesmo endereço e um travaria os outros
      const h = new Headers(); for (const k of app ? [...CABECALHOS, 'access-control-request-method', 'access-control-request-headers'] : CABECALHOS) if (r.headers.has(k)) h.set(k, r.headers.get(k)); if (!app) { if (o || r.method !== 'GET') h.set('origin', DE_FORA); } else h.set('origin', o);
      // o servidor da casa só enxerga o endereço da Cloudflare; aqui vai o de quem chamou, para o freio de lá contar pessoa por pessoa
      if (deApi[0] === API) h.set('user-agent', (h.get('user-agent') || 'vinci').replace(/ ?vcli\/\S*/g, '').slice(0, 400) + ' vcli/' + (r.headers.get('cf-connecting-ip') || '0.0.0.0'));
      const resp = await deApi[2].fetch(new Request(deApi[0] + deApi[1] + u.search, { method: r.method, headers: h, body: ['GET', 'HEAD'].includes(r.method) ? undefined : r.body, redirect: 'manual' })), s = new Headers(resp.headers);
      if (!app) for (const k of [...s.keys()]) if (k.startsWith('access-control-')) s.delete(k); s.set('cache-control', 'no-store'); s.set('x-content-type-options', 'nosniff'); return new Response(resp.body, { status: resp.status, headers: s });
    }
    const k = Object.keys(PASTAS).find(x => p.startsWith(x)); if (!k && !SOLTOS.has(p)) return env.ASSETS.fetch(r);
    if (r.method !== 'GET' && r.method !== 'HEAD') return diz(405, 'Não permitido'); let limpo; try { limpo = decodeURIComponent(p); } catch { return diz(400, 'Endereço inválido'); } if (!ABERTO.test(limpo) || FECHADO.test(p) || FECHADO.test(limpo) || /%/.test(limpo)) return diz(404, 'Não encontrado');
    if (FIXO[p]) { const f = await env.ASSETS.fetch(new Request(u.origin + FIXO[p])); if (!f.ok) return diz(502, 'Fora do ar por um instante. Tente de novo.'); const h = new Headers({ 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=604800', 'cross-origin-resource-policy': 'same-origin' }); base(h); return new Response(r.method === 'HEAD' ? null : f.body, { status: 200, headers: h }); }
    const f = await fetch(HOSPEDAGEM + (k ? PASTAS[k] + p.slice(k.length) : p) + u.search, { method: r.method, headers: { 'user-agent': 'vinci-dominio' }, redirect: 'manual', cf: { cacheTtl: /\/(vendor|fontes)\//.test(p) ? 86400 : 60 } });
    if (f.status >= 300 && f.status < 400) { const d0 = new URL(f.headers.get('location') || '/', HOSPEDAGEM + '/'), l = d0.origin === new URL(HOSPEDAGEM).origin ? d0.pathname.replace(/^\/projeto-fx/, '') : ''; const m = Object.entries(PASTAS).find(([, d]) => l.startsWith(d)); return m ? Response.redirect(u.origin + m[0] + l.slice(m[1].length), 302) : diz(404, 'Não encontrado'); }
    if (!f.ok) return diz(f.status === 404 ? 404 : 502, f.status === 404 ? 'Não encontrado' : 'Fora do ar por um instante. Tente de novo.');
    const tipo = f.headers.get('content-type') || 'application/octet-stream', h = new Headers({ 'content-type': tipo, 'cache-control': /\/(vendor|fontes)\//.test(p) ? 'public, max-age=604800' : 'no-cache, max-age=0, must-revalidate' }); base(h);
    h.set('permissions-policy', 'microphone=(self), camera=(self), display-capture=(self)'); if (k === '/scopo/') { h.set('cross-origin-opener-policy', 'same-origin'); h.set('cross-origin-embedder-policy', 'require-corp'); h.set('cross-origin-resource-policy', 'same-origin'); }
    if (!/text\/html|javascript|json/.test(tipo) || r.method === 'HEAD') return new Response(f.body, { status: 200, headers: h });
    let t = await f.text(); const O = u.origin;
    if (k === '/scopo/') t = t.replaceAll(LOGIN, O + '/scopo/api').replaceAll(HOSPEDAGEM + '/notes/', O + '/scopo/');
    else t = t.replaceAll(API + '/api', O + '/api').replaceAll(HOSPEDAGEM + '/app-leda/', O + '/leda/').replace(new RegExp(HOSPEDAGEM.replaceAll('.', '\\.') + '/(vinci|app-assets|app)/', 'g'), O + '/$1/').replaceAll(API + '/leda/', O + '/leda/').replaceAll(API + '/felyx/', O + '/felyx/').replaceAll(API + '/vinci/', O + '/vinci/'); for (const [de, para] of TROCAS) t = t.replaceAll(de, O + para);
    if (/text\/html/.test(tipo)) h.set('content-security-policy', await politica(t, k === '/scopo/' ? REGRAS.scopo : REGRAS.casa)); else if (/javascript/.test(tipo)) h.set('content-security-policy', await politica('', k === '/scopo/' ? REGRAS.scopo : REGRAS.casa)); // vale para o que roda em segundo plano
    return new Response(t, { status: 200, headers: h });
  },
};
