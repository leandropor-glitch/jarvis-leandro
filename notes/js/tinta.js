// Lápis: cada traço é uma sequência de carimbos de grafite com grão.
const TAM = 28, N = 10;
const cache = new Map();
function rnd(s) { s = Math.imul(s ^ (s >>> 15), 2246822519); s = Math.imul(s ^ (s >>> 13), 3266489917); return ((s ^ (s >>> 16)) >>> 0) / 4294967296; }
function pontas(cor) {
  if (cache.has(cor)) return cache.get(cor);
  const [r, g, b] = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16));
  const lista = [];
  for (let k = 0; k < N; k++) {
    const c = document.createElement('canvas'); c.width = c.height = TAM;
    const x = c.getContext('2d'), im = x.createImageData(TAM, TAM);
    for (let j = 0; j < TAM; j++) for (let i = 0; i < TAM; i++) {
      const d = Math.hypot(i - TAM / 2 + .5, j - TAM / 2 + .5) / (TAM / 2);
      const grao = rnd((i >> 1) * 7919 + (j >> 1) * 104729 + k * 1299709);
      let a = d > 1 ? 0 : (1 - d ** 3) * (grao < .2 + d * .38 ? .12 : .55 + .45 * grao);
      const o = (j * TAM + i) * 4; im.data[o] = r; im.data[o + 1] = g; im.data[o + 2] = b; im.data[o + 3] = a * 255;
    }
    x.putImageData(im, 0, 0); lista.push(c);
  }
  cache.set(cor, lista); return lista;
}
// Desenhista incremental: o mesmo código serve ao vivo e ao redesenhar.
export class Lapis {
  constructor(ctx, cor, esc, larg = 2.3) { this.c = ctx; this.p = pontas(cor); this.e = esc; this.l = larg; this.n = 0; this.pts = []; this.resto = 0; }
  carimbo(x, y, pr) {
    const s = this.l * (.72 + pr * .62) * this.e, r = rnd(this.n * 31 + 7), q = rnd(this.n * 17 + 3);
    this.c.globalAlpha = Math.min(1, .42 + pr * .5);
    const jx = (r - .5) * s * .16, jy = (q - .5) * s * .16;
    this.c.drawImage(this.p[(this.n * 7 + (r * 10 | 0)) % N], x * this.e - s / 2 + jx, y * this.e - s / 2 + jy, s, s);
    this.n++;
  }
  ponto(x, y, pr) {
    const P = this.pts; P.push([x, y, pr]);
    if (P.length === 1) { this.carimbo(x, y, pr); this.carimbo(x, y, pr); return; }
    if (P.length === 2) { this.curva(P[0], P[0], meio(P[0], P[1])); return; }
    const [a, b, c] = P.slice(-3); this.curva(meio(a, b), b, meio(b, c));
  }
  fim() { const P = this.pts; if (P.length > 1) { const a = P[P.length - 2], b = P[P.length - 1]; this.curva(meio(a, b), b, b); } this.c.globalAlpha = 1; }
  curva(a, m, b) {
    const L = Math.hypot(m[0] - a[0], m[1] - a[1]) + Math.hypot(b[0] - m[0], b[1] - m[1]);
    const passo = this.l * .26; if (L < .001) return;
    let d = passo - this.resto;
    while (d <= L) {
      const t = d / L, u = 1 - t;
      this.carimbo(u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], u * u * a[1] + 2 * u * t * m[1] + t * t * b[1], a[2] + (b[2] - a[2]) * t);
      d += passo;
    }
    this.resto = L - (d - passo);
  }
}
const meio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
export function traco(ctx, p, cor, esc, larg) {
  const l = new Lapis(ctx, cor, esc, larg);
  for (let i = 0; i < p.length; i += 3) l.ponto(p[i], p[i + 1], p[i + 2]);
  l.fim();
}
// Escreve um texto com o lápis a partir de letras de traço único (logo e amostras).
export function escrever(glifos, texto, x, y, alt, semente = 1) {
  const e = alt / 64, out = []; let n = semente * 991;
  const j = a => (rnd(++n) - .5) * a;
  for (const ch of texto) {
    const g = glifos[ch]; if (!g) { x += 26 * e; continue; }
    const dx = j(1.5) * e, dy = j(5) * e, inc = j(.05);
    for (const s of g[1]) {
      const p = [];
      for (let i = 0; i < s.length; i += 2) {
        const X = s[i], Y = s[i + 1];
        if (i) { const ax = s[i - 2], ay = s[i - 1], k = Math.ceil(Math.hypot(X - ax, Y - ay) / 9); for (let q = 1; q < k; q++) p.push(x + dx + ((ax + (X - ax) * q / k) - (ay + (Y - ay) * q / k) * inc) * e, y + dy + (ay + (Y - ay) * q / k) * e, .5); }
        p.push(x + dx + (X - Y * inc + j(.8)) * e, y + dy + (Y + j(.8)) * e, .45 + .25 * rnd(++n));
      }
      out.push(p);
    }
    x += g[0] * e;
  }
  return { tracos: out, fim: x };
}
// Borracha: tira só a tinta por onde ela passou (de a até b) e parte o traço em pedaços, sem perder o minuto de cada um.
export function apagar(tracos, a, b, r) {
  const vx = b[0] - a[0], vy = b[1] - a[1], vv = vx * vx + vy * vy, dist = (x, y) => { const k = vv ? Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / vv)) : 0; return Math.hypot(x - a[0] - vx * k, y - a[1] - vy * k); };
  let mudou = false; const out = [];
  for (const t of tracos) {
    const p = t.p, partes = []; let atual = [], tocou = false;
    const poe = (x, y, q) => { if (dist(x, y) < r) { tocou = true; if (atual.length) partes.push(atual); atual = []; } else atual.push(x, y, q); };
    for (let i = 0; i < p.length; i += 3) {
      if (i) { // só perto da borracha o trecho entre dois pontos é conferido de perto
        const d = Math.hypot(p[i] - p[i - 3], p[i + 1] - p[i - 2]), n = dist((p[i] + p[i - 3]) / 2, (p[i + 1] + p[i - 2]) / 2) < r + d / 2 ? Math.ceil(d / 2) : 1;
        for (let k = 1; k < n; k++) { const u = k / n; poe(+(p[i - 3] + (p[i] - p[i - 3]) * u).toFixed(1), +(p[i - 2] + (p[i + 1] - p[i - 2]) * u).toFixed(1), +(p[i - 1] + (p[i + 2] - p[i - 1]) * u).toFixed(2)); }
      }
      poe(p[i], p[i + 1], p[i + 2]);
    }
    if (!tocou) { out.push(t); continue; }
    mudou = true; if (atual.length) partes.push(atual); for (const q of partes) if (q.length > 6) out.push({ ...t, p: q, b: null }); // farelo de um ou dois pontos some
  }
  return mudou ? out : null;
}
