import { traco } from './tinta.js';
import { corrigir } from './caligrafia.js';
// Cinco dicas na primeira abertura: a tela embaça e cada símbolo aparece apontado, no lugar real dele.
const TEXTOS = [
  ['Toque e comece a reunião', 'O microfone é discreto de propósito, para não tirar a atenção da conversa. Quando grava, ele fica todo cinza.'],
  ['Escreva à vontade', 'A gravação e a transcrição não atrapalham a sua nota. Escrever no telefone é mais difícil que no papel: se uma letra sair feia, eu conserto sem perder o seu estilo.'],
  ['Acabou? Toque em stop', 'O áudio fica guardado. Pode fechar o aparelho e ir embora tranquilo. A transcrição continua quando você abrir de novo.'],
  ['Tudo fica guardado aqui', 'Mande o arquivo compilado para a IA da sua preferência. Ela devolve o relatório pronto: os participantes, o perfil psicológico de cada um, o que você prometeu e o que prometeram a você.'],
  ['Não lembra por que anotou?', 'Toque na anotação. Ela aparece como você escreveu, com o que estava sendo dito na hora, e o áudio volta 30 segundos ou 1 minuto antes.'],
];
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function mostrarDicas({ h, IC, tatil, corTinta, glifos, L }) {
  return new Promise(fim => {
    let n = 0, vez = 0, rel; const palco = h('div', { class: 'palco', 'aria-hidden': true }), tit = h('h2'), tx = h('p'), passos = h('div', { class: 'passos' }, TEXTOS.map(() => h('i'))), seg = h('button', { class: 'cheio' }), pula = h('button', {}, 'Pular');
    const pe = h('div', { class: 'pe-dica' }, h('div', { 'aria-live': 'polite' }, tit, tx), passos, h('div', {}, pula, seg));
    const d = h('div', { class: 'dicas', tabindex: '-1', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Dicas do Scopo' }, palco, pe);
    const sair = () => { vez++; clearInterval(rel); removeEventListener('resize', redes); removeEventListener('keydown', tecla); d.remove(); fim(); };
    const ir = k => { if (k < 0) return; if (k >= TEXTOS.length) return sair(); n = k; tatil(6); mostrar(); };
    seg.onclick = e => { e.stopPropagation(); ir(n + 1); }; pula.onclick = e => { e.stopPropagation(); sair(); }; d.onclick = e => ir(e.clientX < innerWidth * .3 ? n - 1 : n + 1);
    const tecla = e => { if (e.key === 'ArrowRight') ir(n + 1); else if (e.key === 'ArrowLeft') ir(n - 1); else if (e.key === 'Escape') sair(); };
    let tR; const redes = () => { clearTimeout(tR); tR = setTimeout(mostrar, 220); };
    addEventListener('resize', redes); addEventListener('keydown', tecla);

    // o cabeçalho de verdade, em modo de gravação, por cima da tela embaçada
    function cabecalho(acesos) {
      const r = document.querySelector('.topo').getBoundingClientRect(), dois = x => String(x).padStart(2, '0'), agora = () => { const a = new Date(); return [a.getHours(), a.getMinutes(), a.getSeconds()].map(dois).join(':'); };
      const p = { hora: h('span', { class: 'hora' }, agora()), mic: h('span', { class: 'mic', html: IC.mic }), crono: h('span', { class: 'crono' }, '00:00'), stop: h('span', { class: 'stop', style: 'line-height:24px' }, 'stop') };
      for (const k in p) if (!acesos.includes(k)) p[k].classList.add('apagado');
      const t0 = Date.now(); clearInterval(rel); rel = setInterval(() => { p.hora.textContent = agora(); p.crono.textContent = '00:' + dois(Math.floor((Date.now() - t0) / 1000) % 60); }, 500);
      palco.append(h('div', { class: 'gravando' }, h('div', { class: 'copia grav', style: `right:${innerWidth - r.right + 12}px;top:${r.top}px;height:${r.height}px` }, Object.values(p)))); return p;
    }
    // da esquerda para a direita, cada linha desce mais que a anterior: nenhuma cruza a outra
    function apontar(itens) {
      let y = 0, c = ''; for (const [el, t] of itens) {
        const r = el.getBoundingClientRect(), x = r.left + r.width / 2, dir = x < innerWidth / 2, de = Math.max(r.top + r.height / 2 + 17, r.bottom - 6), larg = Math.min(250, (dir ? innerWidth - x : x) - 34);
        y = Math.max(y, r.bottom + 14); const o = h('div', { class: 'rotulo' + (dir ? ' dir' : ''), style: `top:${y}px;width:${larg}px;${dir ? `left:${x + 22}px` : `left:${x - 22 - larg}px`}` }, t); palco.append(o);
        const yy = y + 12, s = dir ? 1 : -1; c += `<path pathLength="1" d="M${x} ${de}C${x + 1.5} ${de + (yy - de) * .5} ${x - s} ${yy - 8} ${x + s * 5} ${yy - 2}Q${x + s * 9} ${yy + 1} ${x + s * 16} ${yy}"/>`; y += o.offsetHeight + 14;
      }
      palco.append(h('div', { html: `<svg class="setas">${c}</svg>` }).firstChild); return y;
    }
    function cena(topo, ...f) { const larga = innerWidth > innerHeight && innerHeight <= 600, b = larga ? innerHeight - 14 : pe.getBoundingClientRect().top - 14, e = h('div', { class: 'cena', style: `top:${topo}px;height:${Math.max(80, b - topo)}px` }, h('div', {}, f)); palco.append(e); return e; }

    // letra de mão torta, escrita ao vivo e consertada ao fim de cada palavra, com o mesmo conserto do caderno
    function mao(linhas, larg, torto) {
      const e = larg / 300, D = Math.min(3, devicePixelRatio || 1), alt = linhas.length * L + 12, cv = h('canvas', { width: larg * D, height: alt * e * D, style: `width:${larg}px;height:${alt * e}px` }), g = cv.getContext('2d'), G = glifos.h; let s = 7; const R = a => { s = (s * 16807) % 2147483647; return (s / 2147483647 - .5) * 2 * a; };
      const ps = linhas.flatMap((t, li) => { let x = 6; return t.split(' ').map(w => { const ts = []; for (const ch of w) { const k = 21 / 64 * (1 + R(.17) * torto), dy = R(2.6) * torto, inc = R(.12) * torto; for (const q of G[ch][1]) { const p = []; for (let i = 0; i < q.length; i += 2) p.push(x + (q[i] - q[i + 1] * inc) * k + R(.7) * torto, (li + 1) * L - 3 + dy + q[i + 1] * k + R(.7) * torto, .55); ts.push(p); } x += G[ch][0] * k; } x += 10; return ts; }); });
      const fundo = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--pauta'); for (let i = 1; i <= linhas.length; i++) g.fillRect(0, Math.round(i * L * e * D), cv.width, Math.max(1, D | 0)); };
      const certa = ts => corrigir(ts, L)?.tracos || ts, por = ts => ts.forEach(t => traco(g, t, corTinta(), e * D));
      return { cv, pronta() { fundo(); ps.forEach(w => por(certa(w))); }, async viva(vale) {
        const dorme = t => new Promise(r => setTimeout(r, t)); while (vale()) { const feitas = []; fundo(); await dorme(350); for (const w of ps) { for (let k = 0; k < w.length; k++) { if (!vale()) return; for (let c = 6; ; c += 9) { const t = w[k].slice(0, c); fundo(); feitas.forEach(por); por(w.slice(0, k)); por([t]); await dorme(16); if (c >= w[k].length) break; } } await dorme(420); if (!vale()) return; feitas.push(certa(w)); fundo(); feitas.forEach(por); await dorme(380); } await dorme(2600); }
      } };
    }
    function mostrar() {
      const v = ++vez; clearInterval(rel); palco.replaceChildren(); [tit.textContent, tx.textContent] = TEXTOS[n]; passos.childNodes.forEach((e, i) => e.classList.toggle('foi', i <= n)); seg.textContent = n === TEXTOS.length - 1 ? 'Abrir o caderno' : 'Próxima'; pula.hidden = n === TEXTOS.length - 1;
      const larg = Math.min(400, (innerWidth > innerHeight && innerHeight <= 600 ? innerWidth * .52 : innerWidth) - 44), topo = document.querySelector('.topo').getBoundingClientRect().bottom + 14;
      if (n === 0) { const p = cabecalho(['hora', 'mic', 'crono']); apontar([[p.hora, 'A hora exata, para você não precisar olhar o relógio na frente de ninguém'], [p.mic, 'O microfone'], [p.crono, 'O cronômetro liga sozinho e mostra quanto a reunião está durando']]); }
      if (n === 1) { const m = mao(['cortina na sala', 'proposta sexta'], larg, 1); cena(topo, m.cv); if (calmo()) m.pronta(); else m.viva(() => v === vez && d.isConnected); }
      if (n === 2) { const p = cabecalho(['stop']); apontar([[p.stop, 'Toque aqui para encerrar']]); }
      if (n === 3) { const b = document.querySelector('.topo .indice'), r = b.getBoundingClientRect(), c = h('div', { class: 'topo', style: `position:absolute;display:block;padding:0;left:${r.left}px;top:${r.top}px;height:auto` }, h('span', { class: 'indice', html: IC.lista })); palco.append(c); const y = apontar([[c.firstChild, 'O índice das suas reuniões']]); cena(y, h('ul', { class: 'tem' }, [['foto', 'Fotos'], ['fita', 'Áudio da reunião'], ['lapis', 'Suas anotações'], ['doc', 'Arquivo para a sua IA']].map(([k, t]) => h('li', { html: IC[k] }, h('span', {}, t))))); }
      if (n === 4) { const m = mao(['proposta sexta'], larg, .5); m.pronta(); cena(topo, m.cv, h('div', { class: 'd-fio' }, h('b'), h('small', {}, '1 min antes'), h('small', { style: 'left:44%' }, '30 s'), h('small', { style: 'left:84%' }, 'você anotou')), h('q', {}, 'Me manda a proposta até sexta que eu aprovo.')); }
    }
    document.body.append(d); mostrar(); d.focus({ preventScroll: true });
  });
}
