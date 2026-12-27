// O estojo: ferramentas, finura, transparência, cores e a letra do caderno.
const guardado = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } };
export const FERRAMENTAS = [['caneta', 'Caneta'], ['fina', 'Ponta fina'], ['marca', 'Marca-texto'], ['lapis', 'Lápis'], ['borracha', 'Borracha'], ['laco', 'Laço'], ['regua', 'Régua']];
const RISCAM = ['caneta', 'fina', 'marca', 'lapis'];
const CORES = [['', 'Cor do caderno'], ['#2f6fe4', 'Azul'], ['#4ca64c', 'Verde'], ['#d0a52e', 'Amarelo'], ['#cf2a27', 'Vermelho']];
export const pincel = Object.assign({ f: 'lapis', regua: false, p: {} }, guardado('scopo.pincel', {})); pincel.regua = false;
for (const k of RISCAM) pincel.p[k] = Object.assign({ n: 1, o: 1, c: k === 'marca' ? '#d0a52e' : '' }, pincel.p[k]);
if (!RISCAM.includes(pincel.f)) pincel.f = 'lapis';
export const atual = () => pincel.p[pincel.f];
const guardar = () => { try { localStorage.setItem('scopo.pincel', JSON.stringify(pincel)); } catch { } };

// só entram na lista as letras que o aparelho tem
const MAO = 'Mao, cursive', SIS = '-apple-system, BlinkMacSystemFont, Roboto, system-ui, sans-serif';
const LISTA = ['Avenir Next', 'Helvetica Neue', 'Arial', 'Verdana', 'Trebuchet MS', 'Gill Sans', 'Optima', 'Futura', 'Georgia', 'Times New Roman', 'Palatino', 'Baskerville', 'Didot', 'American Typewriter', 'Courier New', 'Menlo', 'Noteworthy', 'Bradley Hand', 'Chalkboard SE', 'Marker Felt', 'Snell Roundhand', 'Dancing Script', 'Coming Soon', 'Comic Sans MS'];
const regua = document.createElement('canvas').getContext('2d'), larg = (f, t = 'mmmilliWQgá&0') => { regua.font = `64px ${f}`; return regua.measureText(t).width; };
const tem = n => ['monospace', 'serif', 'sans-serif'].some(b => Math.abs(larg(`"${n}", ${b}`) - larg(b)) > .5);
let fontes; export const listaFontes = () => fontes ||= [['mao', 'Manuscrita do Scopo', MAO], ['sistema', 'Letra do aparelho', SIS], ...LISTA.filter(tem).map(n => [n, n, `"${n}", sans-serif`])];
export const familia = id => (listaFontes().find(f => f[0] === id) || listaFontes()[0])[2];
export const medirTexto = (t, tam, fam) => larg(fam, t) * tam / 64;

const corpo = { // cada ferramenta desenhada em pé, com a ponta na cor escolhida
  caneta: '<path class="tinta" d="M14 5l3.400 12h-6.800z"/><path d="M10.600 17h6.800l3.600 15v26H7V32z"/><path class="tinta" d="M7 38h14v3H7z"/>',
  fina: '<path class="tinta" d="M13 5h2v8h-2z"/><path d="M10.500 13h7v7h2v11h1.500v27H7V31h1.500V20h2z"/><path class="tinta" d="M7 40h14v2H7z"/>',
  marca: '<path class="tinta" d="M9.500 11l9-5v12h-9z"/><path d="M9 18h10v8c0 3 2 4 2 7v25H7V33c0-3 2-4 2-7z"/><path class="tinta" d="M7 39h14v6H7z"/>',
  lapis: '<path class="tinta" d="M14 5l2 6h-4z"/><path class="pau" d="M12 11h4l5 14H7z"/><path d="M7 25h14v33H7z"/><path class="vinco" d="M11.700 26v32M16.300 26v32"/>',
  borracha: '<path class="goma" d="M7 12a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v9H7z"/><path d="M7 21h14v37H7z"/><path class="vinco" d="M7 26h14"/>',
  laco: '<path class="fio-l" d="M14 6c6 0 10 4 10 9s-4 9-10 9S4 20 4 15s4-9 10-9zM9 23c-3 3 0 6 3 5s4 3 2 6"/><path d="M10 36h8v22h-8z"/>',
  regua: '<path d="M6 8h16v50H6z"/><path class="vinco" d="M6 14h7M6 20h5M6 26h7M6 32h5M6 38h7M6 44h5M6 50h7"/>',
};
const ondas = [1.600, 3, 4.800, 7, 9.500];

export function criarEstojo({ h, IC, corTinta, tatil, aoTrocar, desfazer, refazer, fonteAtual, trocarFonte }) {
  const el = h('div', { class: 'estojo', role: 'group', 'aria-label': 'Ferramentas de escrita', hidden: true }), letras = h('div', { class: 'letras', role: 'radiogroup', 'aria-label': 'Letra', hidden: true });
  const bDes = h('button', { class: 'bola', 'aria-label': 'Desfazer', html: IC.desf, onclick: desfazer }), bRef = h('button', { class: 'bola vai', 'aria-label': 'Refazer', html: IC.desf, onclick: refazer });
  const usa = f => { tatil(6); if (f === 'regua') { pincel.regua = !pincel.regua; if (!RISCAM.includes(pincel.f)) pincel.f = pincel.ultima || 'lapis'; } else { if (pincel.f === f && RISCAM.includes(f)) ajuste.hidden = !ajuste.hidden; else if (!RISCAM.includes(f)) ajuste.hidden = true; pincel.f = f; if (RISCAM.includes(f)) pincel.ultima = f; else pincel.regua = false; } guardar(); pintar(); aoTrocar(pincel.f); };
  const bf = FERRAMENTAS.map(([k, nome]) => h('button', { class: 'ferr', 'aria-label': nome, 'data-f': k, html: `<svg viewBox="0 0 28 58">${corpo[k]}</svg>`, onclick: () => usa(k) }));
  const cor = c => { if (!RISCAM.includes(pincel.f)) usa(pincel.ultima || 'lapis'); atual().c = c; tatil(6); guardar(); pintar(); };
  const bc = CORES.map(([c, nome]) => h('button', { class: 'cor', 'aria-label': nome, 'data-c': c, style: c ? `--c:${c}` : '--c:var(--caneta)', onclick: () => cor(c) }));
  const livre = h('input', { type: 'color', 'aria-label': 'Escolher outra cor', value: '#8a4fd3', oninput: e => cor(e.target.value) }), bLivre = h('label', { class: 'cor livre' }, livre);
  const finura = ondas.map((w, n) => h('button', { 'aria-label': `Finura ${n + 1} de 5`, html: `<svg viewBox="0 0 40 40"><path stroke-width="${w}" d="M15 8C7 18 8 25 13 24s8-9 12-7 2 13 9 15"/></svg>`, onclick: () => { atual().n = n; tatil(6); guardar(); pintar(); } }));
  const opaco = h('input', { type: 'range', min: 10, max: 100, step: 5, 'aria-label': 'Transparência do traço', oninput: () => { atual().o = opaco.value / 100; guardar(); pintar(); } });
  const ajuste = h('div', { class: 'ajuste', hidden: true }, h('div', { class: 'finura', role: 'radiogroup', 'aria-label': 'Finura do traço' }, finura), h('div', { class: 'opaco' }, opaco));
  const bLetra = h('button', { class: 'bola aa', 'aria-label': 'Escolher a letra', onclick: () => abrirLetras(letras.hidden) }, 'Aa');
  el.append(ajuste, h('div', { class: 'linha-e' }, h('div', { class: 'ferrs' }, bDes, bRef, bf), h('div', { class: 'cores' }, bc, bLivre, bLetra)));
  function abrirLetras(v) {
    if (v) { const a = fonteAtual(); letras.replaceChildren(...listaFontes().map(([id, nome, fam]) => h('button', { role: 'radio', 'aria-checked': String(id === a), onclick: () => { trocarFonte(id); abrirLetras(false); } }, h('span', { style: `font-family:${fam.replace(/"/g, "'")}` }, nome)))); }
    letras.hidden = !v; if (v) letras.querySelector('[aria-checked=true]')?.scrollIntoView({ block: 'center' });
  }
  function pintar() {
    const r = RISCAM.includes(pincel.f), a = r ? atual() : null;
    for (const b of bf) { const k = b.dataset.f; b.setAttribute('aria-pressed', String(k === 'regua' ? pincel.regua : k === pincel.f)); if (RISCAM.includes(k)) b.style.setProperty('--t', pincel.p[k].c || corTinta()); }
    for (const b of [...bc, bLivre]) b.classList.toggle('sim', r && (b === bLivre ? !!a.c && !CORES.some(c => c[0] === a.c) : b.dataset.c === a.c)); if (bLivre.classList.contains('sim')) livre.value = a.c;
    if (r) { finura.forEach((b, n) => b.setAttribute('aria-checked', String(n === a.n))); opaco.value = Math.round(a.o * 100); ajuste.style.setProperty('--t', a.c || corTinta()); } else ajuste.hidden = true;
  }
  const passos = (d, r) => { bDes.disabled = !d; bRef.disabled = !r; };
  passos(0, 0); pintar();
  return { el, letras, pintar, passos, abrirLetras, usa, abrir(v) { el.hidden = !v; if (!v) { ajuste.hidden = true; abrirLetras(false); } pintar(); } };
}
