self.guardadas = []; self.onmessage = e => self.guardadas.push(e); // pedidos que chegam enquanto a biblioteca carrega
// Transcrição e separação de vozes no próprio aparelho. Os modelos são baixados uma vez e ficam guardados.
// No app das lojas tudo vem dentro do pacote (?local); na web, a biblioteca vem deste mesmo endereço (nada de programa de fora) e só os modelos são baixados, uma vez.
const LOCAL = location.search === '?local';
const { pipeline, AutoModel, AutoProcessor, env } = await import(LOCAL || !location.hostname.endsWith('github.io') ? '../vendor/transformers.min.js' : 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js');
env.allowLocalModels = LOCAL; env.allowRemoteModels = !LOCAL; env.useBrowserCache = !LOCAL; if (LOCAL) env.localModelPath = '/modelos/'; // endereço completo com https faz a biblioteca pular os arquivos de texto do modelo
const V = new URL('../vendor/', import.meta.url).href;
env.backends.onnx.wasm.wasmPaths = { mjs: V + 'ort-wasm-simd-threaded.asyncify.mjs', wasm: V + 'ort-wasm-simd-threaded.asyncify.wasm' };
env.backends.onnx.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;
const FALA = 'onnx-community/whisper-base', VOZ = 'onnx-community/wespeaker-voxceleb-resnet34-LM';
let pronto;
function carregar() {
  return pronto ||= (async () => {
    const arq = {}; const progress_callback = p => { if (p.status === 'progress' && p.total) { arq[p.file + p.name] = [p.loaded, p.total]; const v = Object.values(arq); postMessage({ t: 'baixando', feito: v.reduce((s, x) => s + x[0], 0), total: Math.max(92e6, v.reduce((s, x) => s + x[1], 0)) }); } };
    const fala = await pipeline('automatic-speech-recognition', FALA, { dtype: 'q8', device: 'wasm', progress_callback });
    const proc = await AutoProcessor.from_pretrained(VOZ, { progress_callback });
    const voz = await AutoModel.from_pretrained(VOZ, { dtype: 'q8', device: 'wasm', progress_callback });
    postMessage({ t: 'pronto' }); return { fala, proc, voz };
  })().catch(e => { pronto = null; throw e; });
}
const SR = 16000;
// corta em trechos de fala de até 26 s, sempre num silêncio, e ignora o que é só silêncio
function trechos(a) {
  const q = SR * .03 | 0, n = Math.floor(a.length / q), en = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * q; j < (i + 1) * q; j++) s += a[j] * a[j]; en[i] = Math.sqrt(s / q); }
  const o = [...en].sort((x, y) => x - y), piso = o[n * .1 | 0] || 0, pico = o[n * .95 | 0] || 0, lim = Math.max(.0025, piso + (pico - piso) * .09);
  const fala = []; let ini = -1, calado = 0;
  for (let i = 0; i < n; i++) { if (en[i] > lim) { if (ini < 0) ini = i; calado = 0; } else if (ini >= 0 && ++calado > 14) { fala.push([ini, i - calado + 1]); ini = -1; calado = 0; } }
  if (ini >= 0) fala.push([ini, n]);
  const out = [];
  for (let [x, y] of fala) { if (y - x < 6) continue; const u = out[out.length - 1];
    if (u && y - u[0] < 26 / .03 && x - u[1] < 60) { u[1] = y; continue; }
    while (y - x > 26 / .03) { let c = x + (18 / .03 | 0), m = c; for (let i = c; i < x + 26 / .03; i++) if (en[i] < en[m]) m = i; out.push([x, m]); x = m; }
    out.push([x, y]); }
  return out.map(([x, y]) => [Math.max(0, (x - 5) * q), Math.min(a.length, (y + 8) * q)]);
}
const cos = (a, b) => { let s = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { s += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return s / Math.sqrt(x * y || 1); };
function agrupar(vs) {
  // junta trechos parecidos até nenhum par passar do limite (ligação média)
  const g = vs.map((v, i) => ({ m: [i] })), S = vs.map(a => vs.map(b => cos(a.v, b.v)));
  const par = (a, b) => { let s = 0; for (const i of a.m) for (const j of b.m) s += S[i][j]; return s / a.m.length / b.m.length; };
  for (;;) { let b = [-1, 0, 0]; for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { const s = par(g[i], g[j]); if (s > b[0]) b = [s, i, j]; } if (b[0] < .42 || g.length < 2) break; g[b[1]].m.push(...g[b[2]].m); g.splice(b[2], 1); }
  return g.map(x => { const c = new Float32Array(vs[0].v.length); let d = 0; for (const i of x.m) { d += vs[i].d; for (let k = 0; k < c.length; k++) c[k] += vs[i].v[k] * vs[i].d; } return { c, d, m: x.m }; });
}
const abertas = new Map();
async function parte({ id, pcm, ini }) {
  const { fala, proc, voz } = await carregar();
  if (!abertas.has(id)) abertas.set(id, { falas: [], vets: [] });
  const { falas, vets } = abertas.get(id);
    for (const [x, y] of trechos(pcm)) {
      const a = pcm.slice(x, y), r = await fala(a, { language: 'portuguese', task: 'transcribe', return_timestamps: true, max_new_tokens: 400, no_repeat_ngram_size: 6 });
      const cs = r.chunks?.length ? r.chunks : [{ text: r.text, timestamp: [0, a.length / SR] }];
      for (const c of cs) {
        const texto = c.text.trim(); if (!/[\p{L}\d]/u.test(texto) || /^(legendas?|\[|\(|♪)|amara\.org/iu.test(texto)) continue;
        const s = Math.min(c.timestamp[0] ?? 0, a.length / SR), e = Math.min(c.timestamp[1] ?? a.length / SR, a.length / SR); if (e - s < .15) continue;
        const f = { s: ini / 1000 + x / SR + s, e: ini / 1000 + x / SR + e, texto, v: null }; falas.push(f);
        if (e - s >= .7) { const o = await voz(await proc(a.slice(s * SR | 0, e * SR | 0))); const t = Object.values(o)[0]; vets.push({ f, d: e - s, v: Float32Array.from(t.data) }); }
      }
      postMessage({ t: 'andamento', id, p: y / pcm.length });
    }
  postMessage({ t: 'parteok', id });
}
function juntar(id) {
  const { falas, vets } = abertas.get(id) || { falas: [], vets: [] }; abertas.delete(id);
  if (vets.length) {
    let g = agrupar(vets).sort((a, b) => b.d - a.d); const top = g.filter((x, i) => i === 0 || x.d > 3 || x.m.length > 2).slice(0, 8);
    for (const x of vets) { let b = 0, m = -2; top.forEach((t, i) => { const s = cos(x.v, t.c); if (s > m) { m = s; b = i; } }); x.f.v = 'v' + (b + 1); }
    const ordem = [...new Set(vets.map(x => x.f.v))]; for (const x of vets) x.f.v = 'V' + (ordem.indexOf(x.f.v) + 1);
  }
  let ant = 'V1'; for (const f of falas) f.v = f.v ? ant = f.v : ant;
  postMessage({ t: 'transcrito', id, falas });
}
let fila = Promise.resolve();
const tratar = ({ data: d }) => { fila = fila.then(() => d.t === 'carregar' ? carregar() : d.t === 'parte' ? parte(d) : juntar(d.id)).catch(e => { abertas.delete(d.id); postMessage({ t: 'erro', id: d.id, m: String(e?.message || e) }); }); };
onmessage = tratar; self.guardadas?.forEach(tratar);
