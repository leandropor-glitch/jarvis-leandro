// Correção estética: ao fim da palavra, alisa, assenta na linha e puxa cada letra
// reconhecida para um desenho limpo, sem trocar o traço da pessoa por uma fonte.
const NP = 40;
let modelos = null;
export function preparar(glifos) {
  modelos = [];
  for (const f of Object.values(glifos)) for (const [ch, [, st]] of Object.entries(f)) {
    if (!/[a-zA-Z0-9]/.test(ch) || !st.length) continue;
    const segs = st.map(s => { const p = []; for (let i = 0; i < s.length; i += 2) p.push([s[i], s[i + 1]]); return p; });
    const m = norma(nuvem(segs, NP)); const c = caixa(segs.flat());
    modelos.push({ ch, n: st.length, pts: m, den: denso(segs), cx: c });
  }
}
export function caixa(p) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return { x: a, y: b, X: c, Y: d, w: c - a, h: d - b }; }
const comp = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
export function reamostra(p, passo) {
  const out = [p[0].slice()]; let r = 0;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = passo - r;
    while (d <= L) { const t = d / L; out.push(a.map((v, k) => v + (b[k] - v) * t)); d += passo; }
    r = L - (d - passo);
  }
  const u = p[p.length - 1], z = out[out.length - 1];
  if (Math.hypot(u[0] - z[0], u[1] - z[1]) > passo * .3) out.push(u.slice());
  return out;
}
function nuvem(segs, n) { const L = segs.reduce((s, p) => s + comp(p), 0) || 1; let out = []; for (const s of segs) out = out.concat(reamostra(s, L / n)); return out; }
const denso = segs => segs.flatMap(s => reamostra(s, 1.2));
function norma(p) { const c = caixa(p), s = Math.max(c.w, c.h) || 1; return { p: p.map(([x, y]) => [(x - c.x - c.w / 2) / s, (y - c.y - c.h / 2) / s]), r: c.w / (c.h || 1) }; }
function dist(a, b) { let s = 0, mx = 0; for (const [x, y] of a) { let m = 9; for (const [u, v] of b) { const d = (x - u) ** 2 + (y - v) ** 2; if (d < m) m = d; } m = Math.sqrt(m); s += m; if (m > mx) mx = m; } return s / a.length * .8 + mx * .2; }
export function reconhecer(segs) {
  const u = norma(nuvem(segs, NP)); const res = new Map();
  for (const m of modelos) {
    const dr = Math.abs(Math.log((u.r + .12) / (m.pts.r + .12))); if (dr > .9) continue;
    const d = Math.max(dist(u.p, m.pts.p), dist(m.pts.p, u.p)) + dr * .02 + Math.abs(m.n - segs.length) * .004;
    const k = res.get(m.ch); if (!k || d < k.d) res.set(m.ch, { ch: m.ch, d, m });
  }
  return [...res.values()].sort((a, b) => a.d - b.d);
}
const PARES = ['ao0qd9gQOD', 'ec', 'uvnwUV', 'nhrm', 'iltj1I', 's5S', '2zZ', 'b6hG', 'g9qy', 'B8', 'DOPR', 'xXyYk'];
export function segura(r) {
  const a = r[0]; if (!a || a.d > .08) return null; const b = r.find(x => x.ch.toLowerCase() !== a.ch.toLowerCase()); if (!b) return a;
  return b.d - a.d > (PARES.some(p => p.includes(a.ch) && p.includes(b.ch)) ? .022 : .01) ? a : null;
}
function alisa(p, v = 2) {
  for (let k = 0; k < v; k++) { const q = p.map(a => a.slice()); for (let i = 1; i < p.length - 1; i++) for (const c of [0, 1]) p[i][c] = q[i - 1][c] * .25 + q[i][c] * .5 + q[i + 1][c] * .25; }
  return p;
}
const mediana = a => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
function letras(tr) {
  const it = tr.map((p, i) => ({ i: [i], c: caixa(p) })).sort((a, b) => a.c.x - b.c.x), out = [];
  for (const t of it) {
    const g = out.find(o => { const s = Math.min(o.c.X, t.c.X) - Math.max(o.c.x, t.c.x); return s > .3 * Math.max(1.5, Math.min(o.c.w, t.c.w)) || (Math.min(o.c.w, t.c.w) < 3 && s > -1); });
    if (g) { g.i.push(...t.i); const c = g.c, d = t.c; g.c = { x: Math.min(c.x, d.x), y: Math.min(c.y, d.y), X: Math.max(c.X, d.X), Y: Math.max(c.Y, d.Y) }; g.c.w = g.c.X - g.c.x; g.c.h = g.c.Y - g.c.y; }
    else out.push(t);
  }
  return out;
}
// tracos: [[x,y,p,...]] em coordenadas do papel. Devolve os traços corrigidos, ou null quando é desenho.
// linha: tamanho de letra esperado; pauta e origem: onde estão as linhas do papel, para assentar a palavra nelas
export function corrigir(tracos, linha, pauta = linha, origem = 0) {
  let tr = tracos.map(t => { const p = []; for (let i = 0; i < t.length; i += 3) p.push([t[i], t[i + 1], t[i + 2]]); return p; });
  const geral = caixa(tr.flat());
  if (geral.h > linha * 1.9 || (geral.h < linha * .18 && geral.w > linha) || geral.h < 2.5) return null;
  tr = tr.map(p => p.length < 3 || comp(p) < 3 ? p : alisa(reamostra(p, 1.3), 3));
  const gs = letras(tr), info = [];
  // base e inclinação da palavra
  const bases = gs.filter(g => g.c.h > geral.h * .3).map(g => [g.c.x + g.c.w / 2, g.c.Y]);
  if (bases.length > 2) {
    const inc = []; for (let i = 0; i < bases.length; i++) for (let j = i + 1; j < bases.length; j++) inc.push((bases[j][1] - bases[i][1]) / (bases[j][0] - bases[i][0] || 1));
    const m = Math.max(-.2, Math.min(.2, mediana(inc))) * .85, x0 = geral.x;
    for (const p of tr) for (const a of p) a[1] -= (a[0] - x0) * m;
  }
  for (const g of gs) {
    const segs = g.i.map(i => tr[i]), c = caixa(segs.flat());
    if (c.h < linha * .2 || c.w > c.h * 1.9) continue;
    const certa = segura(reconhecer(segs)); if (!certa) continue; g.ch = certa.ch; // na dúvida, só alisa: nunca troca uma letra por outra
    const f = .8, a = certa, M = a.m, k = M.cx;
    const alvo = M.den.map(([x, y]) => [c.x + (k.w > 1 ? (x - k.x) / k.w * c.w : c.w / 2), c.y + (y - k.y) / (k.h || 1) * c.h]);
    for (const p of segs) {
      const mov = p.map(([x, y]) => { let m = 1e9, r = null; for (const q of alvo) { const d = (x - q[0]) ** 2 + (y - q[1]) ** 2; if (d < m) { m = d; r = q; } } return m < (c.h * .3) ** 2 ? [(r[0] - x) * f, (r[1] - y) * f] : [0, 0]; });
      for (let i = 0; i < p.length; i++) { p[i][0] += mov[i][0]; p[i][1] += mov[i][1]; }
      if (p.length > 4) alisa(p, 2);
    }
    info.push(a.ch);
  }
  // pé de cada letra: as que descem (g, p, q, y, j) apoiam acima do fim do traço
  const med = gs.map(g => { const c = caixa(g.i.flatMap(i => tr[i])); return { g, c, pe: c.Y - (/[gpqyj]/.test(g.ch || '') ? c.h * .32 : 0) }; }).filter(m => m.c.h > geral.h * .3);
  if (med.length) {
    const base = mediana(med.map(m => m.pe)), baixas = med.filter(m => /[acemnorsuvwxz]/.test(m.g.ch || '') && m.c.h < linha * .95), hx = baixas.length > 1 ? mediana(baixas.map(m => m.c.h)) : 0;
    for (const m of med) {
      const dy = Math.abs(base - m.pe) < m.c.h * .3 ? (base - m.pe) * .85 : 0, k = hx && baixas.includes(m) && Math.abs(m.c.h - hx) < hx * .4 ? 1 + (hx / m.c.h - 1) * .75 : 1;
      for (const i of m.g.i) for (const a of tr[i]) a[1] = m.pe + (a[1] - m.pe) * k + dy;
    }
    const al = Math.round((base - origem) / pauta) * pauta + origem - 1.5, d = al - base; if (Math.abs(d) < linha * .42) for (const p of tr) for (const a of p) a[1] += d * .9;
  }
  return { tracos: tr.map(p => p.flatMap(a => [+a[0].toFixed(1), +a[1].toFixed(1), +a[2].toFixed(2)])), letras: info.join('') };
}
