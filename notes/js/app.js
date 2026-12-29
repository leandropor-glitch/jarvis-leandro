import { apagar, desenhar, Lapis, LARGURAS, Pena } from './tinta.js';
import { rabiscou, vizinhos } from './gestos.js';
import { atual, criarEstojo, familia, medirTexto, pincel } from './pincel.js';
import * as cal from './caligrafia.js';
import { apagarTudo, ler, tem, todos, gravar } from './banco.js';
import { Gravador, Tocador, blobDe, pcm16k } from './audio.js';
import { analisar, sugerirNomes } from './analise.js';
import { fotografar } from './camera.js';
import * as ex from './exportar.js';
import { mostrarDicas } from './dicas.js';
import { nativo, chamar, GravadorNativo, entregar } from './nativo.js';
import { Elo } from './elo.js';
import { abrirBase, acertar, aplicar, diferenca, fecharBase, juntar, novaBase, pecas } from './sinc.js';

const L = 34, PAUTA = L * 1.5, MARGEM = 6; // PAUTA: a distância entre as linhas
// o papel ocupa a tela inteira. LP e AP: largura e altura da página na tela; recuo: o entalhe do aparelho
let LP = 1, AP = 1; const recuo = { e: 0, d: 0, b: 0 };
const colE = (i = 0) => MARGEM + (book && i % 2 ? 0 : recuo.e / esc), dirE = i => 8 + (book && !(i % 2) ? 0 : recuo.d / esc), larguraE = () => LP / esc - MARGEM;
const sistema = matchMedia('(prefers-color-scheme: dark)'), raiz = document.documentElement;
const ehEscuro = () => raiz.dataset.tema === 'escuro';
const corTinta = () => ehEscuro() ? '#f4f3ee' : '#1b3b8c'; // no claro, caneta azul
const h = (t, a = {}, ...f) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) k.startsWith('on') ? e[k] = v : k === 'html' ? e.innerHTML = v : v === true ? e.setAttribute(k, '') : v !== false && v != null && e.setAttribute(k, v); e.append(...f.flat().filter(x => x != null && x !== false)); return e; };
const $ = s => document.querySelector(s);
const IC = {
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="4.6" width="6" height="9.6" rx="3"/><path d="M6.6 11.6a5.4 5.4 0 0 0 10.8 0M12 17v2.6"/></svg>',
  lista: '<svg viewBox="0 0 24 24"><rect x="3.2" y="4.6" width="17.6" height="14.8" rx="2.4"/><path d="M9.4 4.6v14.8M5.6 8h1.6M5.6 10.8h1.6M5.6 13.6h1.6"/></svg>',
  lupa: '<svg viewBox="0 0 24 24"><circle cx="10.6" cy="10.6" r="6.4"/><path d="M15.4 15.4l5 5"/></svg>',
  mais: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  onda: '<svg viewBox="0 0 24 24"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.500v3"/></svg>',
  pessoa: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.8"/><circle cx="12" cy="10" r="2.8"/><path d="M6.4 18.600c1-2.600 3-3.700 5.600-3.700s4.600 1.100 5.600 3.700"/></svg>',
  lampada: '<svg viewBox="0 0 24 24"><path d="M9.400 16.400c0-1.900-2.800-3-2.800-6.600a5.400 5.400 0 0 1 10.800 0c0 3.600-2.800 4.700-2.800 6.600zM9.800 19.200h4.400"/></svg>',
  martelo: '<svg viewBox="0 0 24 24"><path d="M4 20h9M13.200 3.800l6 6M10.800 6.200l6 6M12 5l-3.600 3.600 6 6L18 11M11 11.800L4.600 17"/></svg>',
  agenda: '<svg viewBox="0 0 24 24"><rect x="4" y="5.400" width="16" height="14.600" rx="2"/><path d="M4 9.600h16M8.400 3.600v3.400M15.600 3.600v3.400M9 14.600l2.200 2.200 4-4.200"/></svg>',
  atencao: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.800"/><path d="M12 7.600v5.600M12 16.300h.01"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5.200l10.600 6.800L8 18.800z"/></svg>',
  pausa: '<svg viewBox="0 0 24 24"><path stroke-width="3.400" d="M8.600 6v12M15.400 6v12"/></svg>',
  cadeado: '<svg viewBox="0 0 24 24"><rect x="5" y="10.600" width="14" height="9.400" rx="2"/><path d="M8 10.600V8a4 4 0 0 1 8 0v2.600"/></svg>',
  sala: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8.600" r="3.200"/><path d="M3.400 19c.4-3.400 2.600-5 5.600-5s5.200 1.600 5.600 5M15.600 5.800a3.200 3.200 0 0 1 0 5.800M17 14.400c2 .6 3.300 2.100 3.600 4.600"/></svg>',
  foto: '<svg viewBox="0 0 24 24"><path d="M3.4 8.2h4l1.7-2.7h5.8l1.7 2.7h4v10.4H3.4z"/><circle cx="12" cy="13" r="3.4"/></svg>',
  fita: '<svg viewBox="0 0 24 24"><rect x="2.6" y="5.4" width="18.8" height="13.2" rx="1.6"/><path d="M5.4 8h13.2v5.6H5.4zM6.6 18.6l1.3-2.6h8.2l1.3 2.6M10.4 10.8h3.2"/><circle cx="8.7" cy="10.8" r="1.7"/><circle cx="15.3" cy="10.8" r="1.7"/></svg>',
  video: '<svg viewBox="0 0 24 24"><rect x="3" y="6.4" width="12.4" height="11.2" rx="1.6"/><path d="M15.4 10.8l5.4-3v8.4l-5.4-3z"/></svg>',
  doc: '<svg viewBox="0 0 24 24"><path d="M6 3.6h8l4 4v12.8H6zM14 3.6v4h4M9 12h6M9 15.4h6"/></svg>',
  desf: '<svg viewBox="0 0 24 24"><path d="M8.600 5L4.600 9l4 4M5 9h9.200a5 5 0 0 1 0 10H9"/></svg>',
  linhas: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  largo: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 18h16"/></svg>',
  liso: '<svg viewBox="0 0 24 24"><path d="M6 3.8h12v16.4H6z"/></svg>',
  pontado: '<svg viewBox="0 0 24 24"><path stroke-width="2" d="M5 5h.01M9.7 5h.01M14.3 5h.01M19 5h.01M5 9.7h.01M9.7 9.7h.01M14.3 9.7h.01M19 9.7h.01M5 14.3h.01M9.7 14.3h.01M14.3 14.3h.01M19 14.3h.01M5 19h.01M9.7 19h.01M14.3 19h.01M19 19h.01"/></svg>',
  quad: '<svg viewBox="0 0 24 24"><path d="M4.5 4.5h15v15h-15zM9.5 4.5v15M14.5 4.5v15M4.5 9.5h15M4.5 14.5h15"/></svg>',
  sol: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.8"/><path d="M12 3.6v2M12 18.4v2M3.6 12h2M18.4 12h2M6.1 6.1l1.4 1.4M16.5 16.5l1.4 1.4M17.9 6.1l-1.4 1.4M7.5 16.5l-1.4 1.4"/></svg>',
  lua: '<svg viewBox="0 0 24 24"><path d="M19.2 14.3A7.8 7.8 0 0 1 9.7 4.8a7.8 7.8 0 1 0 9.5 9.5z"/></svg>',
  dedo: '<svg viewBox="0 0 24 24"><path d="M18 11v-1a2 2 0 0 0-4 0M14 10V9a2 2 0 0 0-4 0v1M10 9.500V4a2 2 0 0 0-4 0v10M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.800 0-4.500-.860-5.990-2.340l-3.600-3.600a2 2 0 0 1 2.830-2.820L7 15"/></svg>',
  vira: '<svg viewBox="0 0 24 24"><path d="M5 18.500h5a5 5 0 0 0 5-5V5.200M10.400 9.600L15 5l4.600 4.600"/></svg>',
  lapis: '<svg viewBox="0 0 24 24"><path d="M4.4 19.6l1-4.4L16.2 4.5l3.3 3.3L8.8 18.6zM14 6.8l3.2 3.2M5.4 15.2l3.4 3.4"/></svg>',
  borr: '<svg viewBox="0 0 24 24"><path d="M8.6 19.2l-4-4a1.6 1.6 0 0 1 0-2.3l8.3-8.3a1.6 1.6 0 0 1 2.3 0l4.2 4.2a1.6 1.6 0 0 1 0 2.3l-8.1 8.1zM8.8 8.7l6.5 6.5M8.6 19.2h11"/></svg>',
  fixar: '<svg viewBox="0 0 24 24"><path d="M9 3.6h6v6.6c0 1 1.6 1.6 1.6 3.4 0 1-.8 1.6-1.8 1.6H9.2c-1 0-1.8-.6-1.8-1.6C7.4 11.800 9 11.200 9 10.200zM12 15.200v5.600"/></svg>',
  certo: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.6"/><path d="M8.300 12.300l2.600 2.600 4.900-5.200"/></svg>',
  vazio: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.6"/></svg>',
  lixo: '<svg viewBox="0 0 24 24"><path d="M4.600 7.200h14.800M9.400 7V4.600h5.200V7M6.600 7.200l.9 12.600h9l.9-12.600"/></svg>',
  pasta: '<svg viewBox="0 0 24 24"><path d="M3.600 6.200h6l1.800 2.200h9v10H3.600z"/></svg>',
  caixa: '<svg viewBox="0 0 24 24"><path d="M3.800 5h16.400v4H3.800zM5.200 9v10h13.600V9M9.800 12.600h4.400"/></svg>',
  seta: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  tecl: '<svg viewBox="0 0 24 24"><rect x="2.8" y="6.4" width="18.4" height="11.4" rx="1.6"/><path d="M6 9.8h.1M9 9.8h.1M12 9.8h.1M15 9.8h.1M18 9.8h.1M6 12.4h.1M9 12.4h.1M12 12.4h.1M15 12.4h.1M18 12.4h.1M8 15.2h8"/></svg>',
  cam: '<svg viewBox="0 0 24 24"><path d="M3.4 8.2h4l1.7-2.7h5.8l1.7 2.7h4v10.4H3.4z"/><circle cx="12" cy="13" r="3.4"/></svg>',
  tela: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="1.600"/><path d="M9 20h6M12 16v4"/></svg>',
  tab: '<svg viewBox="0 0 24 24"><rect x="4.600" y="3" width="14.800" height="18" rx="2"/><path d="M8.500 15.500l1-3 5-5 2 2-5 5z"/></svg>',
  elo: '<svg viewBox="0 0 24 24"><path d="M13.500 16.500H4.200V5h15.600v3.200M2.600 19h8.600"/><rect x="14.800" y="9.800" width="6.600" height="10.200" rx="1.400"/></svg>',
  clipe: '<svg viewBox="0 0 24 24"><path d="M18.6 10.8l-7.3 7.3a4 4 0 0 1-5.7-5.7l8-8a2.7 2.7 0 0 1 3.8 3.8l-7.7 7.7a1.3 1.3 0 0 1-1.9-1.9l6.6-6.6"/></svg>',
};
// Só toque tátil, nunca som.
const swi = h('label', { class: 'tatil', 'aria-hidden': true, html: '<input type="checkbox" switch tabindex="-1">' }); document.body.append(swi);
function tatil(ms = 12) { if (nativo) chamar('tatil', { forte: ms > 14 }); else if (navigator.vibrate) navigator.vibrate(ms); else swi.click(); }
let tAviso; function aviso(t) { let a = $('.aviso') || document.body.appendChild(h('div', { class: 'aviso', role: 'status' })); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 4200); }

let nota, lapisOn = true, borracha = false, penVista = false, aba = 'caderno', book = false, esc = 1, vista = 0, els = [], tocador;
const notas = new Map();
const nova = () => { return { id: crypto.randomUUID(), criada: Date.now(), titulo: '', local: '', papel: PAPEIS.some(p => p[0] === localStorage.getItem('scopo.papel')) ? localStorage.getItem('scopo.papel') : 'linhas', paginas: [pagina()], audio: [], dur: 0, estado: 'aberta', vozes: {} }; };
const pagina = () => ({ tracos: [], texto: '', tl: {}, midias: [] });
const temAlgo = n => n.titulo || n.local || n.audio.length || n.paginas.some(p => p.tracos.length || p.texto || p.midias.length);
// a nota em que a pessoa estava volta aberta, com ou sem áudio, até ela pedir uma nova
const lembrar = () => { try { nota.estado === 'aberta' && temAlgo(nota) ? localStorage.setItem('scopo.ultima', nota.id) : localStorage.removeItem('scopo.ultima'); } catch { } };
let tSalvar; function salvar(n = nota, ja) { if (n.sinc) mexeu(n); if (n.apagada || !temAlgo(n) && !notas.has(n.id)) return; notas.set(n.id, n); if (n === nota) lembrar(); if (ja) return gravar('notas', n); clearTimeout(tSalvar); tSalvar = setTimeout(() => n.apagada || gravar('notas', n).catch(() => aviso('Sem espaço no aparelho para salvar.')), 350); }

// ---------- estrutura ----------
const mesa = h('main', { id: 'mesa' }), tela = h('section', { id: 'leitura', hidden: true }), abas = h('nav', { class: 'abas', hidden: true });
const sonda = h('i', { class: 'sonda', 'aria-hidden': true });
const dica = h('p', { class: 'dica', hidden: true }, 'Toque na anotação para ouvir aquele minuto.');
const elFixo = h('span', { class: 'modo-f', hidden: true }), elHora = h('span', { class: 'hora' }), elCrono = h('span', { class: 'crono' });
const bMic = h('button', { class: 'mic', 'aria-label': 'Gravar', html: IC.mic, onclick: alternarMic }), bStop = h('button', { class: 'stop', 'aria-label': 'Encerrar a reunião', onclick: encerrar }, 'stop');
const MODOS = [['lapis', 'Lápis', IC.lapis], ['borracha', 'Borracha', IC.borr], ['teclado', 'Teclado', IC.tecl]];
const bSw = h('div', { class: 'chave tres', role: 'radiogroup', 'aria-label': 'Lápis, borracha ou teclado', 'data-modo': 'lapis' }, h('b'), MODOS.map(([m, nome, html]) => h('button', { role: 'radio', 'aria-checked': String(m === 'lapis'), 'aria-label': nome, 'data-m': m, html, onclick: () => tocarModo(m) })));
const PAPEIS = [['linhas', 'Linha', IC.linhas], ['quad', 'Quadriculado', IC.quad], ['pontado', 'Pontilhado', IC.pontado], ['liso', 'Limpo', IC.liso]];
const mPapel = h('div', { class: 'papeis', role: 'radiogroup', 'aria-label': 'Tipo de folha', hidden: true }, PAPEIS.map(([v, nome, html]) => h('button', { role: 'radio', 'data-v': v, onclick: () => trocarPapel(v) }, h('span', { html }), nome)));
const bPapel = h('button', { 'aria-label': 'Tipo de folha', 'aria-expanded': 'false', onclick: () => abrirPapeis(mPapel.hidden) });
const estojo = criarEstojo({ h, IC, corTinta, tatil, desfazer: () => passo(-1), refazer: () => passo(1), aoTrocar: f => { soltarLaco(); const m = f === 'borracha' ? 'borracha' : 'lapis'; if (bSw.dataset.modo !== m) modo(m); pontoCor(); }, fonteAtual: () => fonteDa(nota), trocarFonte });
const pontoCor = () => bSw.style.setProperty('--t', atual()?.c || corTinta());
const fonteDa = n => n.fonte || localStorage.getItem('scopo.fonte') || 'mao', letraDa = n => familia(fonteDa(n));
const porLetra = () => raiz.style.setProperty('--letra', letraDa(nota));
const abrirPapeis = v => { if (v) { estojo.abrir(false); } mPapel.hidden = !v; bPapel.setAttribute('aria-expanded', String(v)); };
addEventListener('pointerdown', e => { if (!estojo.letras.hidden && !estojo.letras.contains(e.target) && !e.target.closest?.('.aa,[data-m=teclado]')) estojo.abrirLetras(false); if (!mPapel.hidden && !mPapel.contains(e.target) && !bPapel.contains(e.target)) abrirPapeis(false); }, true); addEventListener('keydown', e => { if (e.key === 'Escape') { abrirPapeis(false); estojo.abrir(false); } });
const papel = () => { const q = PAPEIS.find(p => p[0] === nota.papel) || PAPEIS[0]; for (const e of [mesa, topo]) e.dataset.papel = q[0]; bPapel.innerHTML = q[2]; for (const b of mPapel.children) b.setAttribute('aria-checked', String(b.dataset.v === q[0])); };
function trocarPapel(v) { abrirPapeis(false); if (v === nota.papel) return; fecharPalavra(); const n = book ? 0 : folhaAtual(); nota.papel = v; localStorage.setItem('scopo.papel', v); tatil(8); montar(); if (!book) mesa.scrollTop = n * altF; salvar(); }
const bTema = h('button', { onclick: () => { const t = ehEscuro() ? 'claro' : 'escuro'; localStorage.setItem('scopo.tema', t); tatil(8); pintarTema(t); } });
function pintarTema(t) {
  const mudou = raiz.dataset.tema !== t; raiz.dataset.tema = t; $('meta[name=theme-color]').content = t === 'escuro' ? '#000000' : '#faf9f6';
  bTema.innerHTML = t === 'escuro' ? IC.sol : IC.lua; bTema.setAttribute('aria-label', t === 'escuro' ? 'Usar tela clara' : 'Usar tela escura'); if (nativo) Promise.resolve(chamar('tema', { escuro: t === 'escuro' })).catch(() => { });
  estojo.pintar(); pontoCor(); if (nota) areaDaIlha(); if (mudou && nota) { if (aba === 'caderno') els.forEach(P => P?.pint && pintar(P)); else pintarLeitura(); }
}
const fArq = h('input', { type: 'file', multiple: true, hidden: true, onchange: e => { anexar([...e.target.files]); e.target.value = ''; } });
const risco = () => h('i', { class: 'risco' });
const pe = h('footer', { class: 'pe' }, h('button', { 'aria-label': 'Fotografar documento', html: IC.cam, onclick: abrirCamera }), risco(), bSw, risco(), bPapel, bTema, h('button', { 'aria-label': 'Anexar arquivo', html: IC.clipe, onclick: () => fArq.click() }), fArq);
const gaveta = h('aside', { class: 'gaveta', 'aria-label': 'Notas' }), veu = h('div', { class: 'veu', onclick: () => abrirGaveta(false) });
const bBusca = h('button', { class: 'lupa', 'aria-label': 'Buscar notas', html: IC.lupa, onclick: () => { abrirGaveta(true); cBusca.focus(); } });
const bElo = h('button', { class: 'elo', hidden: true, html: IC.elo, onclick: () => painelElo() });
// presencial: grava aqui mesmo. remoto: a mesma nota aberta em dois aparelhos, e quem grava é o computador
const modoReuniao = () => localStorage.getItem('scopo.modo') === 'remoto' ? 'remoto' : 'presencial';
const chModo = h('div', { class: 'modo-r', role: 'radiogroup', 'aria-label': 'Tipo de reunião' }, [['presencial', 'Presencial'], ['remoto', 'Remoto']].map(([m, nome]) => h('button', { role: 'radio', 'data-r': m, onclick: () => trocarReuniao(m) }, nome)));
const topo = h('header', { class: 'topo' }, h('button', { class: 'indice', 'aria-label': 'Abrir o índice de notas', html: IC.lista, onclick: () => abrirGaveta(true) }), h('strong', { class: 'marca-s' }, 'Scopo'), chModo, bElo, h('div', { class: 'grav' }, elFixo, elHora, bMic, elCrono, bStop), bBusca);
$('#app').append(topo, abas, dica, mesa, tela, pe, estojo.el, estojo.letras, mPapel, veu, gaveta, sonda);

// ---------- papel ----------
const medida = n => { let X = 60, Y = 60; for (const p of n.paginas) { for (const t of p.tracos) { const b = t.b ||= limites(t.p); X = Math.max(X, b.X - 10); Y = Math.max(Y, b.Y - 10); } for (const m of p.midias) { X = Math.max(X, m.x + m.w); Y = Math.max(Y, m.y + m.h); } } return { X, Y }; };
// a distância das linhas em pontos exatos da tela: só assim um traço de um ponto sai igual em todas
const nitido = (e, arred = Math.floor) => { const d = devicePixelRatio || 1; return Math.max(6, arred(PAUTA * e * d / 6 + .001) * 6) / (PAUTA * d); };
// a folha vai de borda a borda em qualquer aparelho. Uma nota feita numa tela maior encolhe só o bastante para caber inteira
function geometria() {
  const w = mesa.clientWidth, c = getComputedStyle(sonda), px = k => parseFloat(c[k]) || 0; book = w > innerHeight - 100 && w >= 540; recuo.e = px('paddingLeft'); recuo.d = px('paddingRight'); recuo.b = px('paddingBottom');
  LP = book ? w / 2 : w; AP = mesa.clientHeight; const m = medida(nota); esc = Math.min(nitido(Math.min(innerWidth, innerHeight) < 600 ? .93 : .82, Math.round), nitido(Math.min(LP / m.X, AP / m.Y))); raiz.style.setProperty('--px', 1 / (devicePixelRatio || 1) + 'px');
}
const obs = new IntersectionObserver(es => es.forEach(e => { const p = e.target._p; if (e.isIntersecting) pintar(p); else if (p) { p.cv.width = 0; p.pint = false; } }), { root: mesa, rootMargin: '60% 0px' });
// a setinha de virar: toque ou arraste a partir dela. Fica longe da borda, onde começam os gestos do aparelho
const vira = d => h('button', { class: 'vira' + (d < 0 ? ' atras' : ''), 'data-d': d, 'aria-label': d > 0 ? 'Virar página' : 'Voltar página', onclick: e => { if (!e.detail) virar(d); } }, h('i', { class: 'dedinho', html: IC.dedo }), d > 0 ? 'virar página' : 'voltar página', h('span', { html: IC.vira }));
const reserva = () => 52 + Math.max(14, recuo.b + 8) + (book ? 12 : 48); // a barra de baixo e, em pé, a setinha
const naBorda = e => e.clientX < 30 || e.clientX > innerWidth - 30 || e.clientY < 30 || e.clientY > innerHeight - 30;
// o título ocupa duas linhas na primeira página; o texto digitado para antes da barra de baixo
const vars = (i = 0) => `--d:${(dirE(i) - 8) * esc}px;--l:${L * esc}px;--pl:${PAUTA * esc}px;--m:${colE(i) * esc}px;--e:${esc};--rb:${Math.max(14, recuo.b + 8)}px`;
const iniTexto = i => i ? 0 : 2 * PAUTA, linhasDe = i => Math.max(1, Math.floor(((AP - reserva()) / esc - iniTexto(i)) / PAUTA));
const estiloTexto = i => { const m = colE(i) * esc + 6 * esc; return `top:${iniTexto(i) * esc}px;left:${m}px;width:${LP - m - dirE(i) * esc}px;height:${linhasDe(i) * PAUTA * esc}px`; };
const medidor = () => { const m = h('textarea', { tabindex: '-1', 'aria-hidden': 'true' }); mesa.append(h('div', { class: 'pag', style: `visibility:hidden;position:absolute;width:${LP}px;height:${AP}px;${vars()}` }, m)); return m; };
const encaixa = (m, i, s) => { m.value = s; return m.scrollHeight <= m.clientHeight + 8; };
// o texto digitado numa tela maior: primeiro diminui um pouco a letra; se ainda não couber, passa para a página seguinte
function ajustar() {
  const com = nota.paginas.flatMap((p, i) => p.texto ? [i] : []); if (!com.length) return; const e0 = esc; let m;
  for (const f of [1, .92, .85, .78, .72]) { esc = nitido(e0 * f); m?.parentNode.remove(); m = medidor(); if (com.every(i => { m.style.cssText = estiloTexto(i); return encaixa(m, i, nota.paginas[i].texto); })) { m.parentNode.remove(); return; } }
  m.parentNode.remove(); esc = e0; acomodar();
}
// com menos linhas por página, o texto digitado que não cabe passa para a página seguinte, com o minuto de cada linha
function acomodar() {
  let m, ate = -1; for (let i = 0; i < nota.paginas.length; i++) {
    const p = nota.paginas[i], tx = p.texto; if (!tx) continue; m ||= medidor();
    m.style.cssText = estiloTexto(i); const cabe = s => encaixa(m, i, s); if (cabe(tx)) continue;
    let a = 0, b = tx.length; while (b - a > 1) { const k = (a + b) >> 1; if (cabe(tx.slice(0, k))) a = k; else b = k; }
    const c = Math.max(tx.lastIndexOf(' ', a), tx.lastIndexOf('\n', a)), corte = c > 0 ? c : a, sobra = tx.slice(c > 0 ? c + 1 : a), ult = tx.slice(0, corte).split('\n').length - 1, ini = tx[corte] === '\n' && c > 0 ? ult + 1 : ult, mais = sobra.split('\n').length;
    garantir(i + 1); const q = nota.paginas[i + 1], tl = {}; for (const [k, v] of Object.entries(p.tl)) if (+k >= ini) { tl[k - ini] = v; if (+k > ult) delete p.tl[k]; } for (const [k, v] of Object.entries(q.tl)) tl[+k + mais] = v;
    q.tl = tl; q.texto = sobra + (q.texto ? '\n' + q.texto : ''); p.texto = tx.slice(0, corte); ate = i + 1;
  }
  m?.parentNode.remove(); return ate;
}
function criarPag(i) {
  const p = nota.paginas[i], w = LP, H = AP;
  const cv = h('canvas'), ta = h('textarea', { 'aria-label': `Página ${i + 1}`, spellcheck: 'true', style: estiloTexto(i) });
  ta.value = p.texto; ta.oninput = () => digitou(i, ta);
  const el = h('div', { class: `pag ${i ? '' : 'capa'} ${book ? (i % 2 ? 'dir' : 'esq') : ''}`, style: `width:${w}px;height:${H}px;${vars(i)}` }, h('div', { class: 'papel' }));
  if (!i) {
    const t = h('input', { class: 'titulo', placeholder: p.tracos.some(noTitulo) ? '' : 'Título', 'aria-label': 'Título', value: nota.titulo, oninput: e => { nota.titulo = e.target.value; salvar(); }, onchange: () => salvar(nota, true) });
    const lo = h('input', { placeholder: 'Local', 'aria-label': 'Local', value: nota.local, oninput: e => { nota.local = e.target.value; salvar(); } });
    el.append(h('div', { class: 'cab' }, t, h('div', { class: 'meta' }, h('span', {}, `${ex.dia(nota.criada)} · ${ex.hora(nota.criada)} ·`), lo)));
  }
  const mid = h('div', { class: 'midias' }); el.append(ta, mid, cv); if (book) { el.append(h('span', { class: 'num' }, i + 1)); if (i % 2) el.append(vira(1)); else if (i) el.append(vira(-1)); } const P = { i, el, cv, ta, mid, pint: false }; el._p = P; midias(P); return P;
}
const noTitulo = t => t.p[1] < PAUTA * 1.35;
function midias(P) {
  P.mid.replaceChildren(...nota.paginas[P.i].midias.map(m => {
    const e = h('button', { class: 'midia ' + (m.foto ? 'foto' : 'doc'), 'aria-label': m.nome, style: `left:${m.x * esc}px;top:${m.y * esc}px;width:${m.w * esc}px;height:${m.h * esc}px`, onclick: async () => { const b = await ler('arquivos', m.arq); if (b) verArquivo(nota, m.foto ? 'foto' : /^video/.test(b.type) ? 'video' : /^audio/.test(b.type) ? 'fita' : 'doc', { nome: m.nome, b }); } });
    if (m.foto) ler('arquivos', m.arq).then(b => b && e.append(h('img', { alt: m.nome, src: URL.createObjectURL(b) }))); else e.append(h('span', { html: IC.clipe }), m.nome); return e;
  }));
}
const dpr = () => Math.min(devicePixelRatio || 1, 2.5);
function pintar(P, area) {
  const d = dpr(), W = Math.round(LP * d), H = Math.round(AP * d), c = P.cv.getContext('2d'), k = esc * d;
  if (!area || P.cv.width !== W) { P.cv.width = W; P.cv.height = H; area = null; } P.pint = true;
  c.save(); if (area) { c.beginPath(); c.rect(area.x * k, area.y * k, (area.X - area.x) * k, (area.Y - area.y) * k); c.clip(); c.clearRect(0, 0, W, H); }
  const fam = letraDa(nota), ts = nota.paginas[P.i].tracos, cor = corTinta();
  for (const m of [true, false]) for (const t of ts) { if ((t.k === 'marca') !== m || P.fora?.has(t)) continue; if (area) { const b = t.b ||= limites(t.p), g = t.l || 3; if (b.X + g < area.x || b.x - g > area.X || b.Y + g < area.y || b.y - g > area.Y) continue; } desenhar(c, t, cor, k, fam); } // o marca-texto fica por baixo da tinta
  c.restore();
}
function limites(p) { const b = { x: 1e9, y: 1e9, X: -1e9, Y: -1e9 }; for (let i = 0; i < p.length; i += 3) { b.x = Math.min(b.x, p[i]); b.X = Math.max(b.X, p[i]); b.y = Math.min(b.y, p[i + 1]); b.Y = Math.max(b.Y, p[i + 1]); } return b; }
const garantir = i => { while (nota.paginas.length <= i) nota.paginas.push(pagina()); };
// Duo: relógio e bateria ficam na vertical, sobre o canto da folha, e o sistema desfoca o que passa atrás. A pauta se apaga antes deles
// (desenho do Gemini, 28/12/2026): zona vazia de 18 pt em volta, canto arredondado e esmaecimento contínuo nos dois eixos
let ilhaDe = ''; const FIM_ILHA = 118;
function areaDaIlha() {
  const tem = recuo.d > 40 && recuo.e < 20; document.body.classList.toggle('ilha', tem); if (!tem) return; const esc2 = ehEscuro(), k = [recuo.d, innerWidth, innerHeight, esc2].join(); if (k === ilhaDe) return; ilhaDe = k;
  const fechado = innerWidth < 600, F = fechado ? 63 : 84, FX = innerWidth < innerHeight ? 63 : F, R = fechado ? 32 : 42, topoH = mesa.getBoundingClientRect().top, nx = recuo.d + 18, ny = Math.max(R, FIM_ILHA + 18 - topoH), W = nx + FX, H = ny + F, D = 2, c = h('canvas', { width: W * D, height: H * D }), g = c.getContext('2d'), im = g.createImageData(c.width, c.height);
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const x = (i + .5) / D, y = (j + .5) / D, qx = Math.max(0, FX + R - x) / FX, qy = Math.max(0, y - (ny - R)) / F, t = Math.max(0, Math.min(1, (Math.hypot(qx, qy) - R / Math.max(FX, F)))), a = t * t * t * (t * (6 * t - 15) + 10); im.data[(j * c.width + i) * 4 + 3] = 255 * (esc2 ? a ** 1.2 : a); }
  g.putImageData(im, 0, 0); for (const [n, v] of [['--i-img', `url(${c.toDataURL()})`], ['--i-l', W + 'px'], ['--i-a', H + 'px'], ['--i-n', nx + 'px'], ['--i-f', FX + 'px']]) raiz.style.setProperty(n, v);
}
function montar() {
  soltarLaco();   folha?.tirar?.(); folha = null; obs.disconnect(); geometria(); altF = mesa.clientHeight; mesa.classList.remove('curta'); els = []; mesa.replaceChildren(); mesa.className = book ? 'livro' : 'folha'; areaDaIlha();
  ajustar();
  if (book) { vista = Math.min(vista, (nota.paginas.length - 1) >> 1); mostrarPar(); }
  else { garantir(1); nota.paginas.forEach((_, i) => porNaFolha(i)); }
  papel();
}
// em pé, cada tela é uma folha inteira; as páginas trocam na vertical, uma por vez
const porFolha = 1; let altF = 1; const altFolha = () => altF, folhaAtual = () => Math.round(mesa.scrollTop / altF);
function porNaFolha(i) { const P = criarPag(i); els[i] = P; mesa.append(h('section', { class: 'folha-v', style: `height:${altFolha()}px;${vars(i)}` }, h('div', { class: 'papel' }), P.el, h('span', { class: 'num' }, i + 1), i ? vira(-1) : null, vira(1))); obs.observe(P.el); }
function irFolha(n) { n = Math.max(0, n); const d = n - folhaAtual(); cancelAnimationFrame(inercia); if (Math.abs(d) === 1 && !folha) { pegarFolha(d); if (folha) { soltarFolha(9); return; } } mesa.scrollTop = n * altF; }
const par = i => { garantir(i); if (!els[i]) els[i] = criarPag(i); if (!els[i].pint) pintar(els[i]); return els[i].el; };
function mostrarPar() { mesa.replaceChildren(h('div', { class: 'aberto' }, par(vista * 2), par(vista * 2 + 1), h('i', { class: 'lombada' }))); }
function crescer(i) { if (book || i < nota.paginas.length - porFolha) return; for (let k = 0; k < porFolha; k++) { const n = nota.paginas.length; garantir(n); porNaFolha(n); } }
// virar a folha acompanhando o dedo: a borda sobe primeiro e a dobra corre até a lombada (deitado) ou até a espiral (em pé)
let folha = null; const TIRAS = 12;
function copiar(el, eixo, de, tam) {
  const c = el.cloneNode(true), R = el.getBoundingClientRect(), A = el.querySelectorAll('canvas'), B = c.querySelectorAll('canvas'), v = eixo === 'y'; c.style.order = '';
  A.forEach((a, k) => {
    const r = a.getBoundingClientRect(), T = v ? r.height : r.width, o = v ? r.top - R.top : r.left - R.left, i = Math.max(0, de - o), f = Math.min(T, de + tam - o), b = B[k]; if (!a.width || f - i < .5) return b.remove();
    const q = (v ? a.height : a.width) / T, x = Math.floor(i * q), n = Math.ceil(f * q) - x; b.width = v ? a.width : n; b.height = v ? n : a.height; b.getContext('2d').drawImage(a, v ? 0 : -x, v ? -x : 0);
    b.style.cssText = v ? `inset:auto;left:0;width:100%;top:${x / q}px;height:${n / q}px` : `inset:auto;top:0;height:100%;left:${x / q}px;width:${n / q}px`;
  });
  const t = el.querySelectorAll('textarea,input'); c.querySelectorAll('textarea,input').forEach((e, k) => { e.value = t[k].value; e.tabIndex = -1; }); return c;
}
function encurvar(frente, verso, eixo, sinal, w, a) {
  const v = eixo === 'y', S = v ? a : w, s = S / TIRAS, raizF = h('div', { class: 'virando', 'aria-hidden': true }), ts = [];
  for (let k = 0; k < TIRAS; k++) {
    const perto = k * s, longe = S - (k + 1) * s, fd = v || sinal > 0 ? perto : longe, vd = sinal > 0 ? longe : perto, g = s + 1, para = v ? ['to bottom', 'to top'] : sinal > 0 ? ['to right', 'to left'] : ['to left', 'to right'];
    const lado = v ? `left:0;width:${w}px;height:${g}px;top:0;transform-origin:50% 0` : sinal > 0 ? `top:0;height:${a}px;width:${g}px;left:0;transform-origin:0 50%` : `top:0;height:${a}px;width:${g}px;right:0;transform-origin:100% 50%`;
    const desloca = (d, dir) => v ? `left:0;top:${-d}px;width:${w}px;height:${a}px` : `top:0;width:${w}px;height:${a}px;` + (dir ? `left:${-d}px` : `left:${-d + 1}px`);
    const t = h('div', { class: 'tira' + (k === TIRAS - 1 ? ' ponta' : ''), style: lado }, h('div', { class: 'face', style: `--para:${para[0]}` }, h('div', { style: desloca(fd, sinal > 0) }, copiar(frente, eixo, fd - 1, g + 2))),
      h('div', { class: 'face', style: `--para:${para[1]};transform:scale${v ? 'Y' : 'X'}(-1)` }, verso ? h('div', { style: desloca(vd, sinal < 0) }, copiar(verso, eixo, vd - 1, g + 2)) : null));
    raizF.append(t); ts.push(t);
  }
  const C = .6; return { el: raizF, girar(p) { let a0 = 0, z = 0; const onde = k => { const q = Math.max(0, Math.min(1, p * (1 + C) - C * (1 - Math.max(0, Math.min(1, k / (TIRAS - 1)))))); return q * q * (3 - 2 * q); }; ts.forEach((t, k) => { const A = 180 * onde(k), luz = x => Math.sin(onde(x) * Math.PI).toFixed(3); t.style.transform = `translate3d(${v ? 0 : a0 * sinal}px,${v ? a0 : 0}px,${z}px) rotate${v ? 'X' : 'Y'}(${A * (v ? 1 : -sinal)}deg)`; a0 += Math.cos(A * Math.PI / 180) * s; z += Math.sin(A * Math.PI / 180) * s; t.children[0].style.display = A < 90 ? '' : 'none'; t.children[1].style.display = A < 90 ? 'none' : ''; t.style.setProperty('--s0', luz(k - .5)); t.style.setProperty('--s1', luz(k + .5)); }); } };
}
function pegarFolha(d) {
  if (folha) return; if (!book) return pegarBloco(d); if (d < 0 && !vista) return; const a = vista * 2, ab = mesa.firstElementChild, w = LP, H = AP;
  const [frente, verso, baixo] = d > 0 ? [par(a + 1), par(a + 2), par(a + 3)] : [par(a), par(a - 1), par(a - 2)];
  // o verso precisa estar na tela para ser copiado; entra fora da vista
  const fora = h('div', { style: 'position:absolute;visibility:hidden;left:0;top:0' }, verso); ab.append(fora); const c = encurvar(frente, verso, 'x', d, w, H); fora.remove();
  const som = h('i', { class: 'baixo' }); frente.replaceWith(baixo); baixo.append(som); ab.append(c.el);
  folha = { d, w: w * 1.5, p: 0, girar: p => { c.girar(p); som.style.opacity = .11 * Math.sin(p * Math.PI) * (1 - p * .5); }, tirar: () => { som.remove(); c.el.remove(); }, fim: vai => { if (vai) vista += d; mostrarPar(); } }; girar(0);
}
function pegarBloco(d) {
  const n = folhaAtual(); if (n + d < 0) return; if (n + d >= mesa.children.length) crescer(nota.paginas.length - 1); const sai = mesa.children[d > 0 ? n : n - 1]; if (!sai || !mesa.children[n + d]) return;
  sai.querySelectorAll('.pag').forEach(e => e._p.pint || pintar(e._p)); const r = mesa.getBoundingClientRect(), c = encurvar(sai, null, 'y', 1, r.width, altF), som = h('i', { class: 'baixo' });
  const cx = h('div', { class: 'bloco', 'data-papel': mesa.dataset.papel, style: `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px` }, som, c.el);
  folha = { d, w: altF * .8, p: 0, girar: p => { const q = d > 0 ? p : 1 - p; c.girar(q); som.style.opacity = .13 * (1 - q) * Math.min(1, q * 6); }, tirar: () => cx.remove(), fim: vai => { mesa.scrollTop = (n + (vai ? d : 0)) * altF; cx.remove(); } }; girar(0);
  $('#app').append(cx); if (d > 0) mesa.scrollTop = (n + 1) * altF;
}
function girar(p) { folha.p = Math.max(0, Math.min(1, p)); folha.girar(folha.p); }
function soltarFolha(vel = 0) {
  if (!folha || folha.solta) return; const F = folha; F.solta = true; const vai = !F.volta && (F.p > .3 || vel > .35), de = F.p, ate = vai ? 1 : 0, t0 = performance.now(), dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 160 + 440 * Math.abs(ate - de);
  const q = t => { if (folha !== F) return; const k = Math.max(0, Math.min(1, (t - t0) / dur)), s = de > .05 ? 1 - (1 - k) ** 2 : k * k * (3 - 2 * k); girar(de + (ate - de) * s); if (k < 1) requestAnimationFrame(q); else { folha = null; if (vai) tatil(6); F.tirar(); F.fim(vai); } }; requestAnimationFrame(q);
}
function virar(d) { fecharPalavra(); pegarFolha(d); if (folha) { folha.p = .01; soltarFolha(1); } }

// ---------- desfazer e refazer ----------
let passos = [], voltas = [];
const setas = () => estojo.passos(passos.length, voltas.length);
function registrar(i, de, para) { passos.push({ i, de, para }); if (passos.length > 120) passos.shift(); voltas = []; setas(); }
function mudar(i, para) { const pg = nota.paginas[i], de = pg.tracos; pg.tracos = para; registrar(i, de, para); }
// o conserto da letra não é um passo novo: entra no do traço que acabou de sair
function emendar(i, para) { const u = passos[passos.length - 1], pg = nota.paginas[i]; if (u?.i === i && u.para === pg.tracos) u.para = para; pg.tracos = para; }
function passo(d) {
  fecharPalavra(); soltarLaco(); clearTimeout(tFrase); frase = null; const s = (d < 0 ? passos : voltas).pop(); if (!s) return; (d < 0 ? voltas : passos).push(s); nota.paginas[s.i].tracos = d < 0 ? s.de : s.para; tatil(6); setas();
  if (book) { if (s.i >> 1 !== vista) { vista = s.i >> 1; mostrarPar(); } } else if (s.i !== folhaAtual()) mesa.scrollTop = s.i * altF; if (els[s.i]) pintar(els[s.i]); marcaTitulo(s.i); salvar();
}
const marcaTitulo = i => { if (i) return; const c = els[0]?.el.querySelector('.titulo'); if (c) c.placeholder = nota.paginas[0].tracos.some(noTitulo) ? '' : 'Título'; };
addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && aba === 'caderno' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); passo(e.shiftKey ? 1 : -1); } });

// ---------- lápis ----------
let vivo = null, palavra = null, tPal; const dedos = new Map(); let pan = null;
const alvo = e => { const el = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList?.contains('pag')); if (!el?._p) return null; const r = el.getBoundingClientRect(); return { P: el._p, r }; };
function pressao(e, v) { return e.pointerType === 'pen' && e.pressure ? .15 + e.pressure * .85 : Math.max(.3, .72 - v * .16); }
mesa.addEventListener('pointerdown', e => {
  if (folha && !pan) return; dedos.set(e.pointerId, e); if (e.pointerType === 'pen') penVista = true;
  const seta = e.target.closest?.('.vira'); if (seta && !vivo && !apaga && !pan && e.button <= 0) { e.preventDefault(); fecharPalavra(); pan = { x: e.clientX, y: e.clientY, t: e.timeStamp, seta: +seta.dataset.d }; mesa.setPointerCapture(e.pointerId); return; }
  if (!lapisOn) { if (!mesa.classList.contains('curta') && e.pointerType === 'touch' && !naBorda(e)) pan = { x: e.clientX, y: e.clientY, id: e.pointerId, t: e.timeStamp, tecl: true }; return; }
  if (e.button > 0) return; e.preventDefault(); document.activeElement?.blur?.();
  const a = alvo(e), dedo = e.pointerType === 'touch';
  if (dedo && !a && naBorda(e)) { dedos.delete(e.pointerId); return; } // começou na borda: é gesto do aparelho
  if (dedo && (dedos.size > 1 || penVista || !a)) { if (vivo) { vivo = null; if (els[pan?.pag]) 0; redesenharVivo(); } desfazerApaga(); cancelarEspaco(); const m = centro(); pan = { x: m.x, y: m.y, t: e.timeStamp, sy: mesa.scrollTop, v: 0 }; cancelAnimationFrame(inercia); mesa.setPointerCapture(e.pointerId); return; }
  if (!a || pan) return; cancelAnimationFrame(inercia); mesa.setPointerCapture(e.pointerId); if (pincel.f === 'laco' && !borracha) return lacar(e, a); if (borracha) { if (!apaga) { fecharPalavra(); apaga = { id: e.pointerId, ...a, antes: nota.paginas[a.P.i].tracos, anel: h('i', { class: 'anel', style: `width:${RB * 2 * esc}px;height:${RB * 2 * esc}px` }) }; a.P.el.append(apaga.anel); esfregar(e); } return; } comecar(e, a);
});
// ---------- borracha ----------
const RB = 9; let apaga = null;
function faixa(P) { if (!P.cs) { P.cs = h('canvas', { class: 'vivo' }); P.el.append(P.cs); } const W = Math.round(LP * dpr()), H = Math.round(AP * dpr()); if (P.cs.width !== W || P.cs.height !== H) { P.cs.width = W; P.cs.height = H; } return P.cs; }
function esfregar(e) {
  const A = apaga, q = [(e.clientX - A.r.left) / esc, (e.clientY - A.r.top) / esc], u = A.u || q, pg = nota.paginas[A.P.i], r = apagar(pg.tracos, u, q, RB); A.u = q; A.anel.style.transform = `translate(${(q[0] - RB) * esc}px,${(q[1] - RB) * esc}px)`;
  if (r) { pg.tracos = r; pintar(A.P, { x: Math.min(u[0], q[0]) - RB - 6, y: Math.min(u[1], q[1]) - RB - 6, X: Math.max(u[0], q[0]) + RB + 6, Y: Math.max(u[1], q[1]) + RB + 6 }); }
}
function desfazerApaga() { const A = apaga; if (!A) return; apaga = null; A.anel.remove(); if (nota.paginas[A.P.i].tracos !== A.antes) { nota.paginas[A.P.i].tracos = A.antes; pintar(A.P); } }
function largarBorracha() { const A = apaga; apaga = null; A.anel.remove(); const pg = nota.paginas[A.P.i]; if (pg.tracos === A.antes) return; frase = null; registrar(A.P.i, A.antes, pg.tracos); pintar(A.P); marcaTitulo(A.P.i); salvar(); }
const centro = () => { const v = [...dedos.values()]; return { x: v.reduce((s, e) => s + e.clientX, 0) / v.length, y: v.reduce((s, e) => s + e.clientY, 0) / v.length }; };
let ultimoVivo = null; function redesenharVivo() { if (ultimoVivo) { pintar(ultimoVivo); limparFaixa(ultimoVivo); } }
const limparFaixa = P => { if (P?.cs) P.cs.width = 0; };
function comecar(e, { P, r }) {
  const x = (e.clientX - r.left) / esc, y = (e.clientY - r.top) / esc;
  if (palavra) { const b = palavra.b, longe = palavra.P !== P || x > b.X + L * .62 || x < b.x - L * .62 || y > b.Y + L * .8 || y < b.y - L * .8; if (longe) fecharPalavra(); else clearTimeout(tPal); }
  if (!P.pint) pintar(P); const k = esc * dpr();
  const q = atual(), t = {}; if (pincel.f !== 'lapis') t.k = pincel.f; if (q.c) t.c = q.c; if (pincel.f !== 'lapis' || q.n !== 1) t.l = LARGURAS[pincel.f][q.n]; if (q.o < 1) t.o = q.o; if (pincel.regua) t.reta = true;
  vivo = { id: e.pointerId, P, r, p: [], item: t, lp: ponta(P, t, k), t: e.timeStamp, u: null, rt: minuto() }; ultimoVivo = P; ponto(e);
  if (!t.reta && t.k !== 'marca') { const V = vivo; setTimeout(() => { if (vivo === V && !V.andou) abrirEspaco(V, x, y); }, 550); }
}
// rabiscar por cima: some o que estava embaixo e o próprio rabisco; o desfazer traz de volta
function apagarRabisco(P, some) {
  mudar(P.i, nota.paginas[P.i].tracos.filter(t => !some.has(t))); pintar(P); limparFaixa(P); marcaTitulo(P.i); tatil(10); clearTimeout(tPal);
  if (palavra) { palavra.t = palavra.t.filter(t => !some.has(t)); if (palavra.t.length) { palavra.b = palavra.t.map(t => limites(t.p)).reduce(uneB); tPal = setTimeout(fecharPalavra, 900); } else palavra = null; } salvar();
}
// segurar parado e arrastar: para o lado, o resto da linha anda; para baixo ou para cima, andam as linhas de baixo
let espaco = null;
function abrirEspaco(V, x, y) {
  const P = V.P, ver = () => vizinhos(nota.paginas[P.i].tracos, x, y, PAUTA, limites), z = ver(); if (!z.lado.size && !z.baixo.size) return;
  vivo = null; fecharPalavra(); clearTimeout(tFrase); pintar(P); limparFaixa(P);
  espaco = { id: V.id, V, P, n: nota, x, y, z: ver(), d: 0, eixo: '', sinal: h('i', { class: 'abre-espaco', style: `left:${x * esc}px;top:${(y - PAUTA * .42) * esc}px;height:${PAUTA * .84 * esc}px` }) }; P.el.append(espaco.sinal); tatil(14);
}
function moverEspaco(e) {
  const E = espaco, { z, P } = E, dx = (e.clientX - E.V.r.left) / esc - E.x, dy = (e.clientY - E.V.r.top) / esc - E.y;
  if (!E.eixo) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return; E.eixo = Math.abs(dy) > Math.abs(dx) ? 'y' : 'x'; if (!z[E.eixo === 'x' ? 'lado' : 'baixo'].size) { E.eixo = ''; return; }
    E.ts = E.eixo === 'x' ? z.lado : z.baixo; const cs = faixa(P), c = cs.getContext('2d'); c.clearRect(0, 0, cs.width, cs.height); for (const m of [true, false]) for (const t of E.ts) if ((t.k === 'marca') === m) desenhar(c, t, corTinta(), esc * dpr(), letraDa(nota)); P.fora = E.ts; pintar(P); E.sinal.classList.add(E.eixo);
  }
  // a linha nunca sai da folha nem passa por cima do que ficou; para baixo, anda de linha em linha
  const passo = nota.papel === 'liso' ? 1 : PAUTA, lim = (v, a, b) => Math.max(Math.min(0, a), Math.min(Math.max(0, b), v));
  E.d = E.eixo === 'x' ? lim(dx, Math.max(z.esq, colE(P.i)) + 5 - z.ini, LP / esc - dirE(P.i) - z.dir) : lim(Math.round(dy / passo) * passo, Math.ceil((z.cima + 4 - z.teto) / passo) * passo, Math.floor(((AP - reserva()) / esc - z.fundo) / passo) * passo);
  P.cs.style.transform = E.eixo === 'x' ? `translateX(${E.d * esc}px)` : `translateY(${E.d * esc}px)`; E.sinal.style.transform = P.cs.style.transform;
}
function fecharEspaco() { const E = espaco; espaco = null; E.sinal.remove(); E.P.fora = null; if (E.P.cs) E.P.cs.style.transform = ''; limparFaixa(E.P); if (frase) tFrase = setTimeout(lerFrase, 450); return E; }
function cancelarEspaco() { if (espaco) pintar(fecharEspaco().P); }
// devolve falso quando a pessoa só segurou, sem arrastar: aí era um ponto mesmo
function largarEspaco() {
  const E = fecharEspaco(), P = E.P; if (!E.eixo && E.n === nota) { vivo = E.V; vivo.lp = null; return false; }
  const pg = nota.paginas[P.i]; if (E.n !== nota || Math.abs(E.d) < 1 || ![...E.ts].every(t => pg.tracos.includes(t))) { pintar(P); return true; }
  const novos = deslocar(E.ts, E.eixo === 'x' ? E.d : 0, E.eixo === 'y' ? E.d : 0); if (frase?.P === P) { frase.t = frase.t.map(t => novos.get(t) || t); frase.b = frase.t.map(t => limites(t.p)).reduce(uneB); }
  mudar(P.i, pg.tracos.map(t => novos.get(t) || t)); pintar(P); marcaTitulo(P.i); tatil(8); salvar(); return true;
}
// lápis e caneta riscam direto na folha; marca-texto, transparência e régua são refeitos por cima a cada passo
function ponta(P, t, k) { const c = P.cv.getContext('2d'), cor = t.c || corTinta(), k0 = t.k || 'lapis'; if (t.reta || k0 === 'marca' || k0 !== 'lapis' && t.o) return null; return k0 === 'lapis' ? new Lapis(c, cor, k, t.l || 2.3, t.o ?? 1) : new Pena(c, cor, k, t.l, k0 === 'fina'); }
function porCima() { const V = vivo; if (!V || V.quadro) return; V.quadro = requestAnimationFrame(() => { V.quadro = 0; if (vivo !== V) return; const cs = faixa(V.P), c = cs.getContext('2d'); c.clearRect(0, 0, cs.width, cs.height); desenhar(c, { ...V.item, p: V.p }, corTinta(), esc * dpr(), ''); }); }
// a régua: linha reta do começo ao dedo; perto do nível, do prumo ou dos 45 graus, encaixa
function reta(a, x, y) { let d = Math.hypot(x - a[0], y - a[1]), g = Math.atan2(y - a[1], x - a[0]); const q = Math.round(g / (Math.PI / 4)) * Math.PI / 4; if (Math.abs(g - q) < .07) g = q; const n = Math.max(1, Math.ceil(d / 5)), p = []; for (let i = 0; i <= n; i++) p.push(+(a[0] + Math.cos(g) * d * i / n).toFixed(1), +(a[1] + Math.sin(g) * d * i / n).toFixed(1), .6); return p; }
function ponto(e) {
  const V = vivo, x = (e.clientX - V.r.left) / esc, y = (e.clientY - V.r.top) / esc; let v = 0;
  if (V.p.length && Math.hypot(x - V.p[0], y - V.p[1]) > 4) V.andou = true; if (V.u) { const d = Math.hypot(x - V.u[0], y - V.u[1]); if (d < .5) return; v = d / Math.max(1, e.timeStamp - V.u[3]); }
  if (e.clientY > innerHeight - reserva() - 20 && !book || book && e.clientY > innerHeight - 96) pe.classList.add('longe'); if (!estojo.el.hidden && e.clientY > estojo.el.getBoundingClientRect().top - 24) { estojo.el.classList.add('longe'); pe.classList.add('longe'); } let pr = pressao(e, v); if (V.u) pr = V.u[2] * .7 + pr * .3; V.u = [x, y, pr, e.timeStamp]; if (V.item.reta) { V.a ||= [x, y]; V.p = reta(V.a, x, y); } else V.p.push(+x.toFixed(1), +y.toFixed(1), +pr.toFixed(2)); if (V.lp) V.lp.ponto(x, y, pr); else porCima();
}
mesa.addEventListener('pointermove', e => {
  if (dedos.has(e.pointerId)) dedos.set(e.pointerId, e);
  if (vivo?.id === e.pointerId) { const c = e.getCoalescedEvents?.(); for (const q of c?.length ? c : [e]) ponto(q); return; }
  if (laco?.id === e.pointerId) return moverLaco(e);
  if (espaco?.id === e.pointerId) return moverEspaco(e);
  if (apaga?.id === e.pointerId) { const c = e.getCoalescedEvents?.(); for (const q of c?.length ? c : [e]) esfregar(q); return; }
  if (!pan || !dedos.has(e.pointerId)) return; const m = centro(); pan.foi = Math.max(pan.foi || 0, Math.hypot(m.x - pan.x, m.y - pan.y));
  if (book) { const dx = m.x - pan.x; if (!folha && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(m.y - pan.y)) { fecharPalavra(); pegarFolha(dx < 0 ? 1 : -1); } if (folha) girar(-folha.d * dx / folha.w); pan.vx = Math.abs(dx) / Math.max(1, e.timeStamp - pan.t); }
  else { const dy = m.y - pan.y; if (!folha && Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(m.x - pan.x)) { fecharPalavra(); pegarFolha(dy < 0 ? 1 : -1); } if (folha) girar(-folha.d * dy / folha.w); pan.vx = -(folha?.d || 1) * dy / Math.max(1, e.timeStamp - pan.t); }
});
let inercia = 0;
const soltou = e => {
  pe.classList.remove('longe'); estojo.el.classList.remove('longe'); dedos.delete(e.pointerId); if (laco?.id === e.pointerId) return largarLaco(e); if (espaco?.id === e.pointerId && largarEspaco()) return; if (apaga?.id === e.pointerId) return largarBorracha();
  if (vivo?.id === e.pointerId) {
    const V = vivo;
    if (nota.estado === 'pronta' && e.timeStamp - V.t < 350 && Math.hypot(V.u[0] - V.p[0], V.u[1] - V.p[1]) < 6) { const a = anotacaoEm(V.P.i, V.p[0], V.p[1]); if (a) { vivo = null; pintar(V.P); limparFaixa(V.P); abrirMomento(a); return; } }
    vivo = null; V.lp?.fim(); const { reta: rg, ...est } = V.item, t = { p: V.p, rt: V.rt, ...est }, pg = nota.paginas[V.P.i], some = !rg && t.k !== 'marca' && rabiscou(t.p, pg.tracos); if (some) return apagarRabisco(V.P, some); mudar(V.P.i, [...pg.tracos, t]); marcaTitulo(V.P.i);
    const b = limites(t.p); if (!V.lp) { const g = (t.l || 3) + 3; limparFaixa(V.P); pintar(V.P, { x: b.x - g, y: b.y - g, X: b.X + g, Y: b.Y + g }); } if (rg || t.k === 'marca') { crescer(V.P.i); salvar(); return; } if (!palavra) palavra = { P: V.P, t: [], b }; else palavra.b = { x: Math.min(palavra.b.x, b.x), y: Math.min(palavra.b.y, b.y), X: Math.max(palavra.b.X, b.X), Y: Math.max(palavra.b.Y, b.Y) }; palavra.t.push(t);
    clearTimeout(tPal); tPal = setTimeout(fecharPalavra, 900); crescer(V.P.i); salvar(); return;
  }
  if (pan && !dedos.size) { const q = pan; pan = null; if (folha) { if (e.type === 'pointercancel') { folha.volta = true; } return soltarFolha(q.vx || 0); } if (q.seta && e.type === 'pointerup' && (q.foi || 0) < 10) virar(q.seta); }
};
mesa.addEventListener('pointerup', soltou); mesa.addEventListener('pointercancel', e => { if (laco?.id === e.pointerId) { laco.sai = true; } if (apaga?.id === e.pointerId) desfazerApaga(); if (espaco?.id === e.pointerId) cancelarEspaco(); if (vivo?.id === e.pointerId) { vivo = null; redesenharVivo(); } soltou(e); });
mesa.addEventListener('scroll', () => { const u = els[els.length - 1]; if (!book && u && mesa.scrollTop + mesa.clientHeight * 1.6 > mesa.scrollHeight) crescer(nota.paginas.length - 1);   if (!lapisOn && !book && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { clearTimeout(tParou); tParou = setTimeout(() => { if (!pan && !dedos.size) irFolha(Math.round(mesa.scrollTop / altFolha())); }, 140); }
}, { passive: true }); let tParou;
addEventListener('keydown', e => { if (book && aba === 'caderno' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { if (e.key === 'ArrowRight') virar(1); if (e.key === 'ArrowLeft') virar(-1); } });
let tRoda = 0; mesa.addEventListener('wheel', e => { if (!book) { e.preventDefault(); if (e.timeStamp - tRoda > 420 && Math.abs(e.deltaY) > 8) { tRoda = e.timeStamp; if (!folha) irFolha(folhaAtual() + Math.sign(e.deltaY)); } return; } if (book && !folha && Math.abs(e.deltaX) > 24) virar(e.deltaX > 0 ? 1 : -1); }, { passive: false });
function fecharPalavra() {
  clearTimeout(tPal); const w = palavra; palavra = null; if (!w) return; if (leLetra) return juntarFrase(w); embelezar(w.P, w.t);
}
// sem leitor de letra no aparelho, ou quando ele não entende: alisa e assenta o traço da pessoa
function embelezar(P, ts) {
  const pg = nota.paginas[P.i], vale = ts.filter(t => pg.tracos.includes(t)); if (!vale.length) return vale; const r = cal.corrigir(vale.map(t => t.p), PAUTA, passoPauta()); if (!r) return vale;
  const novo = new Map(vale.map((t, i) => [t, { ...t, p: r.tracos[i], b: null }])); emendar(P.i, pg.tracos.map(t => novo.get(t) || t)); repintar(P, [...novo.keys(), ...novo.values()]); salvar(); return [...novo.values()];
}
const passoPauta = () => nota.papel === 'pontado' || nota.papel === 'quad' ? PAUTA / 2 : PAUTA;
function repintar(P, ts) {
  if (!P.pint || els[P.i] !== P || !ts.length) return; const b = ts.map(t => limites(t.p)), g = 5 + Math.max(...ts.map(t => t.l || 3)); pintar(P, { x: Math.min(...b.map(q => q.x)) - g, y: Math.min(...b.map(q => q.y)) - g, X: Math.max(...b.map(q => q.X)) + g, Y: Math.max(...b.map(q => q.Y)) + g });
  if (vivo?.P === P && vivo.lp) { const V = vivo; V.lp = ponta(P, V.item, esc * dpr()); for (let i = 0; i < V.p.length; i += 3) V.lp.ponto(V.p[i], V.p[i + 1], V.p[i + 2]); }
}

// ---------- passar a limpo: do garrancho para a letra escolhida ----------
// a linha é lida inteira, com o que já tinha sido escrito nela; na dúvida ou em desenho, fica o traço da pessoa
let leLetra = false, frase = null, tFrase; const linhasLidas = new Map();
if (nativo === 'ios') Promise.resolve(chamar('leitor')).then(v => { leLetra = !!v; }).catch(() => { });
const TAM = L * .9, uneB = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), X: Math.max(a.X, b.X), Y: Math.max(a.Y, b.Y) });
function juntarFrase(w) {
  const f = frase; if (f && (f.P !== w.P || !mesmaLinha(f.b, w.b))) lerFrase();
  if (frase) { frase.t.push(...w.t); frase.b = uneB(frase.b, w.b); } else frase = { P: w.P, n: nota, t: [...w.t], b: w.b };
  clearTimeout(tFrase); tFrase = setTimeout(lerFrase, 450);
}
const mesmaLinha = (a, b) => { const c = (b.y + b.Y) / 2, m = Math.min(b.Y, a.Y) - Math.max(b.y, a.y); return (m > .35 * Math.min(b.Y - b.y, a.Y - a.y) || c > a.y && c < a.Y) && b.x < a.X + PAUTA * 2.2 && b.X > a.x - PAUTA * 2.2; };
let filaLer = Promise.resolve(); // uma leitura por vez: a seguinte já conta com o que esta passou a limpo
function lerFrase() { clearTimeout(tFrase); const f = frase; frase = null; if (f) filaLer = filaLer.then(() => lerJa(f)).catch(() => { }); }
async function lerJa(f) {
  if (f.n !== nota) return; const pg = nota.paginas[f.P.i], i = f.P.i; let novos = f.t.filter(t => pg.tracos.includes(t)); if (!novos.length) return;
  // continuação de uma linha já passada a limpo: lê tudo de novo, junto
  let ant = null; for (const [g, l] of linhasLidas) if (l.i === i && l.n === nota && mesmaLinha(l.b, f.b) && l.palavras.every(p => pg.tracos.includes(p))) ant = { g, ...l };
  const crus = ant ? [...ant.crus, ...novos] : novos, b = crus.map(t => limites(t.p)).reduce(uneB), alt = b.Y - b.y;
  const cobre = pg.tracos.some(t => t.txt != null && !ant?.palavras.includes(t) && t.p[0] < b.X && t.p[3] > b.x && t.p[1] < b.Y - alt * .3 && t.p[4] > b.y + alt * .3); // riscou ou circulou uma palavra: é desenho
  let tx = ''; if (!cobre && alt < PAUTA * 2 && alt > 3) try { tx = String(await chamar('ler', { tracos: crus.map(t => t.p) }) || '').replace(/\s+/g, ' ').trim(); } catch { }
  if (f.n !== nota || !novos.every(t => pg.tracos.includes(t)) || ant && !ant.palavras.every(p => pg.tracos.includes(p))) return;
  const n = tx.replace(/\s/g, '').length, media = (b.X - b.x) / Math.max(1, n);
  const absurda = /\p{L}{3,}\d|\d{3,}\p{L}{3,}|[«»|~^_{}<>\\]/u.test(tx); // letra e número embolados: o leitor não entendeu
  if (absurda || !/[\p{L}\p{N}]/u.test(tx) || n > crus.length * 9 + 3 || media > PAUTA * 1.35 || media < 3.2 || n === 1 && alt > PAUTA * 1.25) {
    // pode ser só o começo da palavra: guarda para ler junto com o que vier
    const ficou = embelezar(f.P, novos) || []; if (cobre || alt > PAUTA * 1.3 || crus.length > 40) return; const g = ant?.g || crypto.randomUUID(); linhasLidas.set(g, { i, n: nota, b, crus, palavras: [...(ant?.palavras || []), ...ficou] }); return;
  }
  // a linha em que a pessoa escreveu
  const pe = crus.map(t => limites(t.p)).filter(q => q.Y - q.y > alt * .28).map(q => q.Y).sort((a, c) => a - c), pes = pe.length ? pe[pe.length >> 1] : b.Y, ps = passoPauta(), limpas = ant?.palavras.filter(p => p.txt != null) || [], base = limpas.length ? limpas[0].y : Math.max(ps, Math.round(pes / ps) * ps) - 5;
  const g = ant?.g || crypto.randomUUID(), cor = novos[0], meioDe = t => { const q = limites(t.p); return (q.x + q.X) / 2; }, pal = tx.split(' '); let feito = 0;
  const itens = pal.map(s => { const onde = b.x + (b.X - b.x) * (feito + s.length / 2) / Math.max(1, tx.length); feito += s.length + 1; const dono = crus.reduce((m, t) => Math.abs(meioDe(t) - onde) < Math.abs(meioDe(m) - onde) ? t : m); return { txt: s, g, y: base, x: 0, tam: TAM, rt: dono.rt, ...(dono.c ? { c: dono.c } : cor.c && !limpas.length ? { c: cor.c } : {}), ...(dono.o ? { o: dono.o } : {}) }; });
  assentar(itens, limpas.length ? Math.min(limpas[0].x, b.x < limpas[0].x - PAUTA * .4 ? b.x : 1e9) : b.x, i); const tira = new Set([...novos, ...(ant?.palavras || [])]), primeiro = pg.tracos.findIndex(t => tira.has(t)), fica = pg.tracos.filter(t => !tira.has(t)); fica.splice(Math.max(0, primeiro), 0, ...itens);
  mudar(i, fica); linhasLidas.delete(g); linhasLidas.set(g, { i, n: nota, b, crus, palavras: itens }); if (linhasLidas.size > 6) linhasLidas.delete(linhasLidas.keys().next().value);
  repintar(f.P, [...tira, ...itens]); marcaTitulo(i); salvar();
}
// põe as palavras em fila; se a letra for larga demais para a folha, diminui a linha
function assentar(itens, x0, i) {
  const fam = letraDa(nota), fim = LP / esc - dirE(i); let tam = TAM, w; const conta = () => itens.reduce((s, t) => s + medirTexto(t.txt, tam, fam), 0) + (itens.length - 1) * tam * .3;
  w = conta(); if (x0 + w > fim) x0 = Math.max(colE(i) + 6, fim - w); if (x0 + w > fim) tam *= Math.max(.55, (fim - x0) / w);
  let x = x0; for (const t of itens) { t.tam = +tam.toFixed(1); t.x = +x.toFixed(1); const l = medirTexto(t.txt, tam, fam); t.p = [t.x, +(t.y - tam * .78).toFixed(1), .5, +(x + l).toFixed(1), +(t.y + tam * .24).toFixed(1), .5]; t.b = null; x += l + tam * .3; }
}
async function trocarFonte(id) {
  fecharPalavra(); nota.fonte = id; localStorage.setItem('scopo.fonte', id); tatil(8); porLetra(); try { await document.fonts.load(`20px ${letraDa(nota)}`); } catch { }
  passos = []; voltas = []; linhasLidas.clear(); setas();
  nota.paginas.forEach((p, i) => { const g = new Map(); p.tracos = p.tracos.map(t => { if (t.txt == null) return t; const c = { ...t }; g.set(t.g, [...g.get(t.g) || [], c]); return c; }); for (const q of g.values()) { q.sort((a, b) => a.x - b.x); assentar(q, q[0].x, i); } });
  const n = book ? 0 : folhaAtual(); if (aba === 'caderno') { montar(); if (!book) mesa.scrollTop = n * altF; } salvar();
}

// ---------- laço ----------
// contorna o que quer pegar; depois arrasta, ou apaga
let laco = null, preso = null;
function soltarLaco() { if (!preso) return; preso.cx.remove(); preso = null; }
function lacar(e, a) {
  const x = (e.clientX - a.r.left) / esc, y = (e.clientY - a.r.top) / esc; fecharPalavra();
  if (preso && preso.P === a.P && x > preso.b.x - 8 && x < preso.b.X + 8 && y > preso.b.y - 8 && y < preso.b.Y + 8) {
    const P = a.P, cs = faixa(P), c = cs.getContext('2d'); c.clearRect(0, 0, cs.width, cs.height); for (const t of preso.ts) desenhar(c, t, corTinta(), esc * dpr(), letraDa(nota)); P.fora = preso.ts; pintar(P); laco = { id: e.pointerId, ...a, x, y, dx: 0, dy: 0, leva: true }; return;
  }
  soltarLaco(); laco = { id: e.pointerId, ...a, pts: [[x, y]] };
}
function moverLaco(e) {
  const K = laco, x = (e.clientX - K.r.left) / esc, y = (e.clientY - K.r.top) / esc;
  if (K.leva) { K.dx = x - K.x; K.dy = y - K.y; K.P.cs.style.transform = preso.cx.style.transform = `translate(${K.dx * esc}px,${K.dy * esc}px)`; return; }
  K.pts.push([x, y]); const cs = faixa(K.P), c = cs.getContext('2d'), k = esc * dpr(); c.clearRect(0, 0, cs.width, cs.height); c.strokeStyle = corTinta(); c.lineWidth = 1.6 * dpr(); c.setLineDash([7 * dpr(), 5 * dpr()]); c.beginPath(); K.pts.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](a * k, b * k)); c.stroke(); c.setLineDash([]);
}
function deslocar(ts, dx, dy) {
  const gs = new Map(); return new Map([...ts].map(t => { const p = t.p.map((v, i) => i % 3 === 0 ? +(v + dx).toFixed(1) : i % 3 === 1 ? +(v + dy).toFixed(1) : v), q = { ...t, p, b: null }; if (t.txt != null) { if (!gs.has(t.g)) gs.set(t.g, crypto.randomUUID()); q.g = gs.get(t.g); q.x = +(t.x + dx).toFixed(1); q.y = +(t.y + dy).toFixed(1); } return [t, q]; }));
}
function largarLaco() {
  const K = laco, P = K.P, pg = nota.paginas[P.i]; laco = null; if (P.cs) P.cs.style.transform = ''; limparFaixa(P);
  if (K.leva) {
    P.fora = null; const ts = preso.ts, foi = !K.sai && Math.hypot(K.dx, K.dy) > 1; if (!foi) { preso.cx.style.transform = ''; return pintar(P); }
    const novos = deslocar(ts, K.dx, K.dy);
    mudar(P.i, pg.tracos.map(t => novos.get(t) || t)); pintar(P); marcaTitulo(P.i); prender(P, new Set(novos.values())); return salvar();
  }
  const q = K.pts; if (K.sai || q.length < 4) return; const dentro = (x, y) => { let d = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > y) !== (q[j][1] > y) && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) d = !d; return d; };
  const ts = pg.tracos.filter(t => { if (t.txt != null) return dentro((t.p[0] + t.p[3]) / 2, (t.p[1] + t.p[4]) / 2); let n = 0; for (let i = 0; i < t.p.length; i += 3) n += dentro(t.p[i], t.p[i + 1]); return n > t.p.length / 3 * .6; }); if (ts.length) prender(P, new Set(ts));
}
function prender(P, ts) {
  soltarLaco(); const b = [...ts].map(t => limites(t.p)).reduce(uneB), pg = nota.paginas[P.i];
  const cx = h('div', { class: 'preso', style: `left:${(b.x - 8) * esc}px;top:${(b.y - 8) * esc}px;width:${(b.X - b.x + 16) * esc}px;height:${(b.Y - b.y + 16) * esc}px` }, h('button', { class: b.y < 60 ? 'baixo-p' : '', 'aria-label': 'Apagar o que está no laço', html: IC.lixo, onpointerdown: e => e.stopPropagation(), onclick: () => { soltarLaco(); mudar(P.i, pg.tracos.filter(t => !ts.has(t))); pintar(P); marcaTitulo(P.i); tatil(8); salvar(); } }));
  P.el.append(cx); preso = { P, ts, b, cx }; tatil(6);
}

// ---------- teclado ----------
function tocarModo(m) { const ja = bSw.dataset.modo === m; if (m === 'teclado') { estojo.abrir(false); if (ja) return estojo.abrirLetras(estojo.letras.hidden); } else if (m === 'borracha') { pincel.f = 'borracha'; estojo.pintar(); } else { const era = pincel.f; if (era === 'borracha') pincel.f = pincel.ultima || 'lapis'; estojo.abrir(!ja || estojo.el.hidden); pontoCor(); if (ja) return; } modo(m); }
function modo(m) { const l = m !== 'teclado'; fecharPalavra(); soltarLaco(); lapisOn = l; borracha = m === 'borracha'; bSw.dataset.modo = m; for (const b of bSw.querySelectorAll('button')) b.setAttribute('aria-checked', String(b.dataset.m === m)); document.body.classList.toggle('teclado', !l); tatil(8); if (l) document.activeElement?.blur?.(); else { const i = book ? vista * 2 : els.findIndex(P => P.el.getBoundingClientRect().bottom > mesa.getBoundingClientRect().top + 60); const ta = els[Math.max(0, i)]?.ta; ta?.focus({ preventScroll: true }); ta?.setSelectionRange(ta.value.length, ta.value.length); } }
function digitou(i, ta) {
  if (!ta.isConnected) return; const p = nota.paginas[i];
  if (ta.scrollHeight > ta.clientHeight + PAUTA * esc * 1.5) { // colou um texto maior que a página: distribui pelas seguintes
    p.texto = ta.value; const j = Math.max(i, acomodar()); if (book) vista = j >> 1; montar(); if (!book) mesa.scrollTop = Math.floor(j / porFolha) * altF; const q = els[j]?.ta; q?.focus({ preventScroll: true }); q?.setSelectionRange(q.value.length, q.value.length); return salvar();
  }
  if (ta.scrollHeight > ta.clientHeight + 6 && ta.selectionStart === ta.value.length) {
    let c = Math.max(ta.value.lastIndexOf(' ', ta.value.length - 2), ta.value.lastIndexOf('\n', ta.value.length - 1)); if (c < 0) c = ta.value.length - 1; const sobra = ta.value.slice(c + 1); ta.value = ta.value.slice(0, c); p.texto = ta.value; ta.scrollTop = 0;
    garantir(i + 1); if (book && i % 2) { vista++; mostrarPar(); } else if (!els[i + 1]) { book ? par(i + 1) : crescer(i); } const P = els[i + 1]; P.ta.value = sobra + (P.ta.value ? '\n' + P.ta.value : ''); nota.paginas[i + 1].texto = P.ta.value; P.ta.focus(); P.ta.setSelectionRange(sobra.length, sobra.length); if (!book && innerHeight === visualViewport?.height) irFolha(Math.floor((i + 1) / porFolha)); else P.el.scrollIntoView({ block: 'nearest' });
  } else p.texto = ta.value;
  const agora = minuto(); if (agora != null) { const l = ta.value.slice(0, ta.selectionStart).split('\n').length - 1; p.tl[l] ??= agora; } salvar();
}

// ---------- gravação ----------
const CHEIO = 'O aparelho está sem espaço. A gravação parou aqui e o que já foi gravado está guardado. Libere espaço e toque no microfone para continuar.';
const grav = new (nativo ? GravadorNativo : Gravador)(est => { if (est === 'caiu') aviso('O sistema tomou o microfone. Toque nele para continuar gravando.'); if (est === 'cheio') aviso(CHEIO); if (est === 'semreuniao') aviso('O som da reunião parou. Continuo gravando só o seu microfone.'); if (est === 'semmic') aviso('Sem microfone: estou gravando só o som da reunião.'); cabeca(); contarGravacao(); });
// gravando aqui, ou no outro aparelho com esta mesma nota aberta
const longe = () => !grav.ativo && remoto?.id === nota?.id ? remoto : null, msLonge = r => r.ms + performance.now() - r.em;
const minuto = () => grav.ativo ? Math.round(grav.ms()) : longe() ? Math.round(msLonge(longe())) : null;
function cabeca() {
  const r = longe(), g = grav.ativo || !!r, tem = nota.estado === 'aberta' && nota.audio.length > 0; document.body.classList.toggle('gravando', g); bMic.setAttribute('aria-label', r ? `Gravando no ${elo.par?.nome}. Toque para parar de gravar` : g ? 'Gravando. Toque para parar de gravar' : 'Gravar'); bMic.setAttribute('aria-pressed', String(g));
  elHora.hidden = !g; elCrono.hidden = bStop.hidden = !(g || tem); bMic.hidden = nota.estado !== 'aberta'; bBusca.hidden = !bMic.hidden; topo.classList.toggle('grava', g || tem); const lig = !!elo?.ligado, mr = modoReuniao(); chModo.hidden = nota.estado !== 'aberta' || g; elFixo.hidden = !g; elFixo.textContent = mr === 'remoto' ? 'Remoto' : 'Presencial'; for (const b of chModo.children) b.setAttribute('aria-checked', String(b.dataset.r === mr)); chModo.classList.toggle('ligado', lig); bElo.hidden = !(lig && g); bElo.classList.toggle('sim', lig); if (lig) bElo.setAttribute('aria-label', `Ligado ao ${elo.par.nome}`); relogio();
}
function relogio() { const m = minuto(); if (m != null) elHora.textContent = ex.hora(Date.now(), true); const t = ex.tempo((m ?? nota?.dur ?? 0) / 1000); if (elCrono.textContent !== t) elCrono.textContent = t; }
setInterval(relogio, 250);
let ocupado = false;
// só o Chrome e o Edge do computador entregam o som da reunião; Safari e Firefox entregam só a imagem
const noComputador = !nativo && !/Android|iPhone|iPad/.test(navigator.userAgent) && !!navigator.mediaDevices?.getDisplayMedia, ouveReuniao = noComputador && /Chrome\/|Chromium\//.test(navigator.userAgent);
async function alternarMic() {
  if (ocupado) return; if (longe()) { tatil(); return elo.dizer({ t: 'pausa', id: nota.id }); }
  if (grav.ativo || grav.tela || modoReuniao() === 'presencial') return gravarOuParar(); tatil();
  if (noComputador) reuniaoOnline(); else if (elo.ligado) aviso(`No modo remoto quem grava é o computador. Toque no microfone dele.`); else painelElo();
}
async function gravarOuParar() {
  if (ocupado) return; ocupado = true; tatil();
  try { if (grav.ativo) await grav.pausar(); else { if (!nativo && !window.MediaRecorder) throw 0; await grav.iniciar(nota); salvar(nota, true); if (elo.ligado && nota.sinc?.par !== elo.par.sala) levar(); } } catch (e) { grav.largarReuniao(); aviso(e?.name === 'QuotaExceededError' ? CHEIO : 'O microfone está bloqueado. Libere o microfone para este site nos ajustes do navegador.'); } finally { ocupado = false; cabeca(); }
}
function reuniaoOnline(falta) {
  const d = h('div', { class: 'consente', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Gravar reunião remota' }), sai = () => d.remove(), li = (n, t, x) => h('li', {}, h('i', { class: 'num-p' }, n), h('div', {}, h('b', {}, t), h('p', {}, x)));
  const vai = async () => { let ok; try { ok = await grav.escolherReuniao(); } catch (e) { if (/system/i.test(e?.message)) { sai(); aviso('O sistema não deixou o navegador captar a tela. Libere em Ajustes do Sistema, Privacidade, Gravação de Tela e Áudio.'); } return; } sai(); if (ok) await gravarOuParar(); else reuniaoOnline(true); };
  d.append(h('div', {}, h('h1', {}, falta ? 'Faltou ligar o áudio' : 'Gravar a reunião'), !ouveReuniao ? h('p', {}, 'Este navegador não entrega o som da reunião. Abra o Scopo no Chrome ou no Edge deste computador para gravar as duas partes, mesmo de fone.') : h('p', {}, falta ? 'O navegador compartilhou só a imagem. Escolha de novo e ligue a chave de áudio antes de compartilhar.' : 'O Scopo grava a sua voz e a dos outros, mesmo de fone. O navegador vai pedir a sua autorização.'),
    ouveReuniao ? h('ul', {}, li('1', 'Escolha onde está a reunião', 'No navegador, escolha a guia dela. No aplicativo do Zoom ou do Teams, escolha a tela inteira.'), li('2', 'Ligue a chave de áudio', 'Ela fica na mesma janela, embaixo.'), li('3', 'Compartilhe', 'Só o som é guardado. Ninguém vê a sua tela.')) : null,
    ouveReuniao ? h('button', { class: 'cheio', onclick: vai }, falta ? 'Escolher de novo' : 'Escolher a reunião') : null, h('button', { class: ouveReuniao ? 'link' : 'cheio', onclick: () => { sai(); if (falta) gravarOuParar(); } }, falta ? 'Gravar só o microfone' : 'Voltar')));
  d.onkeydown = e => { if (e.key === 'Escape') sai(); }; document.body.append(d); d.querySelector('button').focus();
}
async function encerrar() {
  if (ocupado) return; if (elo.ligado && nota.sinc && (longe() || !grav.ativo && await incompleta(nota))) { tatil(18); fecharPalavra(); return elo.dizer({ t: 'encerra', id: nota.id }); } if (!grav.ativo && await incompleta(nota)) return aviso(`Parte do áudio ainda está no ${elo.par?.nome || 'outro aparelho'}. Abra o Scopo nele para terminar.`); ocupado = true; tatil(18); fecharPalavra(); const n = nota;
  const f = h('div', { class: 'fim', role: 'status', 'aria-label': 'Reunião guardada', html: '<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="46"/><path d="M40 61.5l14 14.5 27-31"/></svg>' }); document.body.append(f);
  try { await grav.pausar(); grav.largarReuniao(); for (const x of n.extras || []) somarAudio(n, x); n.extras = []; n.estado = 'fila'; n.faz = n.sinc ? elo.eu : undefined; await salvar(n, true); } catch { n.estado = 'aberta'; f.remove(); aviso(CHEIO); cabeca(); return; } finally { ocupado = false; }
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
  if (n.apagada) return;
  anda[n.id] = { k: 0, n: n.audio.length, p: 0 }; n.erro = ''; progresso();
  try {
    let ok = 0;
    for (const s of n.audio) { if (n.apagada) break; let pcm; try { pcm = await pcm16k(await blobDe(s)); } catch { anda[n.id].k++; continue; } ok++; await pedir(n.id, { t: 'parte', id: n.id, pcm, ini: s.ini }, [pcm.buffer]); anda[n.id].k++; anda[n.id].p = 0; }
    if (!ok) throw new Error('áudio ilegível');
    n.falas = await pedir(n.id, { t: 'juntar', id: n.id }); const ids = [...new Set(n.falas.map(f => f.v))], sug = sugerirNomes(n.falas), ant = n.vozes; n.vozes = {};
    ids.forEach((v, i) => n.vozes[v] = { nome: sug[v] || ant[v]?.nome || `Pessoa ${i + 1}`, eu: ids.length === 1 && false }); n.fundo = null; n.validada = false; n.resumoValidado = ''; n.resumo = textoResumo(n, relatorio(n)); n.estado = 'pronta';
  } catch (e) { n.estado = 'erro'; n.erro = String(e.message || e); }
  delete anda[n.id]; if (n.apagada) return progresso(); await salvar(n, true); progresso(); if (nota?.id === n.id) abrir(n, n.estado === 'pronta' ? 'resumo' : aba);
}
function situacao(n) {
  const a = anda[n.id]; if (a) return !baixou ? `Baixando a IA do aparelho, ${Math.round(baixa * 100)}%` : `Transcrevendo, ${Math.min(99, Math.round((a.k + a.p) / a.n * 100))}%`;
  return n.estado === 'fila' && doOutro(n) ? `Transcrevendo no ${elo.par?.nome || 'outro aparelho'}` : n.estado === 'fila' ? 'Na fila para transcrever' : n.estado === 'erro' ? 'A transcrição falhou. Toque para tentar de novo' : n.estado === 'pronta' ? (n.validada ? 'Resumo validado' : 'Resumo pronto') : n.estado === 'aberta' && !n.audio.length ? 'Salva, sem áudio' : '';
}
function progresso() { if (gaveta.classList.contains('on') && !puxa?.foi) listar(); if (nota && nota.estado !== 'aberta' && nota.estado !== 'pronta') pintarLeitura(); progressoTexto(); }
function anotacoes(n) {
  const out = []; n.paginas.forEach((p, i) => { p.texto.split('\n').forEach((t, l) => { if (t.trim() && p.tl[l] != null) out.push({ rt: p.tl[l], texto: t }); }); let g = null;
    for (const t of p.tracos) { if (t.rt == null) continue; if (g && t.rt - g.fim < 5000) { g.tracos.push(t); g.fim = t.rt; } else out.push(g = { rt: t.rt, fim: t.rt, tracos: [t], pag: i }); } for (const m of p.midias) if (m.rt != null) out.push({ rt: m.rt, midia: m }); });
  for (const a of out) if (a.tracos?.every(t => t.txt != null)) a.texto = ex.escrito(a).replace(/\n/g, ' ');
  return out.sort((a, b) => a.rt - b.rt);
}
const relatorio = n => analisar({ falas: n.falas || [], vozes: n.vozes, notas: anotacoes(n) });
const textoResumo = (n, r) => r.resumo.length ? r.resumo.map(x => `${x.quem}: ${x.texto}`).join('\n') : (n.falas?.length ? 'A conversa foi curta demais para resumir. Veja a transcrição.' : 'Nenhuma fala foi reconhecida nesta gravação.');

// ---------- câmera e arquivos ----------
async function abrirCamera() { const r = await fotografar($('#app'), tatil); if (r?.erro) return aviso(r.erro); if (r?.blob) await porFoto(r.blob, `Documento ${ex.hora(Date.now())}.jpg`); }
function lugar(alt) {
  let i = book ? vista * 2 : Math.max(0, els.findIndex(P => P.el.getBoundingClientRect().bottom > mesa.getBoundingClientRect().top + mesa.clientHeight * .35)); const H = (AP - reserva()) / esc; alt = Math.min(alt, H - L);
  for (; ; i++) { garantir(i); const p = nota.paginas[i]; let y = i ? L * .4 : PAUTA * 2.1; for (const t of p.tracos) y = Math.max(y, limites(t.p).Y + 8); for (const m of p.midias) y = Math.max(y, m.y + m.h + 10); if (p.texto) y = Math.max(y, iniTexto(i) + p.texto.split('\n').length * PAUTA + 8); if (y + alt <= H - 4) return { i, y, alt }; }
}
async function porMidia(blob, nome, w, alt, foto) { const arq = crypto.randomUUID(); await gravar('arquivos', blob, arq); const a = lugar(alt), k = a.alt / alt; nota.paginas[a.i].midias.push({ arq, nome, foto, x: colE(a.i) + 10, y: a.y, w: foto ? w * k : w, h: a.alt, rt: minuto() }); salvar(); const sy = mesa.scrollTop; if (book) vista = a.i >> 1; montar(); if (!book) { mesa.scrollTop = sy; irFolha(Math.floor(a.i / porFolha)); } }
async function porFoto(b, nome) { const im = await createImageBitmap(b); const w = larguraE() * (LP < 500 ? .74 : .5); await porMidia(b, nome, w, w * im.height / im.width, true); im.close(); }
function somarAudio(n, x) { n.audio.push({ id: crypto.randomUUID(), arquivo: x.arq, ini: n.dur, dur: x.dur, n: 0, tipo: x.tipo, nome: x.nome, de: elo.eu || undefined }); n.dur += x.dur; }
const duracao = b => new Promise(ok => { const a = document.createElement('video'); a.preload = 'metadata'; a.onloadedmetadata = () => ok(isFinite(a.duration) ? a.duration * 1000 : 0); a.onerror = () => ok(0); a.src = URL.createObjectURL(b); });
async function anexar(fs) {
  let som = false; for (const f of fs) {
    if (/^(audio|video)\//.test(f.type)) { const arq = crypto.randomUUID(); await gravar('arquivos', f, arq); let dur = await duracao(f); if (!dur) try { dur = (await pcm16k(f)).length / 16; } catch { aviso(`Não consegui ler o som de ${f.name}.`); continue; } const x = { arq, dur, tipo: f.type, nome: f.name }; if (grav.ativo) (nota.extras ||= []).push(x); else { somarAudio(nota, x); som = true; } await porMidia(f, f.name, larguraE() * .8, L * 1.2, false); }
    else if (/^image\//.test(f.type)) await porFoto(f, f.name).catch(() => porMidia(f, f.name, larguraE() * .8, L * 1.2, false)); else await porMidia(f, f.name, larguraE() * .8, L * 1.2, false);
  }
  if (som) { const n = nota; n.estado = 'fila'; await salvar(n, true); abrir(n, 'resumo'); processar(n); }
}

// ---------- notas guardadas ----------
// ---------- busca ----------
const cBusca = h('input', { type: 'search', placeholder: 'Buscar notas...', 'aria-label': 'Buscar notas', autocomplete: 'off', enterkeyhint: 'search', oninput: () => corpoLista() });
const simples = t => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const achou = (n, q) => simples([ex.nomeDa(n), n.titulo, n.local, n.resumo, ...n.paginas.flatMap(p => [p.texto, ex.escrito(p)]), ...(n.falas || []).map(f => f.texto), ...Object.values(n.vozes || {}).map(v => v.nome)].join(' ')).includes(q);
function abrirGaveta(on) { deslizada = null; marcadas = null; cBusca.value = ''; if (on) { fecharPalavra(); listar(); } gaveta.classList.toggle('on', on); veu.classList.toggle('on', on); gaveta.inert = !on; }
function miniTitulo(n) { const ts = n.paginas[0].tracos.filter(noTitulo); if (n.nome || n.titulo || !ts.length || ex.tituloMao(n)) return null; const c = h('canvas', { class: 'mini', width: 460, height: 68 }), b = ts.map(t => limites(t.p)), x = Math.min(...b.map(q => q.x)) - 3, y = Math.min(...b.map(q => q.y)) - 3, X = Math.max(...b.map(q => q.X)), Y = Math.max(...b.map(q => q.Y)), k = Math.min(1.9, 440 / (X - x + 3), 62 / (Y - y + 3)), g = c.getContext('2d'); g.translate(-x * k, -y * k); ts.forEach(t => desenhar(g, t.k || t.l || t.txt != null ? t : { ...t, l: 2.8 }, corTinta(), k, letraDa(n))); return c; }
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
// ---------- deslizar para a esquerda e apagar ----------
const ABRE = 92; let puxa = null, deslizada = null, soltouEm = 0;
function deslizar(item, n) {
  const d = item.firstElementChild, vai = x => { d.style.transform = x ? `translateX(${x}px)` : ''; }, abre = on => { if (on && deslizada && deslizada !== n.id) gaveta.querySelector('.item.puxado')?.fechar(); deslizada = on ? n.id : deslizada === n.id ? null : deslizada; item.classList.toggle('puxado', on); d.style.transition = ''; vai(on ? -ABRE : 0); };
  item.fechar = () => abre(false); if (deslizada === n.id) abre(true);
  d.addEventListener('pointerdown', e => { if (e.button > 0 || puxa) return; puxa = { id: e.pointerId, x: e.clientX, y: e.clientY, de: deslizada === n.id ? -ABRE : 0, em: 0 }; const p = puxa; p.segura = setTimeout(() => { if (puxa !== p || p.foi || deslizada) return; puxa = null; soltouEm = Infinity; d.setPointerCapture(e.pointerId); tatil(18); menuNota(n, d); }, 480); });
  d.addEventListener('contextmenu', e => { e.preventDefault(); if (!puxa && soltouEm !== Infinity || puxa && e.button === 2) menuNota(n, d); });
  d.addEventListener('pointermove', e => {
    if (puxa?.id !== e.pointerId) return; const x = e.clientX - puxa.x, y = e.clientY - puxa.y;
    if (!puxa.foi) { if (Math.abs(y) > 8 && Math.abs(y) >= Math.abs(x)) { clearTimeout(puxa.segura); puxa = null; return; } if (Math.abs(x) < 8) return; clearTimeout(puxa.segura); puxa.foi = true; d.setPointerCapture(e.pointerId); d.style.transition = 'none'; }
    vai(puxa.em = Math.max(-ABRE * 1.3, Math.min(0, puxa.de + x)));
  });
  const fim = e => { if (soltouEm === Infinity) { soltouEm = e.timeStamp; return; } if (puxa?.id !== e.pointerId) return; const p = puxa; puxa = null; clearTimeout(p.segura); if (p.foi) { soltouEm = e.timeStamp; abre(e.type === 'pointerup' ? p.em < -ABRE / 2 : p.de < 0); if (deslizada === n.id) tatil(10); } };
  d.addEventListener('pointerup', fim); d.addEventListener('pointercancel', fim);
  d.addEventListener('click', e => { if (e.timeStamp - soltouEm < 350 || deslizada) { e.stopPropagation(); e.preventDefault(); if (e.timeStamp - soltouEm >= 350) gaveta.querySelector('.item.puxado')?.fechar(); } }, true);
  item.lastElementChild.addEventListener('focus', e => { if (e.target.matches(':focus-visible')) abre(true); });
}
async function apagarNota(n) {
  if (grav.ativo && grav.nota === n || remoto?.id === n.id) return aviso('Encerre a gravação antes de excluir esta reunião.');
  const ms = n.paginas.flatMap(p => p.midias.map(m => m.arq)), sons = n.audio.filter(s => !s.arquivo).map(s => s.id), arqs = [...ms, ...n.audio.map(s => s.arquivo), ...(n.extras || []).map(x => x.arq)].filter(Boolean);
  if (nota === n) { fecharPalavra(); tocador?.parar(); } n.apagada = true;
  try { await apagarTudo(n.id, arqs, sons); } catch { delete n.apagada; return aviso('Não consegui excluir. Tente de novo.'); }
  if (n.sinc) elo.dizer({ t: 'solta', id: n.id }); tatil(18); notas.delete(n.id); abertos.delete(n.id); deslizada = null; if (nota === n) abrir(nova()); listar();
}
// ---------- grupos, menu da nota e arquivo ----------
const GR = 'scopo.grupos'; let grupos = JSON.parse(localStorage.getItem(GR) || 'null') || [{ id: 'trabalho', nome: 'Trabalho', pai: null }, { id: 'pessoal', nome: 'Pessoal', pai: null }], verArquivadas = false;
const guardarGrupos = () => { try { localStorage.setItem(GR, JSON.stringify(grupos)); } catch { aviso('Sem espaço no aparelho para salvar.'); } listar(); };
const grupoDe = n => grupos.some(g => g.id === n.grupo) ? n.grupo : null, filhos = id => grupos.filter(g => g.pai === id), dentroDe = id => [id, ...filhos(id).flatMap(g => dentroDe(g.id))];
// segurar o dedo (ou o botão direito do mouse) abre as opções
function segurar(el, f) {
  let t, abriu = 0, x, y; const para = () => clearTimeout(t); el.addEventListener('pointerdown', e => { if (e.button > 0) return; x = e.clientX; y = e.clientY; para(); t = setTimeout(() => { abriu = Infinity; tatil(18); f(el); }, 480); });
  el.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 8) para(); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(k, e => { para(); if (abriu === Infinity) abriu = e.timeStamp; });
  el.addEventListener('contextmenu', e => { e.preventDefault(); if (abriu !== Infinity) { para(); f(el); } }); el.addEventListener('click', e => { if (abriu === Infinity || e.timeStamp - abriu < 350) { e.stopPropagation(); e.preventDefault(); } }, true); return el;
}
function menu(botao, titulo, itens) {
  document.querySelector('.menu-n')?.remove(); const fundo = h('div', { class: 'menu-n' }), fechar = () => { fundo.remove(); removeEventListener('keydown', tecla); }, tecla = e => { if (e.key === 'Escape') { fechar(); botao.isConnected && botao.focus(); } };
  const cx = h('div', { role: 'menu', 'aria-label': titulo }, h('p', {}, titulo), itens.map(([nome, f, cls, nivel, ic]) => h('button', { role: 'menuitem', class: cls || false, style: nivel ? `padding-left:${16 + nivel * 16}px` : false, onclick: () => { fechar(); f(); } }, ic ? h('i', { html: ic }) : null, nome)));
  fundo.append(cx); let desceu = false; fundo.onpointerdown = e => { desceu = e.target === fundo; }; fundo.onclick = e => { if (desceu && e.target === fundo) fechar(); }; addEventListener('keydown', tecla); document.body.append(fundo); const r = botao.getBoundingClientRect(), a = cx.offsetHeight, w = cx.offsetWidth;
  cx.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.left)) + 'px'; cx.style.top = Math.max(10, r.bottom + 6 + a > innerHeight - 10 ? Math.min(r.top - 4 - a, innerHeight - a - 10) : r.bottom + 6) + 'px'; cx.querySelector('button').focus({ preventScroll: true });
}
function perguntar(titulo, valor, ok) {
  const c = h('input', { value: valor, 'aria-label': titulo, maxlength: 80, autocomplete: 'off' }), d = h('div', { class: 'menu-n centro', role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo }), fechar = () => d.remove();
  d.append(h('form', { onsubmit: e => { e.preventDefault(); const v = c.value.trim(); if (!v) return c.focus(); fechar(); ok(v); } }, h('b', {}, titulo), c, h('div', {}, h('button', { type: 'button', onclick: fechar }, 'Cancelar'), h('button', { class: 'cheio' }, 'Salvar'))));
  d.onclick = e => { if (e.target === d) fechar(); }; d.onkeydown = e => { if (e.key === 'Escape') fechar(); }; document.body.append(d); c.focus(); c.select();
}
function renomear(n) {
  perguntar('Nome da nota', n.nome || n.titulo || (miniTitulo(n) ? '' : ex.nomeDa(n)), v => { if (n.paginas[0].tracos.some(noTitulo)) n.nome = v; else { n.nome = ''; n.titulo = v; if (nota === n) { const t = els[0]?.el.querySelector('.titulo'); if (t) t.value = v; if (aba !== 'caderno') pintarLeitura(); } } salvar(n, true); listar(); });
}
function moverNota(ns, b) {
  const n = ns.length === 1 ? ns[0] : {}, lista = (pai, k) => filhos(pai).flatMap(g => [[(grupoDe(n) === g.id ? '✓ ' : '') + g.nome, () => por(g.id), '', k], ...lista(g.id, Math.min(3, k + 1))]), por = id => { for (const q of ns) { q.grupo = id; salvar(q, true); } marcadas = null; if (id) for (let g = grupos.find(x => x.id === id); g; g = grupos.find(x => x.id === g.pai)) g.fechado = false; guardarGrupos(); };
  menu(b, 'Mover para', [...(ns.some(q => grupoDe(q)) ? [['Sem grupo', () => por(null)]] : []), ...lista(null, 0), ['Novo grupo', () => perguntar('Nome do grupo', '', v => { const g = { id: crypto.randomUUID(), nome: v, pai: null }; grupos.push(g); por(g.id); })]]);
}
const menuNota = (n, b) => menu(b, ex.nomeDa(n), [[n.fixada ? 'Desafixar' : 'Fixar', () => { n.fixada = !n.fixada; salvar(n, true); listar(); }, '', 0, IC.fixar], ['Renomear', () => renomear(n), '', 0, IC.lapis], ['Selecionar', () => { marcadas = new Set([n.id]); listar(); }, '', 0, IC.certo], ['Excluir', () => confirmarApagar([n], b), 'perigo', 0, IC.lixo]]);
const confirmarApagar = (ns, b) => menu(b, 'Excluir de vez? Não dá para desfazer.', [['Cancelar', () => { }], [ns.length > 1 ? `Excluir ${ns.length} notas e os arquivos` : 'Excluir a nota e os arquivos', async () => { for (const n of ns) await apagarNota(n); marcadas = null; listar(); }, 'perigo', 0, IC.lixo]]);
// escolher várias notas de uma vez
let marcadas = null;
function barraMarcadas() {
  const ns = [...marcadas].map(id => notas.get(id)).filter(Boolean), b = (ic, nome, f) => h('button', { 'aria-label': nome, disabled: !ns.length, onclick: e => f(e.currentTarget) }, h('i', { html: ic }), nome);
  return h('div', { class: 'g-marca' }, b(IC.pasta, 'Mover', x => moverNota(ns, x)), ns.length && ns.every(n => n.arquivada) ? b(IC.caixa, 'Desarquivar', () => { for (const n of ns) { n.arquivada = false; salvar(n, true); } marcadas = null; listar(); }) : b(IC.caixa, 'Arquivar', () => { for (const n of ns) { n.arquivada = true; salvar(n, true); } marcadas = null; listar(); }), b(IC.lixo, 'Excluir', x => confirmarApagar(ns, x)));
}
const menuGrupo = (g, b) => menu(b, g.nome, [['Renomear', () => perguntar('Nome do grupo', g.nome, v => { g.nome = v; guardarGrupos(); })], ['Criar subgrupo', () => perguntar(`Novo grupo em ${g.nome}`, '', v => { g.fechado = false; grupos.push({ id: crypto.randomUUID(), nome: v, pai: g.id }); guardarGrupos(); })],
  ['Excluir o grupo', () => { for (const n of notas.values()) if (n.grupo === g.id) { n.grupo = g.pai; salvar(n, true); } for (const f of filhos(g.id)) f.pai = g.pai; grupos = grupos.filter(x => x !== g); guardarGrupos(); aviso('Grupo excluído. As notas dele continuam na lista.'); }, 'perigo']]);
// a linha de anexos do cartão: o que a nota guarda e quanto pesa
const pesos = new Map();
function anexosDe(n) {
  const ms = n.paginas.flatMap(p => p.midias), fotos = ms.filter(m => m.foto).length, docs = ms.length - fotos, k = [n.id, ms.length, n.audio.length, Math.round(n.dur)].join(), tam = h('span', {}, pesos.has(k) ? peso(pesos.get(k)) : '');
  if (!pesos.has(k)) arquivosDe(n).then(g => { const T = Object.values(g).flat().reduce((s, a) => s + a.b.size, 0); pesos.set(k, T); tam.textContent = peso(T); }).catch(() => { });
  const on = abertos.has(n.id); return h('button', { class: 'anexos', 'aria-label': 'Ver os arquivos da nota', 'aria-expanded': String(on), onclick: () => { abertos[on ? 'delete' : 'add'](n.id); corpoLista(); } }, fotos ? h('span', { html: IC.foto }, `${fotos} ${fotos > 1 ? 'fotos' : 'foto'}`) : null, n.dur ? h('span', { html: IC.onda }, ex.tempo(n.dur / 1000)) : null, docs ? h('span', { html: IC.doc }, `${docs} ${docs > 1 ? 'arquivos' : 'arquivo'}`) : null, tam);
}
function itemDe(n, nivel = 0) {
  const s = situacao(n), on = abertos.has(n.id) && !marcadas, cx = h('div', { class: 'arqs', hidden: !on }); if (on) desdobrar(n, cx);
  const sel = marcadas?.has(n.id), fala = marcadas ? h('i', { class: 'marca' + (sel ? ' sim' : ''), html: sel ? IC.certo : IC.vazio }) : null, abre = () => { if (marcadas) { sel ? marcadas.delete(n.id) : marcadas.add(n.id); tatil(8); return listar(); } if (grav.ativo && n.id !== nota.id) return aviso('Encerre a gravação antes de abrir outra nota.'); if (n.estado === 'erro' && !anda[n.id]) { n.estado = 'fila'; processar(n); } abrir(n, n.estado === 'aberta' ? 'caderno' : 'resumo'); abrirGaveta(false); };
  const it = h('div', { class: 'item' + (n.id === nota.id ? ' aqui' : '') + (marcadas ? ' marcando' : '') + (n.fixada ? ' fixa' : ''), style: `--n:${nivel}` }, h('div', { class: 'desliza' }, n.fixada ? h('i', { class: 'alfinete', role: 'img', 'aria-label': 'Fixada', html: IC.fixar }) : null,
    h('div', { class: 'miolo' }, h('button', { class: 'nome', 'aria-pressed': marcadas ? String(sel) : null, 'aria-haspopup': marcadas ? null : 'menu', onclick: abre }, miniTitulo(n) || h('b', {}, ex.nomeDa(n)), h('small', {}, [ex.dia(n.criada), ex.hora(n.criada), s].filter(Boolean).join(' · '), n.validada ? h('i', { class: 'ok', html: IC.certo }) : null)), temArquivos(n) ? anexosDe(n) : null), fala, cx),
    h('button', { class: 'apaga', 'aria-label': `Excluir ${ex.nomeDa(n)}`, onclick: () => apagarNota(n) }, h('i', { html: IC.lixo }), 'Excluir')); if (!marcadas) deslizar(it, n); return it;
}
const cabecaRamo = (nome, q, aberto, nivel, abre, opcoes) => { const b = h('button', { class: 'abre', 'aria-expanded': String(aberto), 'aria-haspopup': opcoes ? 'menu' : null, onclick: abre }, h('i', { html: IC.seta }), h('i', { html: IC.pasta }), h('span', {}, nome), h('small', {}, q)); if (opcoes) segurar(b, opcoes); return h('div', { class: 'ramo', style: `--n:${nivel}` }, b); };
const gLista = h('div', { class: 'g-lista' });
function corpoLista() {
  const ns = [...notas.values()].filter(temAlgo).sort((a, b) => b.criada - a.criada), vivas = ns.filter(n => !n.arquivada), arq = ns.filter(n => n.arquivada), q = simples(cBusca.value.trim()), sy = gLista.scrollTop, rotulo = (t, ic) => h('h2', {}, ic ? h('i', { html: ic }) : null, t);
  const ramo = (g, k) => { const d = dentroDe(g.id), t = vivas.filter(n => d.includes(grupoDe(n))).length; return [cabecaRamo(g.nome, t, !g.fechado, k, () => { g.fechado = !g.fechado; guardarGrupos(); }, b => menuGrupo(g, b)), ...(g.fechado ? [] : [...vivas.filter(n => grupoDe(n) === g.id && !n.fixada).map(n => itemDe(n, k + 1)), ...filhos(g.id).flatMap(f => ramo(f, Math.min(3, k + 1)))])]; };
  if (q) { const a = ns.filter(n => achou(n, q)); gLista.replaceChildren(...(a.length ? a.map(n => itemDe(n)) : [h('p', {}, 'Nenhuma nota com essas palavras.')])); return; }
  const fixas = vivas.filter(n => n.fixada), soltas = vivas.filter(n => !n.fixada && !grupoDe(n));
  gLista.replaceChildren(...[ns.length ? null : h('p', {}, 'Suas notas e reuniões ficam guardadas aqui, com ou sem áudio.'), fixas.length ? rotulo('Fixadas', IC.fixar) : null, ...fixas.map(n => itemDe(n)), fixas.length && soltas.length ? rotulo('Notas') : null, ...soltas.map(n => itemDe(n)), rotulo('Grupos'), ...filhos(null).flatMap(g => ramo(g, 0)),
    cabecaRamo('Arquivadas', arq.length, verArquivadas, 0, () => { verArquivadas = !verArquivadas; corpoLista(); }), ...(verArquivadas ? arq.map(n => itemDe(n, 1)) : []),
    h('button', { class: 'mais-grupo', onclick: () => perguntar('Nome do grupo', '', v => { grupos.push({ id: crypto.randomUUID(), nome: v, pai: null }); guardarGrupos(); }) }, h('i', { html: IC.mais }), 'Novo grupo')].filter(Boolean)); gLista.scrollTop = sy;
}
function listar() {
  corpoLista(); if (document.activeElement === cBusca && !marcadas) return progressoTexto();
  gaveta.replaceChildren(...[marcadas ? h('div', { class: 'g-topo' }, h('strong', { class: 'quantas', role: 'status' }, marcadas.size === 1 ? '1 nota' : `${marcadas.size} notas`), h('button', { class: 'pronto', onclick: () => { marcadas = null; listar(); } }, 'Cancelar')) : h('div', { class: 'g-topo' }, h('button', { class: 'indice', 'aria-label': 'Fechar o índice de notas', html: IC.lista, onclick: () => abrirGaveta(false) }), h('img', { src: 'icone.png', alt: '' }), h('strong', {}, 'Scopo'), h('button', { class: 'nova', onclick: () => { if (grav.ativo) return aviso('Encerre a gravação antes de abrir outra nota.'); abrir(nova()); abrirGaveta(false); } }, h('i', { html: IC.mais }), 'Nova nota')),
    marcadas ? null : h('label', { class: 'busca' }, h('i', { html: IC.lupa }), cBusca), gLista,
    marcadas ? barraMarcadas() : h('div', { class: 'g-pe' }, h('small', { class: 'baixa' }), LOGIN && localStorage.getItem('scopo.conta') ? h('button', { onclick: () => { abrirGaveta(false); conta(); } }, h('i', { html: IC.pessoa }), 'Minha conta') : null, h('button', { onclick: () => { abrirGaveta(false); if (grav.ativo) return aviso('Encerre a gravação para ver as dicas.'); if (nota.estado !== 'aberta') abrir(nova()); dicas(); } }, h('i', { html: IC.lampada }), 'Ver dicas'))].filter(Boolean)); progressoTexto();
}
function progressoTexto() { const b = $('.baixa'); if (b) { b.textContent = baixou ? 'IA no aparelho · Offline' : baixa ? `Baixando a IA, ${Math.round(baixa * 100)}%` : 'IA ainda não baixada'; b.classList.toggle('sim', baixou); } }
function abrir(n, ab = 'caderno') { fecharPalavra(); if (nota && nota !== n && !grav.ativo) grav.largarReuniao(); tocador?.parar(); if (nota?.id !== n.id) { vista = 0; tocador = null; passos = []; voltas = []; linhasLidas.clear(); frase = null; } nota = n; porLetra(); setas(); lembrar(); aba = n.estado === 'aberta' ? 'caderno' : ab; els = []; pintarAbas(); if (aba === 'caderno') { montar(); mesa.scrollTop = 0; } else pintarLeitura(); cabeca(); }
const ABAS = { caderno: 'Caderno', resumo: 'Resumo', transcricao: 'Transcrição', relatorio: 'Relatório' };
function pintarAbas() {
  const tem = nota.estado !== 'aberta'; abas.hidden = !tem; document.body.classList.toggle('com-abas', tem); const cad = aba === 'caderno'; mesa.hidden = !cad; pe.hidden = !cad; if (!cad) estojo.abrir(false); tela.hidden = cad; dica.hidden = !(cad && nota.estado === 'pronta' && anotacoes(nota).length);
  if (tem) abas.replaceChildren(...Object.entries(ABAS).map(([k, t]) => h('button', { 'aria-current': k === aba ? 'page' : false, onclick: () => { aba = k; pintarAbas(); if (k === 'caderno') montar(); else { pintarLeitura(); tela.scrollTop = 0; } } }, t)));
}

// ---------- o momento: do rabisco para a conversa ----------
const ANTES = 60, DEPOIS = 15;
function anotacaoEm(i, x, y) {
  const p = nota.paginas[i]; let m = 13, a = null;
  for (const t of p.tracos) { if (t.rt == null) continue; if (t.txt != null) { if (x > t.p[0] - 6 && x < t.p[3] + 6 && y > t.p[1] - 4 && y < t.p[4] + 4) { m = 0; a = t; } continue; } for (let k = 0; k < t.p.length; k += 3) { const d = Math.hypot(t.p[k] - x, t.p[k + 1] - y); if (d < m) { m = d; a = t; } } }
  if (a) { const c = q => { const b = limites(q.p); return (b.y + b.Y) / 2; }, y0 = c(a), mesma = p.tracos.filter(t => t.rt != null && Math.abs(c(t) - y0) < L * .8 && Math.abs(t.rt - a.rt) < 20000).sort((u, v) => u.rt - v.rt); return { rt: mesma[0].rt, tracos: mesma, texto: mesma.every(t => t.txt != null) ? ex.escrito({ tracos: mesma }).replace(/\n/g, ' ') : '' }; }
  const f = p.midias.find(q => q.rt != null && x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h); if (f) return { rt: f.rt, midia: f };
  const l = Math.floor((y - iniTexto(i)) / PAUTA), tx = p.texto.split('\n')[l]; return tx?.trim() && p.tl[l] != null && x > colE(i) ? { rt: p.tl[l], texto: tx } : null;
}
function abrirMomento(a) {
  document.querySelector('.momento')?.remove(); const n = nota, t = a.rt / 1000, de = Math.max(0, t - ANTES), ate = Math.min(n.dur / 1000, t + DEPOIS), fs = n.falas.filter(f => f.e > de && f.s < ate);
  const hora = fs.filter(f => f.s <= t + 1).pop(), temas = analisar({ falas: fs, vozes: n.vozes }).temas.slice(0, 4), nm = f => n.vozes[f.v]?.nome || f.v; tatil(8); tocador ||= new Tocador(n);
  let anda; const fechar = () => { clearInterval(anda); if (tocador) tocador.aoParar = null; tocador?.parar(); veuM.remove(); };
  const fio = h('input', { type: 'range', min: de, max: ate, step: .1, value: de, 'aria-label': 'Linha do tempo da anotação', oninput: () => { ligado = null; ir(+fio.value); } }), pc = s => (s - de) / Math.max(1, ate - de) * 100; let ligado = null;
  const marca = () => { const toca = !tocador.a.paused; bPlay.innerHTML = toca ? IC.pausa : IC.play; bPlay.setAttribute('aria-label', toca ? 'Pausar' : 'Tocar'); bPlay.classList.toggle('tocando', toca); bs.forEach(b => b.classList.toggle('tocando', b === ligado)); const p = +fio.value; veuM.querySelectorAll('.fala-lista .fala').forEach((e, i) => e.classList.toggle('agora', !tocador.a.paused ? p >= fs[i].s && p < fs[i].e : fs[i] === hora)); };
  const ir = s => { tocador.aoParar = () => { clearInterval(anda); ligado = null; marca(); }; clearInterval(anda); tocador.tocar(s, ate).then(() => { clearInterval(anda); anda = setInterval(() => { fio.value = tocador.pos(); marca(); }, 200); marca(); }); };
  const salto = (q, tx) => { const b = h('button', { 'aria-label': tx[1], onclick: () => { if (ligado === b) return tocador.parar(); if (!tocador.a.paused) tocador.parar(); ligado = b; fio.value = Math.max(0, t - q); ir(Math.max(0, t - q)); } }, tx[0]); return b; };
  const bs = [salto(Math.min(60, t), t >= 60 ? ['−1 min', '1 minuto antes'] : ['Do começo', 'Ouvir desde o começo']), ...(t > 30 ? [salto(30, ['−30 s', '30 segundos antes'])] : [])];
  const bPlay = h('button', { class: 'tocar', 'aria-label': 'Tocar', html: IC.play, onclick: () => { if (!tocador.a.paused) return tocador.parar(); ligado = null; ir(+fio.value >= ate - .3 ? de : +fio.value); } });
  const veuM = h('div', { class: 'momento', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'O momento da anotação', onclick: e => { if (e.target === veuM) fechar(); } }, h('div', {},
    h('header', {}, h('strong', {}, `Você anotou aos ${ex.tempo(t)}`), h('button', { onclick: fechar }, 'Fechar')), a.texto ? h('p', { class: 'mao' }, a.texto) : a.midia ? h('p', {}, a.midia.nome) : recorte(a.tracos),
    hora ? h('p', { class: 'contexto' }, t - hora.e > 4 ? `Pouco antes, ${nm(hora)} disse: ` : `Nessa hora, ${nm(hora)} dizia: `, h('q', {}, hora.texto)) : h('p', { class: 'nada' }, 'Ninguém falou no minuto anterior.'), temas.length ? h('p', { class: 'nada' }, 'Assunto: ' + temas.join(', ')) : null, h('div', { class: 'volta' }, bPlay, bs), h('div', { class: 'fio' }, fio, h('i', { style: `left:${pc(t)}%` }), h('small', {}, t > de + 8 ? ex.tempo(de) : ''), h('small', { class: 'aqui', style: `left:${Math.max(12, Math.min(88, pc(t)))}%` }, 'você anotou')),
    h('div', { class: 'fala-lista' }, fs.map(f => h('div', { class: 'fala' + (f === hora ? ' agora' : '') }, h('button', { class: 'ouvir', onclick: () => { ligado = null; ir(f.s); } }, ex.tempo(f.s)), h('div', {}, h('b', {}, nm(f)), h('p', {}, f.texto)))))));
  document.body.append(veuM); bPlay.focus();
}

// ---------- leitura da reunião ----------
const sec = (t, ...f) => h('section', {}, h('h2', {}, t), ...f);
const ouvir = (s, ate, rot) => h('button', { class: 'ouvir', 'aria-label': `Ouvir a partir de ${ex.tempo(s)}`, onclick: () => { tocador ||= new Tocador(nota); tocador.tocar(s, ate); } }, rot || ex.tempo(s));
const quandoTx = q => Array.isArray(q) ? q.join(', ') : q || '';
const linhas = (xs, vazio) => xs?.length ? h('ul', { class: 'itens' }, xs.map(x => typeof x === 'string' ? h('li', {}, x) : h('li', {}, x.quem ? h('b', {}, x.quem + ' ') : null, x.texto, quandoTx(x.quando) ? h('em', {}, quandoTx(x.quando)) : null, x.s != null ? ouvir(Math.max(0, x.s - 1)) : null))) : h('p', { class: 'nada' }, vazio);
async function pintarLeitura() {
  if (aba === 'caderno') return; const n = nota;
  if (n.estado !== 'pronta') { tela.replaceChildren(h('div', { class: 'aguarde' }, h('p', {}, situacao(n)), n.estado === 'erro' && !anda[n.id] ? h('div', {}, h('button', { class: 'cheio', onclick: () => { n.estado = 'fila'; processar(n); } }, 'Tentar de novo'), h('small', {}, `O áudio está guardado. Motivo: ${n.erro}`)) : doOutro(n) ? h('small', {}, 'O resultado aparece aqui assim que ficar pronto. ', h('button', { class: 'link', onclick: async () => { if (await incompleta(n)) return aviso('O áudio ainda não chegou inteiro neste aparelho.'); n.faz = elo.eu; salvar(n, true); processar(n); } }, 'Transcrever neste aparelho')) : h('small', {}, 'O áudio já está guardado. Deixe o aplicativo aberto até terminar.'))); return; }
  const r = relatorio(n), d = n.fundo || {}, pessoas = Object.fromEntries((await todos('pessoas')).map(p => [p.nome, p])); if (nota !== n || aba === 'caderno') return;
  const refazer = () => { const novo = relatorio(n); if (!n.fundo && !n.validada && !n.resumoEditado) n.resumo = textoResumo(n, novo); salvar(n, true); pintarLeitura(); };
  const partes = h('div', { class: 'vozes' }, r.participantes.map(p => { const f = [...n.falas].filter(x => x.v === p.v).sort((a, b) => b.texto.length - a.texto.length)[0]; return h('div', { class: p.eu ? 'eu' : '' }, h('input', { 'aria-label': 'Nome do participante', value: p.nome, onchange: e => { const nm = e.target.value.trim(); if (!nm) return; const velho = n.vozes[p.v].nome; n.vozes[p.v].nome = nm; if (n.resumo) n.resumo = n.resumo.split('\n').map(l => l.startsWith(velho + ':') ? nm + l.slice(velho.length) : l).join('\n'); refazer(); } }), h('button', { class: 'sou', 'aria-pressed': String(p.eu), onclick: () => { for (const v in n.vozes) n.vozes[v].eu = v === p.v && !p.eu; refazer(); } }, p.eu ? 'Sou eu' : 'Esta voz é a minha'), h('p', {}, `“${f.texto}”`, ouvir(f.s, f.e + .4))); }));
  // qual voz é a sua: uma linha só; some depois da escolha
  const pergunta = !r.temEu && r.participantes.length ? h('details', { class: 'voz' }, h('summary', {}, h('b', {}, 'Qual voz é a sua?'), h('span', {}, r.participantes.map(p => h('button', { class: 'ficha', onclick: e => { e.preventDefault(); for (const v in n.vozes) n.vozes[v].eu = v === p.v; tatil(8); refazer(); } }, p.nome))), h('i', { html: IC.seta })), partes) : null;
  const hora = s => s == null ? null : h('button', { class: 'hora-n', 'aria-label': `Ouvir a partir de ${ex.tempo(s)}`, onclick: () => { tocador ||= new Tocador(n); tocador.tocar(Math.max(0, s - 1)); } }, ex.tempo(s));
  const cartao = (ic, t, xs, vazio) => h('section', { class: 'cartao' }, h('h2', {}, h('i', { html: ic }), t), xs?.length ? h('ul', {}, xs.map(x => typeof x === 'string' ? h('li', {}, h('span', {}, x)) : h('li', {}, h('span', {}, x.quem ? h('b', {}, x.quem + ': ') : null, x.texto, quandoTx(x.quando) ? h('em', {}, quandoTx(x.quando)) : null), hora(x.s)))) : h('p', { class: 'nada' }, vazio));
  const E = d.entendi && Object.values(d.entendi).some(x => x.length) ? d.entendi : r.entendi, meus = d.devo?.length ? d.devo : r.devo, ms = n.paginas.flatMap(p => p.midias);
  let c;
  if (aba === 'transcricao') {
    const an = anotacoes(n), it = [...n.falas.map(f => ({ s: f.s, f })), ...an.map(a => ({ s: a.rt / 1000, a }))].sort((a, b) => a.s - b.s);
    c = [h('div', { class: 'fala-lista' }, it.map(({ f, a }) => f ? h('div', { class: 'fala' + (n.vozes[f.v]?.eu ? ' eu' : '') }, ouvir(f.s), h('div', {}, h('b', {}, n.vozes[f.v]?.nome || f.v), h('p', {}, f.texto))) : h('div', { class: 'fala anotou' }, ouvir(a.rt / 1000), h('div', {}, h('button', { class: 'ouvir ver', onclick: () => abrirMomento(a) }, 'Ver o momento'), h('b', {}, 'No caderno'), a.texto ? h('p', { class: 'mao' }, a.texto) : a.midia ? h('p', {}, a.midia.nome) : recorte(a.tracos))))), n.falas.length ? null : h('p', { class: 'nada' }, 'Nenhuma fala foi reconhecida nesta gravação.')];
  } else if (aba === 'resumo') {
    const tx = h('textarea', { class: 'resumo', 'aria-label': 'Resumo da reunião', oninput: e => { n.resumo = e.target.value; n.resumoEditado = true; n.validada = false; alt(tx); salvar(n); } }); tx.value = n.resumo;
    c = [pergunta, cartao(IC.martelo, 'Decisões', E.decisoes, 'Nenhuma decisão nesta conversa.'), cartao(IC.agenda, 'Seus compromissos', meus, r.temEu ? 'Você não prometeu nada.' : 'Marque a sua voz para ver.'), cartao(IC.atencao, 'Pontos de atenção', [...(E.valores || []), ...(E.duvidas || [])], 'Nada em aberto.'),
      ms.length ? h('section', { class: 'cartao' }, h('h2', {}, h('i', { html: IC.clipe }), 'Anexos vinculados'), h('div', { class: 'fichas' }, ms.map(m => h('button', { class: 'ficha', html: m.foto ? IC.foto : IC.doc, onclick: async () => { const b = await ler('arquivos', m.arq); if (b) verArquivo(n, m.foto ? 'foto' : /^video/.test(b.type) ? 'video' : /^audio/.test(b.type) ? 'fita' : 'doc', { nome: m.nome, b }); } }, m.nome)))) : null, sec('Resumo', tx, n.validada ? null : h('button', { class: 'cheio', onclick: () => { n.validada = true; n.resumoValidado = n.resumo; n.obs = false; tatil(); salvar(n, true); pintarLeitura(); } }, 'Validar resumo')),
      n.validada && !n.obs ? h('div', { class: 'pergunta' }, h('h2', {}, 'Jogar esta nota no Obsidian?'), h('div', {}, h('button', { class: 'cheio', onclick: () => paraObsidian(n, r) }, 'Jogar no Obsidian'), h('button', { onclick: () => baixar(new Blob([''], {}), n, r) }, 'Baixar o arquivo'), h('button', { onclick: () => { n.obs = 'nao'; salvar(n, true); pintarLeitura(); } }, 'Agora não'))) : n.validada ? h('button', { onclick: () => { n.obs = false; pintarLeitura(); } }, 'Mandar para o Obsidian') : null,
      fundo(n, r)];
    requestAnimationFrame(() => alt(tx));
  } else {
    const nm = { decisoes: 'Decidido', necessidades: 'O que precisam', valores: 'Valores e medidas', duvidas: 'Em aberto' };
    c = [pergunta, pergunta ? null : sec('Participantes', partes), sec('O que eu entendi', ...Object.entries(nm).filter(([k]) => E[k]?.length).map(([k, t]) => [h('h3', {}, t), linhas(E[k], '')]).flat(), Object.values(E).some(x => x.length) ? null : h('p', { class: 'nada' }, 'Não encontrei decisão, pedido nem valor nesta conversa.')),
      sec('Agendado', linhas(d.agendado?.length ? d.agendado : r.agendado, 'Nenhuma data foi combinada.')), sec('Você ficou de retornar', linhas(d.devo?.length ? d.devo : r.devo, r.temEu ? 'Você não prometeu nada.' : 'Marque a sua voz para ver.')), sec('Ficaram de retornar a você', linhas(d.devem?.length ? d.devem : r.devem, 'Ninguém prometeu retorno.')),
      sec('Perfil psicológico', h('p', { class: 'nada' }, d.participantes ? 'Leitura feita pela sua IA, a partir do que foi dito.' : 'Primeira leitura, só pelo que foi dito. Não é diagnóstico.'), r.perfis.map(p => perfil(p, d.participantes?.find(x => x.nome.toLowerCase() === p.nome.toLowerCase()), pessoas[p.nome])), r.perfis.length ? null : h('p', { class: 'nada' }, 'Não há outro participante nesta gravação.')), fundo(n, r)];
  }
  tela.replaceChildren(h('article', {}, h('header', {}, miniTitulo(n), miniTitulo(n) ? null : h('input', { class: 't-titulo', 'aria-label': 'Título da nota', placeholder: 'Dê um nome à nota', value: n.nome || n.titulo, onchange: e => { if (n.nome) n.nome = e.target.value; else n.titulo = e.target.value; salvar(n, true); } }), h('p', {}, [ex.dia(n.criada), ex.hora(n.criada), n.local, n.dur ? ex.tempo(n.dur / 1000) : ''].filter(Boolean).join(' · '))), ...c.filter(Boolean)));
}
const alt = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 4 + 'px'; };
function perfil(p, f, ant) { return h('div', { class: 'perfil' }, h('h3', {}, p.nome, f?.papel ? h('small', {}, f.papel) : null), f ? [f.perfil && h('p', {}, f.perfil), f.comunicacao && h('p', {}, h('b', {}, 'Como conversar: '), f.comunicacao), f.decide_por && h('p', {}, h('b', {}, 'Decide por: '), f.decide_por), f.cuidados && h('p', {}, h('b', {}, 'Cuidados: '), f.cuidados), f.provas.length ? h('ul', { class: 'itens' }, f.provas.map(x => h('li', {}, `“${x.frase}”`, x.minuto ? h('em', {}, x.minuto) : null))) : null] : [h('p', {}, p.ritmo), p.tracos.length ? h('ul', { class: 'itens' }, p.tracos.map(t => h('li', {}, t.t + '. ', h('q', {}, t.prova.texto), ouvir(Math.max(0, t.prova.s - 1))))) : h('p', { class: 'nada' }, 'Não apareceu traço forte nas falas.'), p.amostra === 'pequena' ? h('p', { class: 'nada' }, 'Falou pouco nesta gravação, então a base é fraca.') : null], ant?.padroes?.length ? [h('h4', {}, 'Padrões guardados'), h('ul', { class: 'itens' }, ant.padroes.map(x => h('li', {}, x)))] : null); }
function recorte(ts) { const b = ts.map(t => limites(t.p)), x = Math.min(...b.map(q => q.x)) - 4, y = Math.min(...b.map(q => q.y)) - 4, w = Math.max(...b.map(q => q.X)) - x + 4, a = Math.max(...b.map(q => q.Y)) - y + 4, k = Math.min(2, 640 / w), c = h('canvas', { class: 'recorte', width: w * k, height: a * k, style: `width:${w * k / 2 * 1.4}px` }), g = c.getContext('2d'); g.translate(-x * k, -y * k); ts.forEach(t => desenhar(g, t, corTinta(), k, letraDa(nota))); return c; }

// ---------- saída: Obsidian e IA avançada ----------
const b64 = s => btoa(unescape(encodeURIComponent(s)));
async function desenhos(n) {
  let o = ''; for (const [i, p] of n.paginas.entries()) {
    if (p.tracos.length) { const xml = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`), d = [...p.tracos].sort((a, b) => (b.k === 'marca') - (a.k === 'marca')).map(t => { const cor = t.c || '#8a8f94', op = (t.o ?? 1) * (t.k === 'marca' ? .42 : 1); if (t.txt != null) return `<text x="${t.x}" y="${t.y}" font-size="${t.tam}" font-family="${xml(letraDa(n))}" fill="${cor}" fill-opacity="${op}">${xml(t.txt)}</text>`; let s = `M${t.p[0]} ${t.p[1]}`; for (let k = 3; k < t.p.length; k += 3) s += `L${t.p[k]} ${t.p[k + 1]}`; return `<path d="${s + (t.p.length === 3 ? 'h.1' : '')}" stroke="${cor}" stroke-width="${t.l || 2}" stroke-opacity="${op}"/>`; }).join(''); const { X, Y } = medida({ paginas: [p] }), W = Math.ceil(X + 20), A = Math.ceil(Y + 20); o += `\n![Página ${i + 1}](data:image/svg+xml;base64,${b64(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${A}" width="${W}"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`)})\n`; }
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
const FALHA = { codigo: 'O código não confere. Digite os 6 dígitos do último e-mail.', vencido: 'Esse código venceu ou já foi usado. Mande outro e-mail para receber um novo.', senha: 'E-mail ou senha não conferem.', espere: 'Muitas tentativas. Espere uma hora.', email: 'Confira o e-mail digitado.', calma: 'Acabei de mandar um código. Confira o seu e-mail ou espere alguns segundos.' };
// a senha é embaralhada aqui, no aparelho; o servidor nunca a recebe
async function embaralhar(email, senha) { const t = new TextEncoder(), k = await crypto.subtle.importKey('raw', t.encode(senha), 'PBKDF2', false, ['deriveBits']); return [...new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: t.encode('scopo|' + email.trim().toLowerCase()), iterations: 600000 }, k, 256))].map(x => x.toString(16).padStart(2, '0')).join(''); }
// a mesma conta em dois aparelhos gera a mesma chave, que nunca sai deles: é com ela que se acham no modo remoto
async function guardarChave(email, senha) { localStorage.removeItem('scopo.par'); elo.par = null; try { const t = new TextEncoder(), k = await crypto.subtle.importKey('raw', t.encode(senha), 'PBKDF2', false, ['deriveBits']); localStorage.setItem('scopo.chave', [...new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: t.encode('scopo-par|' + email.trim().toLowerCase()), iterations: 600000 }, k, 256))].map(x => x.toString(16).padStart(2, '0')).join('')); } catch { } }
// apagar o login (a Apple exige que dê para fazer aqui dentro); as notas do aparelho ficam
function conta() {
  const email = localStorage.getItem('scopo.conta'), erro = h('p', { class: 'erro', role: 'alert' }), b = h('button', { class: 'borda', type: 'submit' }, 'Apagar o meu login'), sai = () => d.remove();
  const d = h('div', { class: 'consente login', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Minha conta' }, h('div', {}, h('h1', {}, 'Minha conta'), h('p', {}, h('b', {}, email)), h('p', {}, 'Suas notas, fotos e gravações ficam só neste aparelho. Apagar o login não mexe nelas.'),
    h('form', { onsubmit: async e => { e.preventDefault(); erro.textContent = ''; b.disabled = true; try { await pedirLogin('/apagar', { email, senha: new FormData(e.target).get('senha') }); for (const k of ['scopo.conta', 'scopo.chave', 'scopo.par']) localStorage.removeItem(k); elo.descansar?.(); elo.par = null; sai(); await login(); } catch (x) { erro.textContent = x.message; } b.disabled = false; } },
      h('label', {}, 'Para apagar, digite a sua senha', h('input', { name: 'senha', type: 'password', autocomplete: 'current-password', required: true })), erro, b), h('button', { class: 'cheio', onclick: sai }, 'Voltar ao caderno')));
  document.body.append(d);
}
async function pedirLogin(rota, { email, senha, codigo }) { let r; const chave = senha ? await embaralhar(email, senha) : undefined; try { r = await fetch(LOGIN + rota, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, chave, codigo }) }); } catch { throw new Error('Sem internet. O login precisa dela só desta vez.'); } const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(FALHA[j.erro] || 'Não deu certo. Tente de novo.'), { cod: j.erro }); }
function login() {
  return new Promise(ok => {
    let email = '', nova = false; const cx = h('div'), selo = h('div', { class: 'selo' }, h('img', { src: 'icone.png', alt: '' }), h('strong', {}, 'Scopo')), d = h('div', { class: 'consente login', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Entrar no Scopo' }, h('div', {}, selo, cx)), erro = h('p', { class: 'erro', role: 'alert' });
    const campo = (a, t) => h('label', {}, t, h('input', { required: true, ...a })), link = (t, f) => h('button', { class: 'link', onclick: f }, t);
    const entra = () => { localStorage.setItem('scopo.conta', email); d.remove(); ok(); };
    const form = (tit, intro, campos, botao, envia, ...pe) => { erro.textContent = ''; const b = h('button', { class: 'cheio', type: 'submit' }, botao); cx.replaceChildren(h('h1', {}, tit), ...(intro ? [h('p', {}, intro)] : []), h('form', { onsubmit: async e => { e.preventDefault(); b.disabled = true; b.textContent = 'Um instante'; erro.textContent = ''; try { await envia(Object.fromEntries(new FormData(e.target))); } catch (x) { erro.textContent = x.message; } b.disabled = false; b.textContent = botao; } }, campos, erro, b), ...pe); cx.querySelector('input')?.focus(); };
    const cEmail = () => campo({ name: 'email', type: 'email', autocomplete: 'username', value: email, autocapitalize: 'off', spellcheck: 'false' }, 'Seu e-mail');
    const pedir = () => form(nova ? 'Crie outra senha' : 'Crie o seu acesso', 'Você recebe por e-mail um código de 6 dígitos para confirmar que ele é seu.', [cEmail()], 'Confirmar meu e-mail', async v => { email = v.email.trim(); try { await pedirLogin('/codigo', { email }); } catch (x) { if (x.cod === 'envio') return pelaCaixa(); if (x.cod !== 'calma') throw x; } codigo(); }, link(nova ? 'Lembrei a senha' : 'Já tenho conta', entrar));
    const codigo = () => { form('Digite o código', ['Mandei para ', h('b', {}, email), '. Se não chegar em um minuto, olhe no spam.'], [campo({ name: 'codigo', inputmode: 'numeric', autocomplete: 'one-time-code', pattern: '[0-9]{6}', maxlength: 6, class: 'seis' }, 'Código de 6 dígitos')], 'Validar', async v => { await pedirLogin('/conferir', { email, codigo: v.codigo }); senha(v.codigo); }, link('Mandar outro código', pedir)); const i = cx.querySelector('.seis'); i.oninput = () => { i.value = i.value.replace(/\D/g, ''); if (i.value.length === 6) i.form.requestSubmit(); }; };
    const senha = cod => form('E-mail confirmado', 'Agora crie a sua senha.', [h('input', { type: 'email', name: 'email', autocomplete: 'username', value: email, readonly: true, 'aria-label': 'E-mail', class: 'fixo' }), campo({ name: 'senha', type: 'password', autocomplete: 'new-password', minlength: 8 }, 'Senha, com 8 caracteres ou mais'), campo({ name: 'outra', type: 'password', autocomplete: 'new-password', minlength: 8 }, 'Repita a senha')], 'Criar senha e abrir', async v => { if (v.senha !== v.outra) throw new Error('As duas senhas estão diferentes.'); await pedirLogin('/criar', { email, senha: v.senha, codigo: cod }); await guardarChave(email, v.senha); entra(); }, link('Começar de novo', pedir));
    const entrar = () => form('Entrar', '', [cEmail(), campo({ name: 'senha', type: 'password', autocomplete: 'current-password' }, 'Senha')], 'Entrar', async v => { email = v.email.trim(); await pedirLogin('/entrar', { email, senha: v.senha }); await guardarChave(email, v.senha); entra(); }, link('Esqueci a senha', () => { nova = true; pedir(); }), link('Criar acesso', () => { nova = false; pedir(); }));
    // o envio automático está fora: a pessoa manda um e-mail e o código volta na resposta
    const pelaCaixa = () => cx.replaceChildren(h('h1', {}, 'Só mais um toque'), h('p', {}, 'Mande este e-mail para ', h('b', {}, CAIXA), ', do endereço ', h('b', {}, email), '. O código volta na resposta.'), h('a', { class: 'cheio', href: `mailto:${CAIXA}?subject=${encodeURIComponent('Quero o meu código do Scopo')}&body=${encodeURIComponent('Quero o meu código.')}` }, 'Mandar o e-mail'), h('button', { class: 'borda', onclick: codigo }, 'Já recebi o código'), link('Trocar o e-mail', pedir));
    document.body.append(d); pedir();
  });
}

// ---------- dois aparelhos na mesma nota ----------
// um grava e o outro escreve: cada rabisco leva o minuto do áudio de quem está gravando
let remoto = null, elo = { ligado: false, dizer() { }, eu: '' }; const bases = new Map(), voo = new Map(), esperando = [];
const doOutro = n => !!n.faz && n.faz !== elo.eu, baseDe = n => { let b = bases.get(n.id); if (!b) bases.set(n.id, b = abrirBase(n.sinc?.base)); return b; };
const incompleta = async n => { for (const k of pecas(n, elo.eu)) if (!await tem('arquivos', k)) return true; return false; };
const guardarBase = n => { clearTimeout(n._t); Object.defineProperty(n, '_t', { value: setTimeout(() => { if (n.sinc && !n.apagada) { n.sinc = { ...n.sinc, base: fecharBase(baseDe(n)) }; gravar('notas', n).catch(() => { }); } }, 1500), writable: true, configurable: true }); };
const mexidas = new Map(); function mexeu(n) { if (!elo.ligado || mexidas.has(n.id)) return; mexidas.set(n.id, setTimeout(() => { mexidas.delete(n.id); enviar(n); }, 60)); }
function enviar(n) {
  if (!elo.ligado || !n.sinc || n.sinc.par !== elo.par.sala || n.apagada || voo.has(n.id)) return; const b = baseDe(n), op = diferenca(n, b, elo.agora()); if (!op) return;
  const v = crypto.randomUUID(); voo.set(n.id, { v, op }); elo.dizer({ t: 'op', id: n.id, v, op: JSON.parse(JSON.stringify(op)), nova: !Object.keys(b.c).length });
}
function contarGravacao() { if (elo.ligado && grav.nota?.sinc) elo.dizer({ t: 'grava', id: grav.nota.id, on: grav.ativo, ms: grav.ms() }); }
setInterval(() => { if (grav.ativo && elo.ligado && nota.sinc) { contarGravacao(); mexeu(nota); } }, 2000);
// leva a nota aberta para o outro aparelho
function levar(n = nota) { if (!elo.ligado) return; if (n.sinc?.par !== elo.par.sala) { n.sinc = { par: elo.par.sala }; bases.set(n.id, novaBase()); voo.delete(n.id); } notas.set(n.id, n); enviar(n); elo.dizer({ t: 'abre', id: n.id }); contarGravacao(); }
const branca = () => !grav.ativo && !temAlgo(nota) && !vivo;
function ligarElo() {
  if (!LOGIN || !window.RTCPeerConnection) return;
  elo = new Elo({ url: LOGIN, aoMudar: () => { if (nota) cabeca(); painelElo.pinta?.(); },
    aoLigar: dono => { voo.clear(); for (const n of notas.values()) if (n.sinc?.par === elo.par.sala) enviar(n); buscar(); tatil(18); aviso(`Ligado ao ${elo.par.nome}.`); elo.dizer({ t: 'aqui', id: nota.id, fresca: dono, forca: forca() }); },
    aoCair: () => { voo.clear(); clearTimeout(tPeca); pedida = null; }, // a gravação do outro segue: o relógio continua contando daqui
    aoOuvir: ouvirElo, aoChegar: chegou });
  if (modoReuniao() === 'remoto') elo.comecar();
}
// de quem é a nota que os dois abrem: a de quem está gravando; depois, a que já tem algo; depois, a do computador
const forca = () => (grav.ativo ? 4 : 0) + (branca() ? 0 : 2) + (noComputador ? 1 : 0);
function ouvirElo(m) {
  if (m.t === 'op') { esperando.push(m); return aplicarFila(); }
  if (m.t === 'ok') { const e = voo.get(m.id), n = notas.get(m.id); if (e?.v !== m.v) return; voo.delete(m.id); if (n) { acertar(baseDe(n), e.op); guardarBase(n); enviar(n); } return; }
  if (m.t === 'abre') return aplicarFila(m);
  if (m.t === 'aqui') { if (nota.estado === 'aberta' && (m.id !== nota.id || !nota.sinc) && (m.fresca || elo.fresca || m.forca < 2) && (forca() > m.forca || forca() === m.forca && elo.oferece())) levar(); return; }
  if (m.t === 'solta') { const n = notas.get(m.id); voo.delete(m.id); if (n) { delete n.sinc; bases.delete(n.id); salvar(n, true); } if (remoto?.id === m.id) remoto = null; return cabeca(); }
  if (m.t === 'grava') { remoto = m.on ? { id: m.id, ms: m.ms + elo.atraso, em: performance.now() } : remoto?.id === m.id ? null : remoto; return cabeca(); }
  if (m.t === 'pausa') { if (grav.ativo && grav.nota.id === m.id) gravarOuParar(); return; }
  if (m.t === 'encerra') { if (nota.id === m.id && nota.estado === 'aberta') encerrar(); else { const n = notas.get(m.id); if (n?.estado === 'aberta' && !grav.ativo) { n.estado = 'fila'; n.faz = elo.eu; salvar(n, true); processar(n); } } return; }
  if (m.t === 'ocupado') return aviso(`O ${elo.par.nome} está gravando outra nota.`);
  if (m.t === 'quero') return ler('arquivos', m.k).then(b => b ? elo.levar({ k: m.k, tipo: b.type }, b) : elo.dizer({ t: 'naotem', k: m.k }));
  if (m.t === 'naotem' && pedida === m.k) { pedida = null; clearTimeout(tPeca); tPeca = setTimeout(buscar, 3000); }
}
// o que chega entra entre um traço e outro, nunca no meio
let tFila; function aplicarFila(abre) {
  if (abre) esperando.push(abre); clearTimeout(tFila); if (vivo || apaga || laco || folha || pan) { tFila = setTimeout(aplicarFila, 60); return; }
  for (const m of esperando.splice(0)) {
    let n = notas.get(m.id);
    if (m.t === 'abre') { if (!n || n === nota) continue; if (grav.ativo) { elo.dizer({ t: 'ocupado' }); continue; } document.querySelectorAll('.menu-n').forEach(e => e.remove()); abrirGaveta(false); abrir(n, n.estado === 'aberta' ? 'caderno' : 'resumo'); continue; }
    if (!n && !m.nova) { elo.dizer({ t: 'solta', id: m.id }); continue; }
    if (!n) { n = { ...nova(), id: m.id }; notas.set(n.id, n); } if (n.sinc?.par !== elo.par?.sala) { n.sinc = { par: elo.par?.sala }; bases.set(n.id, novaBase()); }
    const antes = n.estado, r = aplicar(n, m.op, baseDe(n)); elo.dizer({ t: 'ok', id: n.id, v: m.v }); gravar('notas', n).catch(() => aviso('Sem espaço no aparelho para salvar.')); guardarBase(n); enviar(n); if (n === nota) mostrarMudanca(n, r, antes); buscar();
    if (gaveta.classList.contains('on') && !puxa?.foi && !marcadas && (r.campos.size || r.audio)) listar();
  }
}
function mostrarMudanca(n, r, antes) {
  if (n.estado !== antes) { if (n.estado !== 'aberta') { remoto = remoto?.id === n.id ? null : remoto; estojo.abrir(false); } return abrir(n, n.estado === 'aberta' ? 'caderno' : 'resumo'); }
  for (const [i, m] of r.pags) if (m.antes) { // o desfazer daqui não apaga o que o outro escreveu
    const mapa = new Map([[m.antes, n.paginas[i].tracos]]), troca = l => { if (!mapa.has(l)) mapa.set(l, juntar(l, m.d.mais, m.d.menos, m.sabia)); return mapa.get(l); }; for (const s of [...passos, ...voltas]) if (s.i === i) { s.de = troca(s.de); s.para = troca(s.para); }
    if (preso?.P.i === i && [...preso.ts].some(t => !n.paginas[i].tracos.includes(t))) soltarLaco();
  }
  if (aba !== 'caderno') { if (r.campos.size && !tela.contains(document.activeElement)) pintarLeitura(); return cabeca(); }
  const md = medida(n), cabe = md.X * esc <= LP + 1 && md.Y * esc <= AP + 1; if (!cabe || r.campos.has('papel') || r.campos.has('fonte')) { const q = book ? 0 : folhaAtual(); montar(); if (!book) mesa.scrollTop = q * altF; return cabeca(); }
  if (!book) while (els.length < n.paginas.length) porNaFolha(els.length);
  for (const [i, m] of r.pags) { const P = els[i]; if (!P) continue; if (m.texto) { const [a, b] = [P.ta.selectionStart, P.ta.selectionEnd], foco = document.activeElement === P.ta; P.ta.value = n.paginas[i].texto; if (foco) P.ta.setSelectionRange(a, b); } if (m.midias) midias(P); if (m.antes) { if (P.pint) pintar(P); marcaTitulo(i); } }
  const c = els[0]?.el; for (const [k, q] of [['titulo', '.titulo'], ['local', '.meta input']]) if (r.campos.has(k) && c) { const e = c.querySelector(q); if (e && document.activeElement !== e) e.value = n[k] || ''; } cabeca();
}
// fotos, anexos e áudio vêm um por vez, sem atrapalhar os rabiscos
let pedida = null, tPeca, buscando = false;
async function buscar() {
  if (pedida || buscando || !elo.ligado) return; buscando = true;
  try { for (const n of [nota, ...notas.values()]) if (n.sinc?.par === elo.par?.sala ) for (const k of pecas(n, elo.eu)) if (!await tem('arquivos', k)) { if (!elo.ligado) return; pedida = k; elo.dizer({ t: 'quero', k }); clearTimeout(tPeca); tPeca = setTimeout(() => { pedida = null; buscar(); }, 20000); return; } } finally { buscando = false; }
}
async function chegou({ k, tipo }, u) { try { await gravar('arquivos', new Blob([u], { type: tipo }), k); } catch { return aviso('Sem espaço no aparelho para salvar.'); } pesos.clear(); if (pedida === k) { pedida = null; clearTimeout(tPeca); } if (aba === 'caderno') els.forEach(P => { if (P && nota.paginas[P.i]?.midias.some(m => m.arq === k)) midias(P); }); buscar(); }
const ENDERECO = 'vinciautomacao.com/scopo';
function trocarReuniao(m) {
  if (m === modoReuniao()) { if (m === 'remoto') painelElo(); return; } tatil(8); localStorage.setItem('scopo.modo', m); if (m === 'presencial') { elo.parar?.(); elo.descansar?.(); remoto = null; } else { elo.comecar?.(true); painelElo(); } cabeca();
}
function painelElo(comCodigo) {
  const cx = h('div'), d = h('div', { class: 'consente login elo-p', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Modo remoto' }, cx), sai = () => { elo.parar?.(); painelElo.pinta = null; d.remove(); }, volta = (t = 'Voltar ao caderno') => h('button', { class: 'cheio', onclick: sai }, t); let era;
  const li = (n, t, x) => h('li', {}, h('i', { class: 'num-p' }, n), h('div', {}, h('b', {}, t), h('p', {}, x)));
  const passosR = noComputador ? [li('1', 'No tablet ou no telefone', 'Abra o Scopo na mesma conta e vire a chavinha para Remoto. Esta nota abre lá também.'), li('2', 'Aqui no computador', 'Toque no microfone. A gravação que vale é a do computador.')] : [li('1', 'No computador da reunião', ['Abra o Chrome em ', h('b', {}, ENDERECO), ', entre na mesma conta e vire a chavinha para Remoto.']), li('2', 'Grave por lá', 'O microfone é o do computador. Aqui você escreve, e a nota se atualiza nos dois.')];
  const pinta = painelElo.pinta = () => {
    const est = comCodigo ? 'cod' : elo.ligado ? 'on' : elo.par ? 'off' : 'sem'; if (est === era) return; const antes = era; era = est; if (antes && est === 'on') return sai();
    if (est === 'on') { const nm = elo.par.nome; cx.replaceChildren(h('h1', {}, `Ligado ao ${nm}`), h('p', {}, 'Os dois estão na mesma nota. Quem grava é o computador.'), h('button', { class: 'cheio', onclick: () => { levar(); sai(); } }, `Abrir esta nota no ${nm}`), h('button', { class: 'borda', onclick: () => { sai(); trocarReuniao('presencial'); } }, 'Voltar para Presencial'), h('button', { class: 'link', onclick: sai }, 'Voltar ao caderno')); return; }
    if (est === 'off') { elo.acordar(); cx.replaceChildren(h('h1', {}, 'Modo remoto'), h('p', {}, 'A mesma nota aberta em dois aparelhos: um grava a reunião e o outro escreve.'), h('ul', {}, passosR), h('p', { class: 'nota-p procura', role: 'status' }, 'Procurando o outro aparelho. Os dois precisam estar com internet; se não ligar, use a mesma rede Wi-Fi.'), volta('Continuar no caderno'), h('button', { class: 'link', onclick: () => { comCodigo = true; pinta(); } }, 'Ligar com um código')); return; }
    const cod = h('p', { class: 'codigo', role: 'status' }, '······'), erro = h('p', { class: 'erro', role: 'alert' }), c = h('input', { class: 'seis', inputmode: 'numeric', autocomplete: 'off', maxlength: 6, 'aria-label': 'Código do outro aparelho', oninput: async () => { c.value = c.value.replace(/\D/g, ''); if (c.value.length < 6) return; c.disabled = true; erro.textContent = ''; try { await elo.digitar(c.value); } catch (e) { erro.textContent = e.cod === 'codigo' ? 'Esse código não está aberto em nenhum aparelho. Confira os números.' : e.cod === 'espere' ? 'Muitas tentativas. Espere dez minutos.' : 'Sem internet. Ela é necessária para ligar os dois.'; c.disabled = false; c.value = ''; c.focus(); } } });
    cx.replaceChildren(h('h1', {}, 'Modo remoto'), h('p', {}, 'No outro aparelho, abra o Scopo, vire a chavinha para Remoto e digite este código. É só na primeira vez.'), cod, noComputador ? '' : h('p', { class: 'nota-p' }, 'No computador, abra o Chrome em ', h('b', {}, ENDERECO)), h('label', {}, 'Ou digite aqui o código do outro', c), erro, volta('Continuar no caderno'));
    elo.mostrar?.(n => { cod.textContent = n ? n.slice(0, 3) + ' ' + n.slice(3) : 'Sem internet'; });
  };
  d.onkeydown = e => { if (e.key === 'Escape') sai(); }; document.body.append(d); fecharPalavra(); elo.aoFechar = () => { comCodigo = false; pinta(); }; pinta();
}

// ---------- começo ----------
const dicas = () => mostrarDicas({ h, IC, chave: chModo, noComputador, tatil, corTinta, glifos, L, encurvar, vira, deitado: book }).then(() => localStorage.setItem('scopo.dicas3', '1'));
function consentimento() {
  const d = h('div', { class: 'consente', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'c-t' }, h('div', {}, h('h1', { id: 'c-t' }, 'Antes da primeira página'),
    h('ul', {}, [['mic', 'Microfone', 'Grava só quando você toca nele. Enquanto grava, ele fica cinza, com o cronômetro e o stop ao lado.'], ['cam', 'Câmera', 'É nossa e fotografa documentos. Abrir a câmera não interrompe o áudio.'], ['cadeado', 'Tudo no aparelho', 'Áudio, notas e transcrição não saem daqui, a menos que você mande.'], ['sala', 'Quem está na sala', 'Avisar os participantes da gravação é responsabilidade sua.'], ['vira', 'Virar a página', 'Toque na setinha, arraste a partir dela ou use dois dedos.']].map(([k, t, x]) => h('li', {}, h('i', { html: IC[k] }), h('div', {}, h('b', {}, t), h('p', {}, x))))),
    h('button', { class: 'cheio', onclick: async e => { e.target.disabled = true; try { if (nativo) await chamar('permitir'); const f = await navigator.mediaDevices.getUserMedia(nativo ? { video: true } : { audio: true, video: true }); f.getTracks().forEach(t => t.stop()); } catch { } localStorage.setItem('codice.ok', '1'); navigator.storage?.persist?.(); d.remove(); if (!nativo) trabalhador().postMessage({ t: 'carregar' }); if (!localStorage.getItem('scopo.dicas3')) dicas(); } }, 'Concordo, abrir o caderno'), nativo ? null : h('small', {}, 'Baixa uma vez a IA do aparelho, cerca de 90 MB. Depois funciona sem internet.')));
  document.body.append(d); d.querySelector('button').focus();
}
let larg = innerWidth; addEventListener('resize', () => { const teclado = /INPUT|TEXTAREA/.test(document.activeElement?.tagName) && innerWidth === larg; larg = innerWidth; mesa.classList.toggle('curta', teclado && !book && mesa.clientHeight < altF - 60); if (teclado || aba !== 'caderno' || !nota) return; fecharPalavra(); vivo = null; const eb = book, i = eb ? vista * 2 : Math.round(mesa.scrollTop / altFolha()) * porFolha; vista = i >> 1; montar(); if (!book) mesa.scrollTop = Math.floor(i / porFolha) * altFolha(); });
sistema.addEventListener('change', () => { if (!localStorage.getItem('scopo.tema')) pintarTema(sistema.matches ? 'escuro' : 'claro'); });
addEventListener('pagehide', () => { if (nota) salvar(nota, true); }); document.addEventListener('visibilitychange', () => { if (document.hidden && nota) { fecharPalavra(); lerFrase(); salvar(nota, true); } });
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => e.preventDefault(), { passive: false }); // sem zoom, regra dos apps
addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false }); addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false }); document.addEventListener('dblclick', e => e.preventDefault());
// O service worker guarda o app para uso sem internet e libera vários núcleos para a transcrição.
if (!nativo && 'serviceWorker' in navigator) { try { await navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)); if (!crossOriginIsolated && !sessionStorage.getItem('codice.r')) { sessionStorage.setItem('codice.r', '1'); await Promise.race([navigator.serviceWorker.ready.then(() => navigator.serviceWorker.controller || new Promise(ok => navigator.serviceWorker.addEventListener('controllerchange', ok))), new Promise(ok => setTimeout(ok, 5000))]); location.reload(); await new Promise(() => { }); } } catch { } }
const glifos = await (await fetch(new URL('./glifos.json', import.meta.url))).json(); cal.preparar(glifos); try { await document.fonts.load('20px Mao'); } catch { } pintarTema(raiz.dataset.tema);
for (const n of await todos('notas')) notas.set(n.id, n);
if (!entrou()) await login();
ligarElo(); gaveta.inert = true; abrir([...notas.values()].filter(n => n.estado === 'aberta' && n.audio.length && !n.arquivada).sort((a, b) => b.criada - a.criada)[0] || [notas.get(localStorage.getItem('scopo.ultima'))].find(n => n?.estado === 'aberta' && temAlgo(n) && !n.arquivada) || nova());
if (localStorage.getItem('codice.ok') !== '1') consentimento(); else { [...notas.values()].filter(n => n.estado === 'fila' && !doOutro(n)).forEach(processar); if (!baixou) trabalhador().postMessage({ t: 'carregar' }); if (!localStorage.getItem('scopo.dicas3') && nota.estado === 'aberta' && !nota.audio.length) dicas(); }
