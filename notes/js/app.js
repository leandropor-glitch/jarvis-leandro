import { Lapis, traco } from './tinta.js';
import * as cal from './caligrafia.js';
import { ler, todos, gravar } from './banco.js';
import { Gravador, Tocador, blobDe, pcm16k } from './audio.js';
import { analisar, sugerirNomes } from './analise.js';
import { fotografar } from './camera.js';
import * as ex from './exportar.js';
import { nativo, chamar, GravadorNativo, entregar } from './nativo.js';

const L = 34, MARGEM = 14;
const colE = () => MARGEM; // onde começa a coluna de escrita
const escuro = matchMedia('(prefers-color-scheme: dark)');
const corTinta = () => escuro.matches ? '#e9efee' : '#2c2e31';
const h = (t, a = {}, ...f) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) k.startsWith('on') ? e[k] = v : k === 'html' ? e.innerHTML = v : v === true ? e.setAttribute(k, '') : v !== false && v != null && e.setAttribute(k, v); e.append(...f.flat().filter(x => x != null && x !== false)); return e; };
const $ = s => document.querySelector(s);
const IC = {
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="4.6" width="6" height="9.6" rx="3"/><path d="M6.6 11.6a5.4 5.4 0 0 0 10.8 0M12 17v2.6"/></svg>',
  lista: '<svg viewBox="0 0 24 24"><path d="M5.5 9.4h13M5.5 14.6h8"/></svg>',
  foto: '<svg viewBox="0 0 24 24"><path d="M3.4 8.2h4l1.7-2.7h5.8l1.7 2.7h4v10.4H3.4z"/><circle cx="12" cy="13" r="3.4"/></svg>',
  fita: '<svg viewBox="0 0 24 24"><rect x="2.6" y="5.4" width="18.8" height="13.2" rx="1.6"/><path d="M5.4 8h13.2v5.6H5.4zM6.6 18.6l1.3-2.6h8.2l1.3 2.6M10.4 10.8h3.2"/><circle cx="8.7" cy="10.8" r="1.7"/><circle cx="15.3" cy="10.8" r="1.7"/></svg>',
  video: '<svg viewBox="0 0 24 24"><rect x="3" y="6.4" width="12.4" height="11.2" rx="1.6"/><path d="M15.4 10.8l5.4-3v8.4l-5.4-3z"/></svg>',
  doc: '<svg viewBox="0 0 24 24"><path d="M6 3.6h8l4 4v12.8H6zM14 3.6v4h4M9 12h6M9 15.4h6"/></svg>',
  linhas: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  quad: '<svg viewBox="0 0 24 24"><path d="M4.5 4.5h15v15h-15zM9.5 4.5v15M14.5 4.5v15M4.5 9.5h15M4.5 14.5h15"/></svg>',
  lapis: '<svg viewBox="0 0 24 24"><path d="M4.4 19.6l1-4.4L16.2 4.5l3.3 3.3L8.8 18.6zM14 6.8l3.2 3.2M5.4 15.2l3.4 3.4"/></svg>',
  tecl: '<svg viewBox="0 0 24 24"><rect x="2.8" y="6.4" width="18.4" height="11.4" rx="1.6"/><path d="M6 9.8h.1M9 9.8h.1M12 9.8h.1M15 9.8h.1M18 9.8h.1M6 12.4h.1M9 12.4h.1M12 12.4h.1M15 12.4h.1M18 12.4h.1M8 15.2h8"/></svg>',
  cam: '<svg viewBox="0 0 24 24"><path d="M3.4 8.2h4l1.7-2.7h5.8l1.7 2.7h4v10.4H3.4z"/><circle cx="12" cy="13" r="3.4"/></svg>',
  clipe: '<svg viewBox="0 0 24 24"><path d="M18.6 10.8l-7.3 7.3a4 4 0 0 1-5.7-5.7l8-8a2.7 2.7 0 0 1 3.8 3.8l-7.7 7.7a1.3 1.3 0 0 1-1.9-1.9l6.6-6.6"/></svg>',
};
// Só toque tátil, nunca som.
const swi = h('label', { class: 'tatil', 'aria-hidden': true, html: '<input type="checkbox" switch tabindex="-1">' }); document.body.append(swi);
function tatil(ms = 12) { if (nativo) chamar('tatil', { forte: ms > 14 }); else if (navigator.vibrate) navigator.vibrate(ms); else swi.click(); }
let tAviso; function aviso(t) { let a = $('.aviso') || document.body.appendChild(h('div', { class: 'aviso', role: 'status' })); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 4200); }

let nota, lapisOn = true, penVista = false, aba = 'caderno', book = false, esc = 1, vista = 0, els = [], tocador;
const notas = new Map();
const nova = () => { const fone = Math.min(innerWidth, innerHeight) < 600; return { id: crypto.randomUUID(), criada: Date.now(), titulo: '', local: '', W: fone ? 420 : 720, linhas: fone ? 11 : 27, papel: localStorage.getItem('scopo.papel') || 'linhas', paginas: [pagina()], audio: [], dur: 0, estado: 'aberta', vozes: {} }; };
const pagina = () => ({ tracos: [], texto: '', tl: {}, midias: [] });
const temAlgo = n => n.titulo || n.local || n.audio.length || n.paginas.some(p => p.tracos.length || p.texto || p.midias.length);
let tSalvar; function salvar(n = nota, ja) { if (!temAlgo(n)) return; notas.set(n.id, n); if (ja) return gravar('notas', n); clearTimeout(tSalvar); tSalvar = setTimeout(() => gravar('notas', n).catch(() => aviso('Sem espaço no aparelho para salvar.')), 350); }

// ---------- estrutura ----------
const mesa = h('main', { id: 'mesa' }), tela = h('section', { id: 'leitura', hidden: true }), abas = h('nav', { class: 'abas', hidden: true });
const dica = h('p', { class: 'dica', hidden: true }, 'Toque na anotação para ouvir aquele minuto.');
const elHora = h('span', { class: 'hora' }), elCrono = h('span', { class: 'crono' });
const bMic = h('button', { class: 'mic', 'aria-label': 'Gravar', html: IC.mic, onclick: alternarMic }), bStop = h('button', { class: 'stop', 'aria-label': 'Encerrar a reunião', onclick: encerrar }, 'stop');
const bSw = h('button', { class: 'chave', role: 'switch', 'aria-checked': 'false', 'aria-label': 'Trocar entre lápis e teclado', html: `<b></b><span>${IC.lapis}</span><span>${IC.tecl}</span>`, onclick: () => modo(!lapisOn) });
const bPapel = h('button', { class: 'chave', role: 'switch', 'aria-checked': 'false', 'aria-label': 'Trocar entre linhas e quadriculado', html: `<b></b><span>${IC.linhas}</span><span>${IC.quad}</span>`, onclick: () => { nota.papel = nota.papel === 'quad' ? 'linhas' : 'quad'; localStorage.setItem('scopo.papel', nota.papel); tatil(8); papel(); salvar(); } });
const papel = () => { const q = nota.papel === 'quad'; mesa.dataset.papel = q ? 'quad' : 'linhas'; bPapel.setAttribute('aria-checked', String(q)); };
const fArq = h('input', { type: 'file', multiple: true, hidden: true, onchange: e => { anexar([...e.target.files]); e.target.value = ''; } });
const pe = h('footer', { class: 'pe' }, h('button', { 'aria-label': 'Fotografar documento', html: IC.cam, onclick: abrirCamera }), bSw, bPapel, h('button', { 'aria-label': 'Anexar arquivo', html: IC.clipe, onclick: () => fArq.click() }), fArq);
const gaveta = h('aside', { class: 'gaveta', 'aria-label': 'Notas' }), veu = h('div', { class: 'veu', onclick: () => abrirGaveta(false) });
$('#app').append(h('header', { class: 'topo' }, h('button', { class: 'indice', 'aria-label': 'Abrir o índice de notas', html: IC.lista, onclick: () => abrirGaveta(true) }), h('div', { class: 'grav' }, elHora, bMic, elCrono, bStop)), abas, dica, mesa, tela, pe, veu, gaveta);

// ---------- papel ----------
function geometria() {
  const w = mesa.clientWidth, a = mesa.clientHeight; book = w > a && w >= 540;
  const H = nota.linhas * L; esc = book ? Math.min(w / 2 / nota.W, a / H) : Math.min(w, 900) / nota.W;
}
const obs = new IntersectionObserver(es => es.forEach(e => { const p = e.target._p; if (e.isIntersecting) pintar(p); else if (p) { p.cv.width = 0; p.pint = false; } }), { root: mesa, rootMargin: '60% 0px' });
function criarPag(i) {
  const p = nota.paginas[i], w = nota.W * esc, H = nota.linhas * L * esc, m = colE(nota) * esc + 6 * esc, topo = i ? 0 : 3;
  const cv = h('canvas'), ta = h('textarea', { 'aria-label': `Página ${i + 1}`, spellcheck: 'true', style: `top:${topo * L * esc}px;left:${m}px;width:${w - m - 12 * esc}px;height:${(nota.linhas - topo) * L * esc}px` });
  ta.value = p.texto; ta.oninput = () => digitou(i, ta);
  const el = h('div', { class: `pag ${i ? '' : 'capa'} ${book ? (i % 2 ? 'dir' : 'esq') : ''}`, style: `width:${w}px;height:${H}px;--l:${L * esc}px;--m:${colE(nota) * esc}px;--e:${esc}` }, h('div', { class: 'papel' }));
  if (!i) {
    const t = h('input', { class: 'titulo', placeholder: p.tracos.some(noTitulo) ? '' : 'Título', 'aria-label': 'Título', value: nota.titulo, oninput: e => { nota.titulo = e.target.value; salvar(); }, onchange: () => salvar(nota, true) });
    const lo = h('input', { placeholder: 'Local', 'aria-label': 'Local', value: nota.local, oninput: e => { nota.local = e.target.value; salvar(); } });
    el.append(h('div', { class: 'cab' }, t, h('div', { class: 'meta' }, h('span', {}, `${ex.dia(nota.criada)}  ${ex.hora(nota.criada)}`), lo)));
  }
  const mid = h('div', { class: 'midias' }); el.append(ta, mid, cv); const P = { i, el, cv, ta, mid, pint: false }; el._p = P; midias(P); return P;
}
const noTitulo = t => t.p[1] < L * 2.15;
function midias(P) {
  P.mid.replaceChildren(...nota.paginas[P.i].midias.map(m => {
    const e = h('button', { class: 'midia ' + (m.foto ? 'foto' : 'doc'), 'aria-label': m.nome, style: `left:${m.x * esc}px;top:${m.y * esc}px;width:${m.w * esc}px;height:${m.h * esc}px`, onclick: async () => { const b = await ler('arquivos', m.arq); if (b) verArquivo(nota, m.foto ? 'foto' : /^video/.test(b.type) ? 'video' : /^audio/.test(b.type) ? 'fita' : 'doc', { nome: m.nome, b }); } });
    if (m.foto) ler('arquivos', m.arq).then(b => b && e.append(h('img', { alt: m.nome, src: URL.createObjectURL(b) }))); else e.append(h('span', { html: IC.clipe }), m.nome); return e;
  }));
}
const dpr = () => Math.min(devicePixelRatio || 1, 2.5);
function pintar(P, area) {
  const d = dpr(), W = Math.round(nota.W * esc * d), H = Math.round(nota.linhas * L * esc * d), c = P.cv.getContext('2d'), k = esc * d;
  if (!area || P.cv.width !== W) { P.cv.width = W; P.cv.height = H; area = null; } P.pint = true;
  c.save(); if (area) { c.beginPath(); c.rect(area.x * k, area.y * k, (area.X - area.x) * k, (area.Y - area.y) * k); c.clip(); c.clearRect(0, 0, W, H); }
  for (const t of nota.paginas[P.i].tracos) { if (area) { const b = t.b ||= limites(t.p); if (b.X < area.x || b.x > area.X || b.Y < area.y || b.y > area.Y) continue; } traco(c, t.p, corTinta(), k); }
  c.restore();
}
function limites(p) { const b = { x: 1e9, y: 1e9, X: -1e9, Y: -1e9 }; for (let i = 0; i < p.length; i += 3) { b.x = Math.min(b.x, p[i]); b.X = Math.max(b.X, p[i]); b.y = Math.min(b.y, p[i + 1]); b.Y = Math.max(b.Y, p[i + 1]); } return b; }
const garantir = i => { while (nota.paginas.length <= i) nota.paginas.push(pagina()); };
function montar() {
  obs.disconnect(); geometria(); els = []; mesa.replaceChildren(); mesa.className = book ? 'livro' : 'folha';
  if (book) { vista = Math.min(vista, (nota.paginas.length - 1) >> 1); mostrarPar(); }
  else { porFolha = Math.max(1, Math.floor((mesa.clientHeight + 2) / (nota.linhas * L * esc))); garantir(porFolha * 2 - 1); while (nota.paginas.length % porFolha) nota.paginas.push(pagina()); nota.paginas.forEach((_, i) => porNaFolha(i)); }
  papel();
}
// em pé, cada tela é uma folha inteira; as páginas trocam na vertical, uma por vez
let porFolha = 1; const altFolha = () => mesa.clientHeight;
function porNaFolha(i) { const P = criarPag(i); els[i] = P; let f = mesa.lastElementChild; if (i % porFolha === 0) mesa.append(f = h('section', { class: 'folha-v', style: `height:${altFolha()}px;--l:${L * esc}px;--m:${colE(nota) * esc}px;--e:${esc}` }, h('div', { class: 'papel' }))); f.append(P.el); obs.observe(P.el); }
function irFolha(n, vel) { const a = altFolha(), de = mesa.scrollTop, ate = Math.max(0, n) * a, t0 = performance.now(), dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 180 + 160 * Math.min(1, Math.abs(ate - de) / a); cancelAnimationFrame(inercia); if (Math.abs(ate - de) > a * .3) tatil(6); const q = t => { const k = Math.min(1, (t - t0) / dur); mesa.scrollTop = de + (ate - de) * (1 - (1 - k) ** 3); if (k < 1) inercia = requestAnimationFrame(q); }; inercia = requestAnimationFrame(q); }
const par = i => { garantir(i); if (!els[i]) els[i] = criarPag(i); if (!els[i].pint) pintar(els[i]); return els[i].el; };
function mostrarPar() { mesa.replaceChildren(h('div', { class: 'aberto' }, par(vista * 2), par(vista * 2 + 1), h('i', { class: 'lombada' }))); }
function crescer(i) { if (book || i < nota.paginas.length - porFolha) return; for (let k = 0; k < porFolha; k++) { const n = nota.paginas.length; garantir(n); porNaFolha(n); } }
// virar a folha acompanhando o dedo
let folha = null;
function pegarFolha(d) {
  if (folha || (d < 0 && !vista)) return; const a = vista * 2, ab = mesa.firstElementChild, w = nota.W * esc;
  const [frente, verso, baixo] = d > 0 ? [par(a + 1), par(a + 2), par(a + 3)] : [par(a), par(a - 1), par(a - 2)];
  const f = h('div', { class: 'virando ' + (d > 0 ? 'vai' : 'vem'), style: `width:${w}px` }, h('div', {}, frente), h('div', {}, verso));
  d > 0 ? ab.append(baixo) : ab.prepend(baixo); ab.append(f); if (d > 0) baixo.style.order = 1; folha = { d, f, w, p: 0 }; girar(0);
}
function girar(p) { folha.p = Math.max(0, Math.min(1, p)); folha.f.style.transform = `rotateY(${-folha.d * 180 * folha.p}deg)`; folha.f.style.setProperty('--s', Math.sin(folha.p * Math.PI) * .5); }
function soltarFolha(vel = 0) {
  if (!folha) return; const F = folha, vai = F.p > .4 || vel > .35, de = F.p, ate = vai ? 1 : 0, t0 = performance.now(), dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 120 + 300 * Math.abs(ate - de);
  const q = t => { const k = Math.min(1, (t - t0) / dur), s = 1 - (1 - k) ** 3; girar(de + (ate - de) * s); if (k < 1) requestAnimationFrame(q); else { folha = null; els.forEach(P => P && (P.el.style.order = '')); if (vai) { vista += F.d; tatil(6); } mostrarPar(); } }; requestAnimationFrame(q);
}
function virar(d) { fecharPalavra(); pegarFolha(d); if (folha) { folha.p = .01; soltarFolha(1); } }

// ---------- lápis ----------
let vivo = null, palavra = null, tPal; const dedos = new Map(); let pan = null;
const alvo = e => { const el = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList?.contains('pag')); if (!el?._p) return null; const r = el.getBoundingClientRect(); return { P: el._p, r }; };
function pressao(e, v) { return e.pointerType === 'pen' && e.pressure ? .15 + e.pressure * .85 : Math.max(.3, .72 - v * .16); }
mesa.addEventListener('pointerdown', e => {
  if (folha && !pan) return; dedos.set(e.pointerId, e); if (e.pointerType === 'pen') penVista = true;
  if (!lapisOn) { if (book && e.pointerType === 'touch') pan = { x: e.clientX, y: e.clientY, id: e.pointerId, t: e.timeStamp, tecl: true }; return; }
  if (e.button > 0) return; e.preventDefault(); document.activeElement?.blur?.();
  const a = alvo(e), r = mesa.getBoundingClientRect(), dedo = e.pointerType === 'touch';
  const borda = dedo && a && (book ? (a.P.i % 2 ? a.r.right - e.clientX < 26 : e.clientX - a.r.left < Math.max(22, MARGEM * esc * .7)) : e.clientX - r.left < Math.max(22, MARGEM * esc * .8));
  if (dedo && (dedos.size > 1 || penVista || borda || !a)) { if (vivo) { vivo = null; if (els[pan?.pag]) 0; redesenharVivo(); } const m = centro(); pan = { x: m.x, y: m.y, t: e.timeStamp, sy: mesa.scrollTop, v: 0 }; cancelAnimationFrame(inercia); mesa.setPointerCapture(e.pointerId); return; }
  if (!a || pan) return; cancelAnimationFrame(inercia); mesa.setPointerCapture(e.pointerId); comecar(e, a);
});
const centro = () => { const v = [...dedos.values()]; return { x: v.reduce((s, e) => s + e.clientX, 0) / v.length, y: v.reduce((s, e) => s + e.clientY, 0) / v.length }; };
let ultimoVivo = null; function redesenharVivo() { if (ultimoVivo) pintar(ultimoVivo); }
function comecar(e, { P, r }) {
  const x = (e.clientX - r.left) / esc, y = (e.clientY - r.top) / esc;
  if (palavra) { const b = palavra.b, longe = palavra.P !== P || x > b.X + L * .62 || x < b.x - L * .62 || y > b.Y + L * .8 || y < b.y - L * .8; if (longe) fecharPalavra(); else clearTimeout(tPal); }
  if (!P.pint) pintar(P); const k = esc * dpr();
  vivo = { id: e.pointerId, P, r, p: [], lp: new Lapis(P.cv.getContext('2d'), corTinta(), k), t: e.timeStamp, u: null, rt: grav.ativo ? Math.round(grav.ms()) : null }; ultimoVivo = P; ponto(e);
}
function ponto(e) {
  const V = vivo, x = (e.clientX - V.r.left) / esc, y = (e.clientY - V.r.top) / esc; let v = 0;
  if (V.u) { const d = Math.hypot(x - V.u[0], y - V.u[1]); if (d < .5) return; v = d / Math.max(1, e.timeStamp - V.u[3]); }
  let pr = pressao(e, v); if (V.u) pr = V.u[2] * .7 + pr * .3; V.u = [x, y, pr, e.timeStamp]; V.p.push(+x.toFixed(1), +y.toFixed(1), +pr.toFixed(2)); V.lp.ponto(x, y, pr);
}
mesa.addEventListener('pointermove', e => {
  if (dedos.has(e.pointerId)) dedos.set(e.pointerId, e);
  if (vivo?.id === e.pointerId) { const c = e.getCoalescedEvents?.(); for (const q of c?.length ? c : [e]) ponto(q); return; }
  if (!pan || !dedos.has(e.pointerId)) return; const m = centro();
  if (book) { const dx = m.x - pan.x; if (!folha && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(m.y - pan.y)) { fecharPalavra(); pegarFolha(dx < 0 ? 1 : -1); } if (folha) girar(-folha.d * dx / (folha.w * 1.5)); pan.vx = Math.abs(dx) / Math.max(1, e.timeStamp - pan.t); }
  else { const y = pan.sy + pan.y - m.y; const dt = e.timeStamp - (pan.tm || pan.t); if (dt > 5) { pan.v = Math.max(-3, Math.min(3, (y - (pan.ys ?? pan.sy)) / dt)); pan.tm = e.timeStamp; pan.ys = y; } mesa.scrollTop = y; }
});
let inercia = 0;
const soltou = e => {
  dedos.delete(e.pointerId);
  if (vivo?.id === e.pointerId) {
    const V = vivo;
    if (nota.estado === 'pronta' && e.timeStamp - V.t < 350 && Math.hypot(V.u[0] - V.p[0], V.u[1] - V.p[1]) < 6) { const a = anotacaoEm(V.P.i, V.p[0], V.p[1]); if (a) { vivo = null; pintar(V.P); abrirMomento(a); return; } }
    vivo = null; V.lp.fim(); const t = { p: V.p, rt: V.rt }, pg = nota.paginas[V.P.i]; pg.tracos.push(t); if (!V.P.i && noTitulo(t)) { const i = V.P.el.querySelector('.titulo'); if (i) i.placeholder = ''; }
    const b = limites(t.p); if (!palavra) palavra = { P: V.P, t: [], b }; else palavra.b = { x: Math.min(palavra.b.x, b.x), y: Math.min(palavra.b.y, b.y), X: Math.max(palavra.b.X, b.X), Y: Math.max(palavra.b.Y, b.Y) }; palavra.t.push(t);
    clearTimeout(tPal); tPal = setTimeout(fecharPalavra, 900); crescer(V.P.i); salvar(); return;
  }
  if (pan && !dedos.size) { const q = pan; pan = null; if (folha) return soltarFolha(q.vx || 0); if (!book && !q.tecl) { const al = altFolha(), n0 = Math.round(q.sy / al), d = mesa.scrollTop - q.sy; irFolha(n0 + (Math.abs(d) > al * .14 || (Math.abs(q.v) > .35 && Math.abs(d) > 12) ? Math.sign(d) : 0)); } }
};
mesa.addEventListener('pointerup', soltou); mesa.addEventListener('pointercancel', e => { if (vivo?.id === e.pointerId) { vivo = null; redesenharVivo(); } soltou(e); });
mesa.addEventListener('scroll', () => { const u = els[els.length - 1]; if (!book && u && mesa.scrollTop + mesa.clientHeight * 1.6 > mesa.scrollHeight) crescer(nota.paginas.length - 1);   if (!lapisOn && !book && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { clearTimeout(tParou); tParou = setTimeout(() => { if (!pan && !dedos.size) irFolha(Math.round(mesa.scrollTop / altFolha())); }, 140); }
}, { passive: true }); let tParou;
addEventListener('keydown', e => { if (book && aba === 'caderno' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { if (e.key === 'ArrowRight') virar(1); if (e.key === 'ArrowLeft') virar(-1); } });
let tRoda = 0; mesa.addEventListener('wheel', e => { if (!book) { e.preventDefault(); if (e.timeStamp - tRoda > 420 && Math.abs(e.deltaY) > 8) { tRoda = e.timeStamp; irFolha(Math.round(mesa.scrollTop / altFolha()) + Math.sign(e.deltaY)); } return; } if (book && !folha && Math.abs(e.deltaX) > 24) virar(e.deltaX > 0 ? 1 : -1); }, { passive: false });
function fecharPalavra() {
  clearTimeout(tPal); const w = palavra; palavra = null; if (!w) return; const r = cal.corrigir(w.t.map(t => t.p), L); if (!r) return;
  w.t.forEach((t, i) => { t.p = r.tracos[i]; t.b = null; }); const n = w.t.map(t => limites(t.p)), a = { x: Math.min(w.b.x, ...n.map(b => b.x)) - 4, y: Math.min(w.b.y, ...n.map(b => b.y)) - 4, X: Math.max(w.b.X, ...n.map(b => b.X)) + 4, Y: Math.max(w.b.Y, ...n.map(b => b.Y)) + 4 };
  if (w.P.pint && els[w.P.i] === w.P) pintar(w.P, a); if (vivo && vivo.P === w.P) { const V = vivo; V.lp = new Lapis(w.P.cv.getContext('2d'), corTinta(), esc * dpr()); for (let i = 0; i < V.p.length; i += 3) V.lp.ponto(V.p[i], V.p[i + 1], V.p[i + 2]); } salvar();
}

// ---------- teclado ----------
function modo(l) { fecharPalavra(); lapisOn = l; bSw.setAttribute('aria-checked', String(!l)); document.body.classList.toggle('teclado', !l); tatil(8); if (l) document.activeElement?.blur?.(); else { const i = book ? vista * 2 : els.findIndex(P => P.el.getBoundingClientRect().bottom > mesa.getBoundingClientRect().top + 60); const ta = els[Math.max(0, i)]?.ta; ta?.focus({ preventScroll: true }); ta?.setSelectionRange(ta.value.length, ta.value.length); } }
function digitou(i, ta) {
  const p = nota.paginas[i]; if (ta.scrollHeight > ta.clientHeight + 4 && ta.selectionStart === ta.value.length) {
    let c = Math.max(ta.value.lastIndexOf(' ', ta.value.length - 2), ta.value.lastIndexOf('\n', ta.value.length - 1)); if (c < 0) c = ta.value.length - 1; const sobra = ta.value.slice(c + 1); ta.value = ta.value.slice(0, c); p.texto = ta.value; ta.scrollTop = 0;
    garantir(i + 1); if (book && i % 2) { vista++; mostrarPar(); } else if (!els[i + 1]) { book ? par(i + 1) : crescer(i); } const P = els[i + 1]; P.ta.value = sobra + (P.ta.value ? '\n' + P.ta.value : ''); nota.paginas[i + 1].texto = P.ta.value; P.ta.focus(); P.ta.setSelectionRange(sobra.length, sobra.length); if (!book && innerHeight === visualViewport?.height) irFolha(Math.floor((i + 1) / porFolha)); else P.el.scrollIntoView({ block: 'nearest' });
  } else p.texto = ta.value;
  if (grav.ativo) { const l = ta.value.slice(0, ta.selectionStart).split('\n').length - 1; p.tl[l] ??= Math.round(grav.ms()); } salvar();
}

// ---------- gravação ----------
const grav = new (nativo ? GravadorNativo : Gravador)(est => { if (est === 'caiu') aviso('O sistema tomou o microfone. Toque nele para continuar gravando.'); cabeca(); });
function cabeca() {
  const g = grav.ativo, tem = nota.estado === 'aberta' && nota.audio.length > 0; document.body.classList.toggle('gravando', g); bMic.setAttribute('aria-label', g ? 'Gravando. Toque para parar de gravar' : 'Gravar'); bMic.setAttribute('aria-pressed', String(g));
  elHora.hidden = !g; elCrono.hidden = bStop.hidden = !(g || tem); bMic.hidden = nota.estado !== 'aberta'; relogio();
}
function relogio() { if (grav.ativo) elHora.textContent = ex.hora(Date.now(), true); const t = ex.tempo((grav.ativo ? grav.ms() : nota?.dur || 0) / 1000); if (elCrono.textContent !== t) elCrono.textContent = t; }
setInterval(relogio, 250);
let ocupado = false;
async function alternarMic() {
  if (ocupado) return; ocupado = true; tatil();
  try { if (grav.ativo) await grav.pausar(); else { if (!nativo && !window.MediaRecorder) throw 0; await grav.iniciar(nota); salvar(nota, true); } } catch { aviso('O microfone está bloqueado. Libere o microfone para este site nos ajustes do navegador.'); } finally { ocupado = false; cabeca(); }
}
async function encerrar() {
  if (ocupado) return; ocupado = true; tatil(18); fecharPalavra(); const n = nota;
  const f = h('div', { class: 'fim', role: 'status', 'aria-label': 'Reunião guardada', html: '<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="46"/><path d="M40 61.5l14 14.5 27-31"/></svg>' }); document.body.append(f);
  try { await grav.pausar(); for (const x of n.extras || []) somarAudio(n, x); n.extras = []; n.estado = 'fila'; await salvar(n, true); } finally { ocupado = false; }
  processar(n); setTimeout(() => { tatil(18); }, 900); setTimeout(() => { abrir(nova()); abrirGaveta(true); f.classList.add('sai'); setTimeout(() => f.remove(), 300); }, 1750);
}

// ---------- IA no aparelho ----------
let ouvido, espera = {}, baixou = !!nativo || localStorage.getItem('codice.modelo') === '1', baixa = 0; const anda = {};
function trabalhador() {
  if (ouvido) return ouvido; ouvido = new Worker(new URL('./ouvido.js' + (nativo ? '?local' : ''), import.meta.url), { type: 'module' });
  ouvido.onmessage = ({ data: d }) => {
    if (d.t === 'baixando') { baixa = Math.min(.99, d.feito / d.total); progresso(); }
    else if (d.t === 'pronto') { baixou = true; localStorage.setItem('codice.modelo', '1'); progresso(); }
    else if (d.t === 'andamento') { const a = anda[d.id]; if (a) { a.p = d.p; progresso(); } }
    else if (d.t === 'parteok') espera[d.id]?.ok(); else if (d.t === 'transcrito') espera[d.id]?.ok(d.falas);
    else if (d.t === 'erro') { if (d.id) espera[d.id]?.no(new Error(d.m)); else progresso(d.m); }
  };
  ouvido.onerror = e => { for (const k in espera) espera[k].no(new Error(e.message || 'IA')); ouvido = null; }; return ouvido;
}
const pedir = (id, m, tr) => new Promise((ok, no) => { espera[id] = { ok, no }; trabalhador().postMessage(m, tr || []); });
let fila = Promise.resolve();
function processar(n) { fila = fila.then(() => processarJa(n)).catch(() => { }); }
async function processarJa(n) {
  anda[n.id] = { k: 0, n: n.audio.length, p: 0 }; n.erro = ''; progresso();
  try {
    let ok = 0;
    for (const s of n.audio) { let pcm; try { pcm = await pcm16k(await blobDe(s)); } catch { anda[n.id].k++; continue; } ok++; await pedir(n.id, { t: 'parte', id: n.id, pcm, ini: s.ini }, [pcm.buffer]); anda[n.id].k++; anda[n.id].p = 0; }
    if (!ok) throw new Error('áudio ilegível');
    n.falas = await pedir(n.id, { t: 'juntar', id: n.id }); const ids = [...new Set(n.falas.map(f => f.v))], sug = sugerirNomes(n.falas), ant = n.vozes; n.vozes = {};
    ids.forEach((v, i) => n.vozes[v] = { nome: sug[v] || ant[v]?.nome || `Pessoa ${i + 1}`, eu: ids.length === 1 && false }); n.fundo = null; n.validada = false; n.resumoValidado = ''; n.resumo = textoResumo(n, relatorio(n)); n.estado = 'pronta';
  } catch (e) { n.estado = 'erro'; n.erro = String(e.message || e); }
  delete anda[n.id]; await salvar(n, true); progresso(); if (nota?.id === n.id) abrir(n, n.estado === 'pronta' ? 'resumo' : aba);
}
function situacao(n) {
  const a = anda[n.id]; if (a) return !baixou ? `Baixando a IA do aparelho, ${Math.round(baixa * 100)}%` : `Transcrevendo, ${Math.min(99, Math.round((a.k + a.p) / a.n * 100))}%`;
  return n.estado === 'fila' ? 'Na fila para transcrever' : n.estado === 'erro' ? 'A transcrição falhou. Toque para tentar de novo' : n.estado === 'pronta' ? (n.validada ? 'Resumo validado' : 'Resumo pronto para validar') : '';
}
function progresso() { if (gaveta.classList.contains('on')) listar(); if (nota && nota.estado !== 'aberta' && nota.estado !== 'pronta') pintarLeitura(); const b = $('.baixa'); if (b) b.textContent = baixou ? 'IA do aparelho pronta. Funciona sem internet.' : baixa ? `Baixando a IA do aparelho, ${Math.round(baixa * 100)}%` : 'A IA do aparelho ainda não foi baixada (cerca de 90 MB).'; }
function anotacoes(n) {
  const out = []; n.paginas.forEach((p, i) => { p.texto.split('\n').forEach((t, l) => { if (t.trim() && p.tl[l] != null) out.push({ rt: p.tl[l], texto: t }); }); let g = null;
    for (const t of p.tracos) { if (t.rt == null) continue; if (g && t.rt - g.fim < 5000) { g.tracos.push(t.p); g.fim = t.rt; } else out.push(g = { rt: t.rt, fim: t.rt, tracos: [t.p], pag: i }); } for (const m of p.midias) if (m.rt != null) out.push({ rt: m.rt, midia: m }); });
  return out.sort((a, b) => a.rt - b.rt);
}
const relatorio = n => analisar({ falas: n.falas || [], vozes: n.vozes, notas: anotacoes(n) });
const textoResumo = (n, r) => r.resumo.length ? r.resumo.map(x => `${x.quem}: ${x.texto}`).join('\n') : (n.falas?.length ? 'A conversa foi curta demais para resumir. Veja a transcrição.' : 'Nenhuma fala foi reconhecida nesta gravação.');

// ---------- câmera e arquivos ----------
async function abrirCamera() { const r = await fotografar($('#app'), tatil); if (r?.erro) return aviso(r.erro); if (r?.blob) await porFoto(r.blob, `Documento ${ex.hora(Date.now())}.jpg`); }
function lugar(alt) {
  let i = book ? vista * 2 : Math.max(0, els.findIndex(P => P.el.getBoundingClientRect().bottom > mesa.getBoundingClientRect().top + mesa.clientHeight * .35)); const H = nota.linhas * L; alt = Math.min(alt, H - L);
  for (; ; i++) { garantir(i); const p = nota.paginas[i]; let y = i ? L * .4 : L * 3.3; for (const t of p.tracos) y = Math.max(y, limites(t.p).Y + 8); for (const m of p.midias) y = Math.max(y, m.y + m.h + 10); if (p.texto) y = Math.max(y, (p.texto.split('\n').length + (i ? 0 : 3)) * L + 8); if (y + alt <= H - 4) return { i, y, alt }; }
}
async function porMidia(blob, nome, w, alt, foto) { const arq = crypto.randomUUID(); await gravar('arquivos', blob, arq); const a = lugar(alt), k = a.alt / alt; nota.paginas[a.i].midias.push({ arq, nome, foto, x: colE(nota) + 10, y: a.y, w: foto ? w * k : w, h: a.alt, rt: grav.ativo ? Math.round(grav.ms()) : null }); salvar(); const sy = mesa.scrollTop; if (book) vista = a.i >> 1; montar(); if (!book) { mesa.scrollTop = sy; irFolha(Math.floor(a.i / porFolha)); } }
async function porFoto(b, nome) { const im = await createImageBitmap(b); const w = (nota.W - colE(nota)) * (nota.W < 500 ? .74 : .5); await porMidia(b, nome, w, w * im.height / im.width, true); im.close(); }
function somarAudio(n, x) { n.audio.push({ id: crypto.randomUUID(), arquivo: x.arq, ini: n.dur, dur: x.dur, n: 0, tipo: x.tipo, nome: x.nome }); n.dur += x.dur; }
const duracao = b => new Promise(ok => { const a = document.createElement('video'); a.preload = 'metadata'; a.onloadedmetadata = () => ok(isFinite(a.duration) ? a.duration * 1000 : 0); a.onerror = () => ok(0); a.src = URL.createObjectURL(b); });
async function anexar(fs) {
  let som = false; for (const f of fs) {
    if (/^(audio|video)\//.test(f.type)) { const arq = crypto.randomUUID(); await gravar('arquivos', f, arq); let dur = await duracao(f); if (!dur) try { dur = (await pcm16k(f)).length / 16; } catch { aviso(`Não consegui ler o som de ${f.name}.`); continue; } const x = { arq, dur, tipo: f.type, nome: f.name }; if (grav.ativo) (nota.extras ||= []).push(x); else { somarAudio(nota, x); som = true; } await porMidia(f, f.name, (nota.W - colE(nota)) * .8, L * 1.2, false); }
    else if (/^image\//.test(f.type)) await porFoto(f, f.name).catch(() => porMidia(f, f.name, (nota.W - colE(nota)) * .8, L * 1.2, false)); else await porMidia(f, f.name, (nota.W - colE(nota)) * .8, L * 1.2, false);
  }
  if (som) { const n = nota; n.estado = 'fila'; await salvar(n, true); abrir(n, 'resumo'); processar(n); }
}

// ---------- notas guardadas ----------
function abrirGaveta(on) { if (on) { fecharPalavra(); listar(); } gaveta.classList.toggle('on', on); veu.classList.toggle('on', on); gaveta.inert = !on; }
function miniTitulo(n) { const ts = n.paginas[0].tracos.filter(noTitulo); if (n.titulo || !ts.length) return null; const c = h('canvas', { class: 'mini', width: 460, height: 68 }), b = ts.map(t => limites(t.p)), x = Math.min(...b.map(q => q.x)) - 3, y = Math.min(...b.map(q => q.y)) - 3, X = Math.max(...b.map(q => q.X)), Y = Math.max(...b.map(q => q.Y)), k = Math.min(1.9, 440 / (X - x + 3), 62 / (Y - y + 3)), g = c.getContext('2d'); g.translate(-x * k, -y * k); ts.forEach(t => traco(g, t.p, corTinta(), k, 2.8)); return c; }
// ---------- arquivos da nota ----------
const peso = b => b < 1e6 ? `${Math.max(1, Math.round(b / 1e3))} KB` : `${(b / 1e6).toFixed(1).replace('.', ',')} MB`;
const temArquivos = n => n.audio.length || n.paginas.some(p => p.midias.length);
async function arquivosDe(n) {
  const g = { foto: [], fita: [], video: [], doc: [] }; let k = 0;
  for (const s of n.audio) if (!s.arquivo) { const b = await blobDe(s); g.fita.push({ nome: `Parte ${++k}`, b, dur: s.dur, ini: s.ini }); }
  for (const p of n.paginas) for (const m of p.midias) { const b = await ler('arquivos', m.arq); if (!b) continue; const a = n.audio.find(x => x.arquivo === m.arq); g[m.foto ? 'foto' : /^video/.test(b.type) ? 'video' : /^audio/.test(b.type) ? 'fita' : 'doc'].push({ nome: m.nome, b, dur: a?.dur, ini: a?.ini }); }
  if (k === 1) g.fita.find(a => a.nome === 'Parte 1').nome = 'Gravação'; return g;
}
function verArquivo(n, tipo, a) {
  if (tipo === 'doc' && nativo) return void entregar([new File([a.b], a.nome, { type: a.b.type })]); const u = URL.createObjectURL(a.b); if (tipo === 'doc') return void window.open(u);
  const m = tipo === 'foto' ? h('img', { src: u, alt: a.nome }) : tipo === 'video' ? h('video', { src: u, controls: true, playsinline: true }) : h('audio', { src: u, controls: true }), v = h('div', { class: 'visor', role: 'dialog', 'aria-label': a.nome }, h('header', {}, h('span', {}, a.nome), h('button', { onclick: () => { m.pause?.(); URL.revokeObjectURL(u); v.remove(); } }, 'Fechar')), m); document.body.append(v); m.play?.().catch(() => { });
}
const abertos = new Set();
async function desdobrar(n, cx) {
  const g = await arquivosDe(n), T = Object.values(g).flat().reduce((s, a) => s + a.b.size, 0), pl = (q, um, mais) => `${q} ${q > 1 ? mais : um}`;
  const rot = { foto: q => pl(q.length, 'foto', 'fotos'), fita: q => `${q.length > 1 && q.some(a => !/^(Parte|Gravação)/.test(a.nome)) ? pl(q.length, 'gravação', 'gravações') : 'Gravação'}, ${ex.tempo(q.reduce((s, a) => s + (a.dur || 0), 0) / 1000)}`, video: q => pl(q.length, 'vídeo', 'vídeos'), doc: q => pl(q.length, 'arquivo', 'arquivos') };
  cx.replaceChildren(...Object.entries(g).filter(([, q]) => q.length).map(([t, q]) => { const dentro = h('div', { class: 'itens-arq', hidden: true }, q.map(a => h('button', { onclick: () => verArquivo(n, t, a) }, t === 'foto' ? h('img', { alt: '', src: URL.createObjectURL(a.b) }) : null, h('span', {}, a.nome), h('small', {}, [a.dur ? ex.tempo(a.dur / 1000) : '', peso(a.b.size)].filter(Boolean).join(', '))))); return h('div', {}, h('button', { class: 'grupo', onclick: () => { if (q.length === 1) verArquivo(n, t, q[0]); else dentro.hidden = !dentro.hidden; } }, h('i', { html: IC[t] }), h('span', {}, rot[t](q)), h('small', {}, peso(q.reduce((s, a) => s + a.b.size, 0)))), dentro); }), h('p', { class: 'total' }, h('span', {}, 'Total da nota'), h('span', {}, peso(T))));
}
function listar() {
  const ns = [...notas.values()].filter(temAlgo).sort((a, b) => b.criada - a.criada);
  gaveta.replaceChildren(h('div', { class: 'g-topo' }, h('button', { class: 'indice', 'aria-label': 'Fechar o índice de notas', html: IC.lista, onclick: () => abrirGaveta(false) }), h('strong', {}, 'Scopo'), h('button', { class: 'nova', onclick: async () => { if (grav.ativo) return aviso('Encerre a gravação antes de abrir outra nota.'); abrir(nova()); abrirGaveta(false); } }, 'Nova nota')),
    h('div', { class: 'g-lista' }, ns.length ? ns.map(n => { const s = situacao(n); const cx = h('div', { class: 'arqs', hidden: !abertos.has(n.id) }); if (abertos.has(n.id)) desdobrar(n, cx); return h('div', { class: 'item' + (n.id === nota.id ? ' aqui' : '') }, h('button', { class: 'nome', onclick: () => { if (grav.ativo && n.id !== nota.id) return aviso('Encerre a gravação antes de abrir outra nota.'); if (n.estado === 'erro' && !anda[n.id]) { n.estado = 'fila'; processar(n); } abrir(n, n.estado === 'aberta' ? 'caderno' : 'resumo'); abrirGaveta(false); } }, miniTitulo(n) || h('b', {}, ex.nomeDa(n)), h('small', {}, [`${ex.dia(n.criada)} ${ex.hora(n.criada)}`, n.dur ? ex.tempo(n.dur / 1000) : ''].filter(Boolean).join(', ')), s ? h('small', { class: 'sit' }, s) : null), temArquivos(n) ? h('button', { class: 'clipe', 'aria-label': 'Ver os arquivos da nota', 'aria-expanded': String(abertos.has(n.id)), html: IC.clipe, onclick: e => { const on = !abertos.has(n.id); abertos[on ? 'add' : 'delete'](n.id); cx.hidden = !on; e.currentTarget.setAttribute('aria-expanded', String(on)); if (on) desdobrar(n, cx); } }) : null, cx); }) : h('p', {}, 'Suas reuniões aparecem aqui quando você encerrar a primeira.')),
    h('div', { class: 'g-pe' }, h('small', { class: 'baixa' }))); progressoTexto();
}
function progressoTexto() { const b = $('.baixa'); if (b) b.textContent = baixou ? 'IA do aparelho pronta. Funciona sem internet.' : baixa ? `Baixando a IA do aparelho, ${Math.round(baixa * 100)}%` : 'A IA do aparelho ainda não foi baixada (cerca de 90 MB).'; }
function abrir(n, ab = 'caderno') { fecharPalavra(); tocador?.parar(); if (nota?.id !== n.id) { vista = 0; tocador = null; } nota = n; aba = n.estado === 'aberta' ? 'caderno' : ab; els = []; pintarAbas(); if (aba === 'caderno') { montar(); mesa.scrollTop = 0; } else pintarLeitura(); cabeca(); }
const ABAS = { caderno: 'Caderno', resumo: 'Resumo', transcricao: 'Transcrição', relatorio: 'Relatório' };
function pintarAbas() {
  const tem = nota.estado !== 'aberta'; abas.hidden = !tem; document.body.classList.toggle('com-abas', tem); const cad = aba === 'caderno'; mesa.hidden = !cad; pe.hidden = !cad; tela.hidden = cad; dica.hidden = !(cad && nota.estado === 'pronta' && anotacoes(nota).length);
  if (tem) abas.replaceChildren(...Object.entries(ABAS).map(([k, t]) => h('button', { 'aria-current': k === aba ? 'page' : false, onclick: () => { aba = k; pintarAbas(); if (k === 'caderno') montar(); else { pintarLeitura(); tela.scrollTop = 0; } } }, t)));
}

// ---------- o momento: do rabisco para a conversa ----------
const ANTES = 60, DEPOIS = 15;
function anotacaoEm(i, x, y) {
  const p = nota.paginas[i]; let m = 13, a = null;
  for (const t of p.tracos) { if (t.rt == null) continue; for (let k = 0; k < t.p.length; k += 3) { const d = Math.hypot(t.p[k] - x, t.p[k + 1] - y); if (d < m) { m = d; a = t; } } }
  if (a) { const c = q => { const b = limites(q.p); return (b.y + b.Y) / 2; }, y0 = c(a), mesma = p.tracos.filter(t => t.rt != null && Math.abs(c(t) - y0) < L * .8 && Math.abs(t.rt - a.rt) < 20000).sort((u, v) => u.rt - v.rt); return { rt: mesma[0].rt, tracos: mesma.map(t => t.p) }; }
  const f = p.midias.find(q => q.rt != null && x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h); if (f) return { rt: f.rt, midia: f };
  const l = Math.floor(y / L) - (i ? 0 : 3), tx = p.texto.split('\n')[l]; return tx?.trim() && p.tl[l] != null && x > colE(nota) ? { rt: p.tl[l], texto: tx } : null;
}
function abrirMomento(a) {
  document.querySelector('.momento')?.remove(); const n = nota, t = a.rt / 1000, de = Math.max(0, t - ANTES), ate = Math.min(n.dur / 1000, t + DEPOIS), fs = n.falas.filter(f => f.e > de && f.s < ate);
  const hora = fs.filter(f => f.s <= t + 1).pop(), temas = analisar({ falas: fs, vozes: n.vozes }).temas.slice(0, 4), nm = f => n.vozes[f.v]?.nome || f.v; tatil(8); tocador ||= new Tocador(n);
  const fechar = () => { tocador?.parar(); veuM.remove(); }, b = h('button', { class: 'cheio', onclick: () => { if (b.dataset.on) return tocador.parar(); b.dataset.on = 1; b.textContent = 'Parar'; tocador.aoParar = () => { delete b.dataset.on; b.textContent = rot; }; tocador.tocar(de, ate); } }), rot = t > ANTES ? 'Ouvir desde 1 minuto antes' : 'Ouvir desde o começo'; b.textContent = rot;
  const veuM = h('div', { class: 'momento', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'O momento da anotação', onclick: e => { if (e.target === veuM) fechar(); } }, h('div', {},
    h('header', {}, h('strong', {}, `Você anotou aos ${ex.tempo(t)}`), h('button', { onclick: fechar }, 'Fechar')), a.texto ? h('p', { class: 'mao' }, a.texto) : a.midia ? h('p', {}, a.midia.nome) : recorte(a.tracos),
    hora ? h('p', { class: 'contexto' }, t - hora.e > 4 ? `Pouco antes, ${nm(hora)} disse: ` : `Nessa hora, ${nm(hora)} dizia: `, h('q', {}, hora.texto)) : h('p', { class: 'nada' }, 'Ninguém falou no minuto anterior.'), temas.length ? h('p', { class: 'nada' }, 'Assunto: ' + temas.join(', ')) : null, b,
    h('div', { class: 'fala-lista' }, fs.map(f => h('div', { class: 'fala' + (f === hora ? ' agora' : '') }, h('button', { class: 'ouvir', onclick: () => tocador.tocar(f.s, ate) }, ex.tempo(f.s)), h('div', {}, h('b', {}, nm(f)), h('p', {}, f.texto)))))));
  document.body.append(veuM); b.focus();
}

// ---------- leitura da reunião ----------
const sec = (t, ...f) => h('section', {}, h('h2', {}, t), ...f);
const ouvir = (s, ate, rot) => h('button', { class: 'ouvir', 'aria-label': `Ouvir a partir de ${ex.tempo(s)}`, onclick: () => { tocador ||= new Tocador(nota); tocador.tocar(s, ate); } }, rot || ex.tempo(s));
const quandoTx = q => Array.isArray(q) ? q.join(', ') : q || '';
const linhas = (xs, vazio) => xs?.length ? h('ul', { class: 'itens' }, xs.map(x => typeof x === 'string' ? h('li', {}, x) : h('li', {}, x.quem ? h('b', {}, x.quem + ' ') : null, x.texto, quandoTx(x.quando) ? h('em', {}, quandoTx(x.quando)) : null, x.s != null ? ouvir(Math.max(0, x.s - 1)) : null))) : h('p', { class: 'nada' }, vazio);
async function pintarLeitura() {
  if (aba === 'caderno') return; const n = nota;
  if (n.estado !== 'pronta') { tela.replaceChildren(h('div', { class: 'aguarde' }, h('p', {}, situacao(n)), n.estado === 'erro' && !anda[n.id] ? h('div', {}, h('button', { class: 'cheio', onclick: () => { n.estado = 'fila'; processar(n); } }, 'Tentar de novo'), h('small', {}, `O áudio está guardado. Motivo: ${n.erro}`)) : h('small', {}, 'O áudio já está guardado. Deixe o aplicativo aberto até terminar.'))); return; }
  const r = relatorio(n), d = n.fundo || {}, pessoas = Object.fromEntries((await todos('pessoas')).map(p => [p.nome, p])); if (nota !== n || aba === 'caderno') return;
  const refazer = () => { const novo = relatorio(n); if (!n.fundo && !n.validada && !n.resumoEditado) n.resumo = textoResumo(n, novo); salvar(n, true); pintarLeitura(); };
  const partes = h('div', { class: 'vozes' }, r.participantes.map(p => { const f = [...n.falas].filter(x => x.v === p.v).sort((a, b) => b.texto.length - a.texto.length)[0]; return h('div', { class: p.eu ? 'eu' : '' }, h('input', { 'aria-label': 'Nome do participante', value: p.nome, onchange: e => { const nm = e.target.value.trim(); if (!nm) return; const velho = n.vozes[p.v].nome; n.vozes[p.v].nome = nm; if (n.resumo) n.resumo = n.resumo.split('\n').map(l => l.startsWith(velho + ':') ? nm + l.slice(velho.length) : l).join('\n'); refazer(); } }), h('button', { class: 'sou', 'aria-pressed': String(p.eu), onclick: () => { for (const v in n.vozes) n.vozes[v].eu = v === p.v && !p.eu; refazer(); } }, p.eu ? 'Sou eu' : 'Esta voz é a minha'), h('p', {}, `“${f.texto}”`, ouvir(f.s, f.e + .4))); }));
  const pergunta = !r.temEu && r.participantes.length ? sec('Qual dessas vozes é a sua?', h('p', { class: 'nada' }, 'Marque a sua para separar o que você prometeu do que prometeram a você.'), partes) : null;
  let c;
  if (aba === 'transcricao') {
    const an = anotacoes(n), it = [...n.falas.map(f => ({ s: f.s, f })), ...an.map(a => ({ s: a.rt / 1000, a }))].sort((a, b) => a.s - b.s);
    c = [h('div', { class: 'fala-lista' }, it.map(({ f, a }) => f ? h('div', { class: 'fala' + (n.vozes[f.v]?.eu ? ' eu' : '') }, ouvir(f.s), h('div', {}, h('b', {}, n.vozes[f.v]?.nome || f.v), h('p', {}, f.texto))) : h('div', { class: 'fala anotou' }, ouvir(a.rt / 1000), h('div', {}, h('button', { class: 'ouvir ver', onclick: () => abrirMomento(a) }, 'Ver o momento'), h('b', {}, 'No caderno'), a.texto ? h('p', { class: 'mao' }, a.texto) : a.midia ? h('p', {}, a.midia.nome) : recorte(a.tracos))))), n.falas.length ? null : h('p', { class: 'nada' }, 'Nenhuma fala foi reconhecida nesta gravação.')];
  } else if (aba === 'resumo') {
    const tx = h('textarea', { class: 'resumo', 'aria-label': 'Resumo da reunião', oninput: e => { n.resumo = e.target.value; n.resumoEditado = true; n.validada = false; alt(tx); salvar(n); } }); tx.value = n.resumo;
    c = [pergunta, sec('Resumo', tx, n.validada ? null : h('button', { class: 'cheio', onclick: () => { n.validada = true; n.resumoValidado = n.resumo; n.obs = false; tatil(); salvar(n, true); pintarLeitura(); } }, 'Validar resumo')),
      n.validada && !n.obs ? h('div', { class: 'pergunta' }, h('h2', {}, 'Jogar esta nota no Obsidian?'), h('div', {}, h('button', { class: 'cheio', onclick: () => paraObsidian(n, r) }, 'Jogar no Obsidian'), h('button', { onclick: () => baixar(new Blob([''], {}), n, r) }, 'Baixar o arquivo'), h('button', { onclick: () => { n.obs = 'nao'; salvar(n, true); pintarLeitura(); } }, 'Agora não'))) : n.validada ? h('button', { onclick: () => { n.obs = false; pintarLeitura(); } }, 'Mandar para o Obsidian') : null,
      sec('Agendado', linhas(d.agendado?.length ? d.agendado : r.agendado, 'Nenhuma data foi combinada.')), sec('Você ficou de retornar', linhas(d.devo?.length ? d.devo : r.devo, r.temEu ? 'Você não prometeu nada.' : 'Marque a sua voz para ver.')), sec('Ficaram de retornar a você', linhas(d.devem?.length ? d.devem : r.devem, 'Ninguém prometeu retorno.')), fundo(n, r)];
    requestAnimationFrame(() => alt(tx));
  } else {
    const E = d.entendi && Object.values(d.entendi).some(x => x.length) ? d.entendi : r.entendi, nm = { decisoes: 'Decidido', necessidades: 'O que precisam', valores: 'Valores e medidas', duvidas: 'Em aberto' };
    c = [pergunta || sec('Participantes', partes), sec('O que eu entendi', ...Object.entries(nm).filter(([k]) => E[k]?.length).map(([k, t]) => [h('h3', {}, t), linhas(E[k], '')]).flat(), Object.values(E).some(x => x.length) ? null : h('p', { class: 'nada' }, 'Não encontrei decisão, pedido nem valor nesta conversa.')),
      sec('Agendado', linhas(d.agendado?.length ? d.agendado : r.agendado, 'Nenhuma data foi combinada.')), sec('Você ficou de retornar', linhas(d.devo?.length ? d.devo : r.devo, r.temEu ? 'Você não prometeu nada.' : 'Marque a sua voz para ver.')), sec('Ficaram de retornar a você', linhas(d.devem?.length ? d.devem : r.devem, 'Ninguém prometeu retorno.')),
      sec('Perfil psicológico', h('p', { class: 'nada' }, d.participantes ? 'Leitura feita pela sua IA, a partir do que foi dito.' : 'Primeira leitura, só pelo que foi dito. Não é diagnóstico.'), r.perfis.map(p => perfil(p, d.participantes?.find(x => x.nome.toLowerCase() === p.nome.toLowerCase()), pessoas[p.nome])), r.perfis.length ? null : h('p', { class: 'nada' }, 'Não há outro participante nesta gravação.')), fundo(n, r)];
  }
  tela.replaceChildren(h('article', {}, h('header', {}, miniTitulo(n), h('input', { class: 't-titulo', 'aria-label': 'Título da nota', placeholder: 'Dê um nome à nota', value: n.titulo, onchange: e => { n.titulo = e.target.value; salvar(n, true); } }), h('p', {}, [ex.dia(n.criada), ex.hora(n.criada), n.local, n.dur ? ex.tempo(n.dur / 1000) : ''].filter(Boolean).join(', '))), ...c.filter(Boolean)));
}
const alt = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 4 + 'px'; };
function perfil(p, f, ant) { return h('div', { class: 'perfil' }, h('h3', {}, p.nome, f?.papel ? h('small', {}, f.papel) : null), f ? [f.perfil && h('p', {}, f.perfil), f.comunicacao && h('p', {}, h('b', {}, 'Como conversar: '), f.comunicacao), f.decide_por && h('p', {}, h('b', {}, 'Decide por: '), f.decide_por), f.cuidados && h('p', {}, h('b', {}, 'Cuidados: '), f.cuidados), f.provas.length ? h('ul', { class: 'itens' }, f.provas.map(x => h('li', {}, `“${x.frase}”`, x.minuto ? h('em', {}, x.minuto) : null))) : null] : [h('p', {}, p.ritmo), p.tracos.length ? h('ul', { class: 'itens' }, p.tracos.map(t => h('li', {}, t.t + '. ', h('q', {}, t.prova.texto), ouvir(Math.max(0, t.prova.s - 1))))) : h('p', { class: 'nada' }, 'Não apareceu traço forte nas falas.'), p.amostra === 'pequena' ? h('p', { class: 'nada' }, 'Falou pouco nesta gravação, então a base é fraca.') : null], ant?.padroes?.length ? [h('h4', {}, 'Padrões guardados'), h('ul', { class: 'itens' }, ant.padroes.map(x => h('li', {}, x)))] : null); }
function recorte(ts) { const b = ts.map(limites), x = Math.min(...b.map(q => q.x)) - 4, y = Math.min(...b.map(q => q.y)) - 4, w = Math.max(...b.map(q => q.X)) - x + 4, a = Math.max(...b.map(q => q.Y)) - y + 4, k = Math.min(2, 640 / w), c = h('canvas', { class: 'recorte', width: w * k, height: a * k, style: `width:${w * k / 2 * 1.4}px` }), g = c.getContext('2d'); g.translate(-x * k, -y * k); ts.forEach(t => traco(g, t, corTinta(), k)); return c; }

// ---------- saída: Obsidian e IA avançada ----------
const b64 = s => btoa(unescape(encodeURIComponent(s)));
async function desenhos(n) {
  let o = ''; for (const [i, p] of n.paginas.entries()) {
    if (p.tracos.length) { const d = p.tracos.map(t => { let s = `M${t.p[0]} ${t.p[1]}`; for (let k = 3; k < t.p.length; k += 3) s += `L${t.p[k]} ${t.p[k + 1]}`; return s + (t.p.length === 3 ? 'h.1' : ''); }).join(''); o += `\n![Página ${i + 1}](data:image/svg+xml;base64,${b64(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n.W} ${n.linhas * L}" width="${n.W}"><path d="${d}" fill="none" stroke="#8a8f94" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`)})\n`; }
    for (const m of p.midias) if (m.foto) { const b = await ler('arquivos', m.arq); if (!b) continue; const im = await createImageBitmap(b), k = Math.min(1, 1000 / Math.max(im.width, im.height)), c = h('canvas', { width: im.width * k | 0, height: im.height * k | 0 }); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); o += `\n![${m.nome}](${c.toDataURL('image/jpeg', .7)})\n`; } else o += `\n- Anexo: ${m.nome}\n`;
  } return o ? `\n## Páginas do caderno\n${o}` : '';
}
const montarMd = async (n, r) => ex.obsidian(n, r) + await desenhos(n);
const descer = (b, nome) => { if (nativo) return entregar([new File([b], nome, { type: b.type })]); const a = h('a', { href: URL.createObjectURL(b), download: nome }); document.body.append(a); a.click(); a.remove(); };
async function paraObsidian(n, r) { try { const p = montarMd(n, r); if (window.ClipboardItem && navigator.clipboard?.write) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': p.then(t => new Blob([t], { type: 'text/plain' })) })]); else await navigator.clipboard.writeText(await p); } catch { return baixar(null, n, r); } n.obs = 'sim'; salvar(n, true); location.href = `obsidian://new?file=${encodeURIComponent('Reuniões/' + ex.arquivoDa(n))}&clipboard=true`; pintarLeitura(); }
async function baixar(_, n, r) { descer(new Blob([await montarMd(n, r)], { type: 'text/markdown' }), ex.arquivoDa(n) + '.md'); n.obs = 'sim'; salvar(n, true); pintarLeitura(); }
const ext = t => /mp4|m4a|aac/.test(t) ? 'm4a' : /webm/.test(t) ? 'webm' : /wav/.test(t) ? 'wav' : /mpeg|mp3/.test(t) ? 'mp3' : 'bin';
async function sons(n) { const o = []; for (const [i, s] of n.audio.entries()) { const b = await blobDe(s); o.push(new File([b], s.nome || `${ex.arquivoDa(n)}${n.audio.length > 1 ? ` parte ${i + 1}` : ''}.${ext(b.type)}`, { type: b.type })); } return o; }
function fundo(n, r) {
  const cola = h('textarea', { placeholder: 'Cole aqui a resposta da sua IA', 'aria-label': 'Resposta da sua IA', rows: 3 });
  return h('section', { class: 'fundo' }, h('h2', {}, 'Aprofundar com a sua IA'), h('p', {}, 'Manda o áudio, a transcrição e o pedido pronto. A resposta volta para cá e melhora o perfil de cada participante.'),
    h('div', { class: 'botoes' }, h('button', { class: 'cheio', onclick: async () => { const fs = [new File([ex.pacoteIA(n, r)], ex.arquivoDa(n) + ' - pedido.txt', { type: 'text/plain' }), ...await sons(n)]; if (nativo) return entregar(fs); if (navigator.canShare?.({ files: fs })) { try { await navigator.share({ files: fs, title: ex.nomeDa(n) }); return; } catch (e) { if (e.name === 'AbortError') return; } } fs.forEach((f, i) => setTimeout(() => descer(f, f.name), i * 400)); aviso('Baixei o pedido e o áudio. Anexe os dois na sua IA.'); } }, 'Mandar áudio e transcrição'), h('button', { onclick: async () => { try { await navigator.clipboard.writeText(ex.pacoteIA(n, r)); aviso('Pedido copiado com a transcrição. Cole na sua IA.'); } catch { aviso('O navegador bloqueou a cópia.'); } } }, 'Copiar só o texto')),
    cola, h('button', { onclick: async () => { let j; try { j = ex.lerResposta(cola.value); } catch { return aviso('Não achei o bloco de resposta. Copie a resposta inteira da IA e cole de novo.'); } n.fundo = j; if (j.resumo) n.resumo = j.resumo; n.validada = false; n.obs = false; for (const p of j.participantes) if (p.padroes.length) { const a = await ler('pessoas', p.nome); await gravar('pessoas', { nome: p.nome, padroes: [...new Set([...p.padroes, ...(a?.padroes || [])])].slice(0, 12), em: Date.now() }); } await salvar(n, true); aba = 'resumo'; pintarAbas(); await pintarLeitura(); tela.scrollTop = 0; aviso('Leitura aprofundada. Confira e valide o resumo.'); } }, 'Ler a resposta'));
}

// ---------- login ----------
// Só confirma o e-mail. Notas, fotos e áudio nunca passam por aqui. Depois de entrar, não desloga mais.
const LOGIN = document.querySelector('meta[name=scopo-login]')?.content || '';
const entrou = () => !LOGIN || !!localStorage.getItem('scopo.conta');
const CAIXA = 'scopo@uservinci.com';
const FALHA = { codigo: 'O código não confere. Digite os 6 dígitos do último e-mail.', vencido: 'Esse código venceu ou já foi usado. Mande outro e-mail para receber um novo.', senha: 'E-mail ou senha não conferem.', espere: 'Muitas tentativas. Espere uma hora.', email: 'Confira o e-mail digitado.' };
// a senha é embaralhada aqui, no aparelho; o servidor nunca a recebe
async function embaralhar(email, senha) { const t = new TextEncoder(), k = await crypto.subtle.importKey('raw', t.encode(senha), 'PBKDF2', false, ['deriveBits']); return [...new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: t.encode('scopo|' + email.trim().toLowerCase()), iterations: 600000 }, k, 256))].map(x => x.toString(16).padStart(2, '0')).join(''); }
async function pedirLogin(rota, { email, senha, codigo }) { let r; const chave = await embaralhar(email, senha); try { r = await fetch(LOGIN + rota, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, chave, codigo }) }); } catch { throw new Error('Sem internet. O login precisa dela só desta vez.'); } const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(FALHA[j.erro] || 'Não deu certo. Tente de novo.'); }
function login() {
  return new Promise(ok => {
    let email = '', nova = false; const cx = h('div'), d = h('div', { class: 'consente login', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Entrar no Scopo' }, cx), erro = h('p', { class: 'erro', role: 'alert' });
    const campo = (a, t) => h('label', {}, t, h('input', { required: true, ...a })), link = (t, f) => h('button', { class: 'link', onclick: f }, t);
    const form = (tit, campos, botao, envia, ...pe) => { erro.textContent = ''; const b = h('button', { class: 'cheio', type: 'submit' }, botao); cx.replaceChildren(h('h1', {}, tit), h('form', { onsubmit: async e => { e.preventDefault(); b.disabled = true; erro.textContent = ''; try { await envia(Object.fromEntries(new FormData(e.target))); localStorage.setItem('scopo.conta', email); d.remove(); ok(); } catch (x) { erro.textContent = x.message; b.disabled = false; } } }, campos, erro, b), ...pe); };
    const pedir = () => cx.replaceChildren(h('h1', {}, nova ? 'Crie outra senha' : 'Crie o seu acesso'), h('p', {}, 'Mande um e-mail para ', h('b', {}, CAIXA), '. Pode ser em branco. Você recebe de volta um código de 6 dígitos.'), h('a', { class: 'cheio', href: `mailto:${CAIXA}?subject=${encodeURIComponent('Quero o meu código do Scopo')}&body=${encodeURIComponent('Quero o meu código.')}` }, 'Mandar o e-mail'), h('button', { class: 'borda', onclick: criar }, 'Já recebi o código'), link('Já tenho senha', entrar));
    const criar = () => form('Digite o código', [campo({ name: 'email', type: 'email', autocomplete: 'username', value: email, autocapitalize: 'off' }, 'O e-mail que você usou'), campo({ name: 'codigo', inputmode: 'numeric', autocomplete: 'one-time-code', pattern: '[0-9]{6}', maxlength: 6, class: 'seis' }, 'Código de 6 dígitos'), campo({ name: 'senha', type: 'password', autocomplete: 'new-password', minlength: 8 }, 'Crie uma senha, com 8 caracteres ou mais'), campo({ name: 'outra', type: 'password', autocomplete: 'new-password', minlength: 8 }, 'Repita a senha')], 'Confirmar e abrir', async v => { if (v.senha !== v.outra) throw new Error('As duas senhas estão diferentes.'); email = v.email.trim(); await pedirLogin('/criar', { email, senha: v.senha, codigo: v.codigo }); }, link('Não recebi o código', pedir));
    const entrar = () => form('Entrar', [campo({ name: 'email', type: 'email', autocomplete: 'username', value: email, autocapitalize: 'off' }, 'E-mail'), campo({ name: 'senha', type: 'password', autocomplete: 'current-password' }, 'Senha')], 'Entrar', async v => { email = v.email.trim(); await pedirLogin('/entrar', { email, senha: v.senha }); }, link('Esqueci a senha', () => { nova = true; pedir(); }), link('Criar acesso', () => { nova = false; pedir(); }));
    document.body.append(d); pedir();
  });
}

// ---------- começo ----------
function consentimento() {
  const d = h('div', { class: 'consente', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'c-t' }, h('div', {}, h('h1', { id: 'c-t' }, 'Antes da primeira página'),
    h('ul', {}, h('li', {}, h('b', {}, 'Microfone. '), 'Grava só quando você toca nele. Enquanto grava, ele fica cinza, com o cronômetro e o stop ao lado.'), h('li', {}, h('b', {}, 'Câmera. '), 'É nossa e fotografa documentos. Abrir a câmera não interrompe o áudio.'), h('li', {}, h('b', {}, 'Tudo no aparelho. '), 'Áudio, notas e transcrição não saem daqui, a menos que você mande.'), h('li', {}, h('b', {}, 'Quem está na sala. '), 'Avisar os participantes da gravação é responsabilidade sua.'), h('li', {}, h('b', {}, 'Virar a página. '), 'Arraste pela margem ou com dois dedos.')),
    h('button', { class: 'cheio', onclick: async e => { e.target.disabled = true; try { if (nativo) await chamar('permitir'); const f = await navigator.mediaDevices.getUserMedia(nativo ? { video: true } : { audio: true, video: true }); f.getTracks().forEach(t => t.stop()); } catch { } localStorage.setItem('codice.ok', '1'); navigator.storage?.persist?.(); d.remove(); if (!nativo) trabalhador().postMessage({ t: 'carregar' }); } }, 'Concordo, abrir o caderno'), nativo ? null : h('small', {}, 'Baixa uma vez a IA do aparelho, cerca de 90 MB. Depois funciona sem internet.')));
  document.body.append(d); d.querySelector('button').focus();
}
let larg = innerWidth; addEventListener('resize', () => { const teclado = /INPUT|TEXTAREA/.test(document.activeElement?.tagName) && innerWidth === larg; larg = innerWidth; if (teclado || aba !== 'caderno' || !nota) return; fecharPalavra(); vivo = null; const eb = book, i = eb ? vista * 2 : Math.round(mesa.scrollTop / altFolha()) * porFolha; vista = i >> 1; montar(); if (!book) mesa.scrollTop = Math.floor(i / porFolha) * altFolha(); });
escuro.addEventListener('change', () => { if (aba === 'caderno') els.forEach(P => P?.pint && pintar(P)); else pintarLeitura(); });
addEventListener('pagehide', () => { if (nota) salvar(nota, true); }); document.addEventListener('visibilitychange', () => { if (document.hidden && nota) { fecharPalavra(); salvar(nota, true); } });
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => e.preventDefault(), { passive: false }); // sem zoom, regra dos apps
addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false }); addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false }); document.addEventListener('dblclick', e => e.preventDefault());
// O service worker guarda o app para uso sem internet e libera vários núcleos para a transcrição.
if (!nativo && 'serviceWorker' in navigator) { try { await navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)); if (!crossOriginIsolated && !sessionStorage.getItem('codice.r')) { sessionStorage.setItem('codice.r', '1'); await Promise.race([navigator.serviceWorker.ready.then(() => navigator.serviceWorker.controller || new Promise(ok => navigator.serviceWorker.addEventListener('controllerchange', ok))), new Promise(ok => setTimeout(ok, 5000))]); location.reload(); await new Promise(() => { }); } } catch { } }
cal.preparar(await (await fetch(new URL('./glifos.json', import.meta.url))).json());
for (const n of await todos('notas')) notas.set(n.id, n);
if (!entrou()) await login();
gaveta.inert = true; abrir([...notas.values()].filter(n => n.estado === 'aberta' && n.audio.length).sort((a, b) => b.criada - a.criada)[0] || nova());
if (localStorage.getItem('codice.ok') !== '1') consentimento(); else { [...notas.values()].filter(n => n.estado === 'fila').forEach(processar); if (!baixou) trabalhador().postMessage({ t: 'carregar' }); }
