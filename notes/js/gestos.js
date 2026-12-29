// Gestos da caneta: rabiscar por cima apaga; segurar parado e arrastar abre ou fecha espaço.
const PASSO = 3;
function pontos(p) { // de três em três unidades: a velocidade da mão não muda a conta
  const o = [[p[0], p[1]]]; for (let i = 3; i < p.length; i += 3) { const u = o[o.length - 1], d = Math.hypot(p[i] - u[0], p[i + 1] - u[1]), n = Math.floor(d / PASSO); for (let k = 1; k <= n; k++) o.push([u[0] + (p[i] - u[0]) * k * PASSO / d, u[1] + (p[i + 1] - u[1]) * k * PASSO / d]); }
  return o;
}
// quantas vezes a mão foi e voltou num eixo; só conta a ida que anda pelo menos 40% do tamanho
function idas(q, cx, cy) {
  const v = q.map(([x, y]) => x * cx + y * cy), a = Math.min(...v), b = Math.max(...v), h = (b - a) * .4; if (b - a < 9) return 0;
  let n = 0, dir = 0, lo = v[0], hi = v[0]; for (const s of v) { if (dir >= 0) { if (s > hi) hi = s; if (!dir && s < lo) lo = s; if (!dir ? hi - s > h || s - lo > h : hi - s > h) { if (!dir && s - lo > h) { dir = 1; n = 1; hi = s; } else { dir = -1; n++; lo = s; } } } else { if (s < lo) lo = s; if (s - lo > h) { dir = 1; n++; hi = s; } } }
  return n;
}
function casco(q) {
  const s = [...q].sort((a, b) => a[0] - b[0] || a[1] - b[1]), vira = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), meia = l => { const r = []; for (const p of l) { while (r.length > 1 && vira(r[r.length - 2], r[r.length - 1], p) <= 0) r.pop(); r.push(p); } r.pop(); return r; };
  return [...meia(s), ...meia(s.reverse())];
}
function dentroDe(c, x, y) { let d = false; for (let i = 0, j = c.length - 1; i < c.length; j = i++) if ((c[i][1] > y) !== (c[j][1] > y) && x < (c[j][0] - c[i][0]) * (y - c[i][1]) / (c[j][1] - c[i][1]) + c[i][0]) d = !d; return d; }
const cruza = (a, b, c, d) => { const l = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0; return l(a, b, c) !== l(a, b, d) && l(c, d, a) !== l(c, d, b); };
const amostra = t => { if (t.txt == null) { const o = []; for (let i = 0; i < t.p.length; i += 3) o.push([t.p[i], t.p[i + 1]]); return o; } const [x, , , X] = t.p, y = t.y - t.tam * .25; return [0, .25, .5, .75, 1].map(k => [x + (X - x) * k, y]); };
// Devolve o que o rabisco cobriu, ou null quando ele é só um traço. Escrever em cima de papel vazio nunca apaga,
// e hachurar por dentro de um desenho não apaga o contorno.
export function rabiscou(p, tracos) {
  if (p.length < 24) return null; const q = pontos(p); if (Math.max(idas(q, 1, 0), idas(q, 0, 1), idas(q, .707, .707), idas(q, .707, -.707)) < 6) return null;
  const c = casco(q); if (c.length < 3) return null; const mx = c.reduce((s, a) => s + a[0], 0) / c.length, my = c.reduce((s, a) => s + a[1], 0) / c.length, miolo = c.map(([x, y]) => [mx + (x - mx) * .88, my + (y - my) * .88]), folga = c.map(([x, y]) => { const d = Math.hypot(x - mx, y - my) || 1; return [x + (x - mx) / d * 5, y + (y - my) / d * 5]; }); // quem rabisca não cobre a palavra certinho
  const parte = (o, k) => o.filter(([x, y]) => dentroDe(k, x, y)).length / o.length; let certo = false, cortes = 0; const leva = new Set();
  for (const t of tracos) {
    const o = amostra(t); if (parte(o, folga) < .6) continue; leva.add(t); if (t.k === 'marca') continue; if (parte(o, miolo) >= .6) certo = true;
    if (t.txt != null || o.length === 1) { cortes += t.txt != null ? 3 : 0; continue; } for (let i = 1; i < o.length && cortes < 3; i++) for (let k = 1; k < q.length; k++) if (cruza(o[i - 1], o[i], q[k - 1], q[k])) cortes++;
  }
  return certo && cortes >= 3 ? leva : null;
}
// O que anda quando se abre espaço em (x, y): o resto da linha, para o lado; as linhas de baixo, para baixo.
export function vizinhos(tracos, x, y, pauta, limites) {
  const lado = new Set(), baixo = new Set(); let esq = -1e9, cima = -1e9, dir = -1e9, ini = 1e9, fundo = -1e9, teto = 1e9;
  for (const t of tracos) {
    const b = limites(t.p), cy = (b.y + b.Y) / 2; if (cy > y + pauta * .5) { baixo.add(t); fundo = Math.max(fundo, b.Y); teto = Math.min(teto, b.y); } else cima = Math.max(cima, b.Y);
    if (Math.abs(cy - y) > pauta * .5 || b.Y - b.y > pauta * 1.9) continue; if ((b.x + b.X) / 2 > x) { lado.add(t); dir = Math.max(dir, b.X); ini = Math.min(ini, b.x); } else esq = Math.max(esq, b.X);
  }
  return { lado, baixo, esq, dir, ini, cima, fundo, teto };
}
