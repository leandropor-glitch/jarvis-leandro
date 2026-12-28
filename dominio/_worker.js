// Porta de entrada dos aplicativos no domínio da Vinci: www.vinciautomacao.com/scopo e /leda.
// Quem abre vê só este domínio. As páginas são buscadas na hospedagem e as chamadas passam por aqui, na mesma origem.
const HOSPEDAGEM = 'https://leandropor-glitch.github.io/jarvis-leandro', DE_FORA = 'https://leandropor-glitch.github.io', API = 'https://ia.uservinci.com', LOGIN = 'https://scopo-login.leandropor.workers.dev';
const PASTAS = { '/scopo/': '/notes/', '/leda/': '/app-leda/', '/felyx/': '/app/', '/vinci/': '/vinci/', '/app-assets/': '/app-assets/', '/app/': '/app/' };
const ATALHOS = { '/scopo': '/scopo/', '/escopo': '/scopo/', '/escopo/': '/scopo/', '/leda': '/leda/', '/felyx': '/felyx/', '/felix': '/felyx/', '/felix/': '/felyx/' }, SOLTOS = new Set(['/cumprimento.js', '/iris.js', '/iris-sons.js', '/esqueci-senha.js']);
// só sai o que é página, estilo, imagem, som, letra ou modelo; documento e código de servidor nunca
const ABERTO = /(\/|\.(html|js|mjs|css|json|webmanifest|svg|png|jpe?g|webp|gif|ico|woff2?|ttf|wasm|onnx|bin|glb|gltf|hdr|mp3|m4a|wav|mp4|webm))$/i, CABECALHOS = ['content-type', 'authorization', 'accept', 'accept-language', 'user-agent', 'x-requested-with', 'x-vinci-session', 'idempotency-key', 'cf-connecting-ip'];
const FECHADO = /\.(md|ts|kt|swift|cjs|sh|py|gs|gradle|plist|jsonc|bak)$|\/\.|%2e|\.\.|backup|antes-|package(-lock)?\.json|CLAUDE|AGENTS|GEMINI|CONTINUAR/i;
const diz = (s, t) => new Response(t, { status: s, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const base = h => { h.set('strict-transport-security', 'max-age=31536000'); h.set('x-content-type-options', 'nosniff'); h.set('referrer-policy', 'strict-origin-when-cross-origin'); h.set('x-frame-options', 'SAMEORIGIN'); };
const chamar = (ligacao, pedido) => ligacao ? ligacao.fetch(pedido) : fetch(pedido, { redirect: 'manual' }); // pela ligação interna, o endereço de quem chama é mantido (é o que freia tentativas)

export default {
  async fetch(r, env) {
    const u = new URL(r.url), p = u.pathname; if (ATALHOS[p]) return Response.redirect(u.origin + ATALHOS[p] + u.search, 301);
    const deApi = p.startsWith('/scopo/api/') ? [LOGIN, p.slice(10), env.LOGIN] : p.startsWith('/api/') || /^\/vinci\/noticias-(fotos\.json$|prints\/)/.test(p) ? [API, p, env.IA] : null; // as fotos das notícias são do servidor, atualizadas o dia todo
    if (deApi) {
      // só vale para página deste próprio domínio; pedido vindo de outro site é recusado aqui mesmo
      const o = r.headers.get('origin'), site = r.headers.get('sec-fetch-site'), app = ['scopo://localhost', 'https://appassets.androidplatform.net'].includes(o) && deApi[0] === LOGIN; if (o && o !== u.origin && !app || !o && (!['GET', 'HEAD'].includes(r.method) || site && site !== 'same-origin' && site !== 'none')) return diz(403, 'Origem não permitida');
      if (!/^(GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)$/.test(r.method)) return diz(405, 'Não permitido');
      if (deApi[1].startsWith('/fila')) return diz(404, 'Não encontrado');
      if (!deApi[2] && u.hostname.endsWith('vinciautomacao.com')) return diz(503, 'Em manutenção'); // sem a ligação interna, todos pareceriam o mesmo endereço e um travaria os outros
      const h = new Headers(); for (const k of CABECALHOS) if (r.headers.has(k)) h.set(k, r.headers.get(k)); if (!app) { if (o || r.method !== 'GET') h.set('origin', DE_FORA); } else h.set('origin', o);
      const resp = await chamar(deApi[2], new Request(deApi[0] + deApi[1] + u.search, { method: r.method, headers: h, body: ['GET', 'HEAD'].includes(r.method) ? undefined : r.body, redirect: 'manual' })), s = new Headers(resp.headers);
      if (!app) for (const k of [...s.keys()]) if (k.startsWith('access-control-')) s.delete(k); s.set('cache-control', 'no-store'); s.set('x-content-type-options', 'nosniff'); return new Response(resp.body, { status: resp.status, headers: s });
    }
    const k = Object.keys(PASTAS).find(x => p.startsWith(x)); if (!k && !SOLTOS.has(p)) return env.ASSETS.fetch(r);
    if (r.method !== 'GET' && r.method !== 'HEAD') return diz(405, 'Não permitido'); let limpo; try { limpo = decodeURIComponent(p); } catch { return diz(400, 'Endereço inválido'); } if (!ABERTO.test(limpo) || FECHADO.test(p) || FECHADO.test(limpo) || /%/.test(limpo)) return diz(404, 'Não encontrado');
    const f = await fetch(HOSPEDAGEM + (k ? PASTAS[k] + p.slice(k.length) : p) + u.search, { method: r.method, headers: { 'user-agent': 'vinci-dominio' }, redirect: 'manual', cf: { cacheTtl: /\/(vendor|fontes)\//.test(p) ? 86400 : 60 } });
    if (f.status >= 300 && f.status < 400) { const d0 = new URL(f.headers.get('location') || '/', HOSPEDAGEM + '/'), l = d0.origin === DE_FORA ? d0.pathname.replace(/^\/jarvis-leandro/, '') : ''; const m = Object.entries(PASTAS).find(([, d]) => l.startsWith(d)); return m ? Response.redirect(u.origin + m[0] + l.slice(m[1].length), 302) : diz(404, 'Não encontrado'); }
    if (!f.ok) return diz(f.status === 404 ? 404 : 502, f.status === 404 ? 'Não encontrado' : 'Fora do ar por um instante. Tente de novo.');
    const tipo = f.headers.get('content-type') || 'application/octet-stream', h = new Headers({ 'content-type': tipo, 'cache-control': /\/(vendor|fontes)\//.test(p) ? 'public, max-age=604800' : 'no-cache, max-age=0, must-revalidate' }); base(h);
    h.set('permissions-policy', 'microphone=(self), camera=(self), display-capture=(self)'); if (k === '/scopo/') { h.set('cross-origin-opener-policy', 'same-origin'); h.set('cross-origin-embedder-policy', 'require-corp'); h.set('cross-origin-resource-policy', 'same-origin'); }
    if (!/text\/html|javascript|json/.test(tipo) || r.method === 'HEAD') return new Response(f.body, { status: 200, headers: h });
    let t = await f.text(); const O = u.origin;
    if (k === '/scopo/') t = t.replaceAll(LOGIN, O + '/scopo/api').replaceAll(HOSPEDAGEM + '/notes/', O + '/scopo/');
    else t = t.replaceAll(API + '/api', O + '/api').replaceAll(HOSPEDAGEM + '/app-leda/', O + '/leda/').replace(new RegExp(HOSPEDAGEM.replaceAll('.', '\\.') + '/(vinci|app-assets|app)/', 'g'), O + '/$1/').replaceAll(API + '/leda/', O + '/leda/').replaceAll(API + '/felyx/', O + '/felyx/').replaceAll(API + '/vinci/', O + '/vinci/');
    return new Response(t, { status: 200, headers: h });
  },
};
