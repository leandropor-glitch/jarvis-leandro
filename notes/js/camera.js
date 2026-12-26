// Câmera própria para documentos. Abre só vídeo, então o microfone da reunião continua gravando.
export async function fotografar(raiz, toque) {
  const el = document.createElement('div'); el.className = 'camera';
  el.innerHTML = `<video playsinline muted autoplay></video><canvas hidden></canvas><svg hidden><polygon/><circle/><circle/><circle/><circle/></svg><div class="cam-pe"><button class="cam-sair">Fechar</button><button class="cam-tirar" aria-label="Fotografar"></button><button class="cam-usar" hidden>Usar</button></div>`;
  raiz.append(el); const $ = s => el.querySelector(s), v = $('video'), cv = $('canvas'), sv = $('svg'); let fluxo;
  const fim = r => { fluxo?.getTracks().forEach(t => t.stop()); el.remove(); return r; };
  try { fluxo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 2560 }, height: { ideal: 1440 } } }); v.srcObject = fluxo; await v.play(); } catch { return fim({ erro: 'A câmera está bloqueada. Libere a câmera para este site nos ajustes do navegador.' }); }
  return new Promise(ok => {
    let q, foto;
    $('.cam-sair').onclick = () => { if (foto) { foto = null; cv.hidden = true; sv.setAttribute('hidden', ''); v.hidden = false; $('.cam-tirar').hidden = false; $('.cam-usar').hidden = true; $('.cam-sair').textContent = 'Fechar'; } else ok(fim(null)); };
    const caixa = () => { const r = el.getBoundingClientRect(), H = r.height - 104, e = Math.min(r.width / cv.width, H / cv.height); return { e, x: (r.width - cv.width * e) / 2, y: (H - cv.height * e) / 2 }; };
    const pinta = () => { const b = caixa(); cv.style.cssText = `left:${b.x}px;top:${b.y}px;width:${cv.width * b.e}px;height:${cv.height * b.e}px`; const t = q.map(p => [b.x + p[0] * b.e, b.y + p[1] * b.e]); sv.querySelector('polygon').setAttribute('points', t.map(p => p.join()).join(' ')); sv.querySelectorAll('circle').forEach((c, i) => { c.setAttribute('cx', t[i][0]); c.setAttribute('cy', t[i][1]); c.setAttribute('r', 13); }); };
    $('.cam-tirar').onclick = () => {
      const k = Math.min(1, 2200 / Math.max(v.videoWidth, v.videoHeight)); cv.width = v.videoWidth * k; cv.height = v.videoHeight * k; cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height); toque();
      foto = true; q = cantos(cv); v.hidden = true; cv.hidden = false; sv.removeAttribute('hidden'); $('.cam-tirar').hidden = true; $('.cam-usar').hidden = false; $('.cam-sair').textContent = 'Refazer'; pinta();
    };
    let pega = -1;
    sv.onpointerdown = e => { const b = caixa(), r = el.getBoundingClientRect(), x = (e.clientX - r.left - b.x) / b.e, y = (e.clientY - r.top - b.y) / b.e; let m = 60 / b.e; q.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < m) { m = d; pega = i; } }); if (pega >= 0) sv.setPointerCapture(e.pointerId); };
    sv.onpointermove = e => { if (pega < 0) return; const b = caixa(), r = el.getBoundingClientRect(); q[pega] = [Math.max(0, Math.min(cv.width, (e.clientX - r.left - b.x) / b.e)), Math.max(0, Math.min(cv.height, (e.clientY - r.top - b.y) / b.e))]; pinta(); };
    sv.onpointerup = sv.onpointercancel = () => pega = -1;
    $('.cam-usar').onclick = () => endireitar(cv, q).toBlob(b => ok(fim({ blob: b })), 'image/jpeg', .86);
  });
}
function cantos(cv) {
  const k = 200 / Math.max(cv.width, cv.height), w = Math.round(cv.width * k), h = Math.round(cv.height * k), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(cv, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h), H = new Array(256).fill(0);
  for (let i = 0; i < g.length; i++) H[g[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10]++;
  let s = 0, sb = 0, nb = 0, mx = 0, lim = 128; H.forEach((n, i) => s += n * i); for (let i = 0; i < 256; i++) { nb += H[i]; if (!nb || nb === g.length) continue; sb += H[i] * i; const v = nb * (g.length - nb) * (sb / nb - (s - sb) / (g.length - nb)) ** 2; if (v > mx) { mx = v; lim = i; } }
  const vis = new Uint8Array(g.length); let melhor = [];
  for (let i = 0; i < g.length; i++) { if (vis[i] || g[i] <= lim) continue; const p = [i], a = []; vis[i] = 1; while (p.length) { const j = p.pop(), X = j % w; a.push(j); for (const n of [X ? j - 1 : -1, X < w - 1 ? j + 1 : -1, j - w, j + w]) if (n >= 0 && n < g.length && !vis[n] && g[n] > lim) { vis[n] = 1; p.push(n); } } if (a.length > melhor.length) melhor = a; }
  const e = [[1e9], [-1e9], [-1e9], [1e9]]; for (const j of melhor) { const X = j % w, Y = j / w | 0; if (X + Y < e[0][0]) e[0] = [X + Y, X, Y]; if (X - Y > e[1][0]) e[1] = [X - Y, X, Y]; if (X + Y > e[2][0]) e[2] = [X + Y, X, Y]; if (X - Y < e[3][0]) e[3] = [X - Y, X, Y]; }
  const q = e.map(p => [p[1] / k, p[2] / k]); let ar = 0; q.forEach((p, i) => { const n = q[(i + 1) % 4]; ar += p[0] * n[1] - n[0] * p[1]; }); ar = Math.abs(ar) / 2 / (cv.width * cv.height);
  const m = .05; return ar > .15 && ar < .97 ? q : [[m, m], [1 - m, m], [1 - m, 1 - m], [m, 1 - m]].map(p => [p[0] * cv.width, p[1] * cv.height]);
}
function endireitar(cv, q) {
  const L = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); let w = Math.max(L(q[0], q[1]), L(q[3], q[2])), h = Math.max(L(q[0], q[3]), L(q[1], q[2])); const k = Math.min(1, 1700 / Math.max(w, h)); w = Math.max(20, w * k | 0); h = Math.max(20, h * k | 0);
  // homografia do retângulo unitário para o quadrilátero
  const [a, b, c, d] = q, dx1 = b[0] - c[0], dx2 = d[0] - c[0], sx = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], sy = a[1] - b[1] + c[1] - d[1], D = dx1 * dy2 - dx2 * dy1 || 1, G = (sx * dy2 - dx2 * sy) / D, Hh = (dx1 * sy - sx * dy1) / D;
  const A = b[0] - a[0] + G * b[0], B = d[0] - a[0] + Hh * d[0], E = b[1] - a[1] + G * b[1], F = d[1] - a[1] + Hh * d[1];
  const S = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), o = document.createElement('canvas'); o.width = w; o.height = h; const x = o.getContext('2d'), O = x.createImageData(w, h), W = cv.width, hist = new Uint32Array(256);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / w, v = j / h, z = G * u + Hh * v + 1, X = Math.max(0, Math.min(W - 1.01, (A * u + B * v + a[0]) / z)), Y = Math.max(0, Math.min(cv.height - 1.01, (E * u + F * v + a[1]) / z)), X0 = X | 0, Y0 = Y | 0, fx = X - X0, fy = Y - Y0, p = (Y0 * W + X0) * 4, t = (j * w + i) * 4;
    for (let n = 0; n < 3; n++) O.data[t + n] = (S.data[p + n] * (1 - fx) + S.data[p + 4 + n] * fx) * (1 - fy) + (S.data[p + W * 4 + n] * (1 - fx) + S.data[p + W * 4 + 4 + n] * fx) * fy; O.data[t + 3] = 255; hist[O.data[t + 1]]++;
  }
  let n = 0, lo = 0, hi = 255; for (let i = 0; i < 256; i++) { n += hist[i]; if (n < w * h * .01) lo = i; if (n < w * h * .8) hi = i; } if (hi - lo > 50) { const T = new Uint8ClampedArray(256).map((_, i) => (i - lo) / (hi - lo) * 245); for (let i = 0; i < O.data.length; i += 4) for (let c = 0; c < 3; c++) O.data[i + c] = T[O.data[i + c]]; }
  x.putImageData(O, 0, 0); return o;
}
