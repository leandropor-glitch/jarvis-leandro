import { traco } from './tinta.js';
import { corrigir } from './caligrafia.js';
// Sete dicas na primeira abertura: a tela embaça e cada símbolo aparece apontado, no lugar real dele.
const TEXTOS = [
  ['Toque e comece a reunião', 'O microfone é discreto de propósito, para não tirar a atenção da conversa. Quando grava, ele fica todo cinza.'],
  ['Presencial ou remoto?', ''],
  ['Escreva à vontade', 'A gravação e a transcrição não atrapalham a sua nota. Pode ser garrancho: eu passo a limpo, na letra que você escolher. Errou? Rabisque por cima e some. Faltou espaço? Segure a caneta parada e arraste.'],
  ['Vire a página', ''],
  ['Acabou? Toque em stop', 'O áudio fica guardado. Pode fechar o aparelho e ir embora tranquilo. A transcrição continua quando você abrir de novo.'],
  ['Tudo fica guardado aqui', 'Mande o arquivo compilado para a IA da sua preferência. Ela devolve o relatório pronto: os participantes, o perfil psicológico de cada um, o que você prometeu e o que prometeram a você.'],
  ['Não lembra por que anotou?', 'Toque na anotação. Ela aparece como você escreveu, com o que estava sendo dito na hora, e o áudio volta 30 segundos ou 1 minuto antes.'],
];
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function mostrarDicas({ h, IC, chave, noComputador, tatil, corTinta, glifos, L, encurvar, vira, deitado }) {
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
    function mao(linhas, larg, torto, pauta = true) {
      const e = larg / 300, D = Math.min(3, devicePixelRatio || 1), alt = linhas.length * L + 12, cv = h('canvas', { width: larg * D, height: alt * e * D, style: `width:${larg}px;height:${alt * e}px` }), g = cv.getContext('2d'), G = glifos.h; let s = 7; const R = a => { s = (s * 16807) % 2147483647; return (s / 2147483647 - .5) * 2 * a; };
      const ps = linhas.flatMap((t, li) => { let x = 6; return t.split(' ').map(w => { const ts = []; for (const ch of w) { const k = 21 / 64 * (1 + R(.17) * torto), dy = R(2.6) * torto, inc = R(.12) * torto; for (const q of G[ch][1]) { const p = []; for (let i = 0; i < q.length; i += 2) p.push(x + (q[i] - q[i + 1] * inc) * k + R(.7) * torto, (li + 1) * L - 3 + dy + q[i + 1] * k + R(.7) * torto, .55); ts.push(p); } x += G[ch][0] * k; } x += 10; return ts; }); });
      const fundo = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--pauta'); if (pauta) for (let i = 1; i <= linhas.length; i++) g.fillRect(0, Math.round(i * L * e * D), cv.width, document.documentElement.dataset.tema === 'escuro' ? 1 : Math.max(1, D | 0)); };
      const certa = ts => corrigir(ts, L)?.tracos || ts, por = ts => ts.forEach(t => traco(g, t, corTinta(), e * D));
      return { cv, pronta() { fundo(); ps.forEach(w => por(certa(w))); }, async viva(vale) {
        const dorme = t => new Promise(r => setTimeout(r, t)); while (vale()) { const feitas = []; fundo(); await dorme(350); for (const w of ps) { for (let k = 0; k < w.length; k++) { if (!vale()) return; for (let c = 6; ; c += 9) { const t = w[k].slice(0, c); fundo(); feitas.forEach(por); por(w.slice(0, k)); por([t]); await dorme(16); if (c >= w[k].length) break; } } await dorme(420); if (!vale()) return; feitas.push(certa(w)); fundo(); feitas.forEach(por); await dorme(380); } await dorme(2600); }
      } };
    }
    // a página virando em câmera lenta, com a mesma dobra do caderno: a bolinha é o dedo, a seta é o caminho
    function virada(topo, vale) {
      const cn = cena(topo), cx = cn.firstChild, R = cn.getBoundingClientRect(), dp = (el, w, a) => { el.style.cssText += `;width:${w}px;height:${a}px;--l:${lin}px;--pl:${lin}px;--m:14px;--e:1`; el.prepend(h('div', { class: 'papel' })); return el; }, letra = (el, ls, w, a) => { const m = mao(ls, lin / L * 300, 0, false), D = m.cv.width / parseFloat(m.cv.style.width), cv = h('canvas', { width: w * D, height: a * D }); m.pronta(); cv.getContext('2d').drawImage(m.cv, 12 * D, lin * D); el.append(cv); return el; };
      const mini = h('div', { class: 'demo', 'data-papel': 'linhas' }), dedo = h('i', { class: 'dedo' }), tr = h('div', { html: '<svg class="traj"><path pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><path/></svg>' }).firstChild; const lin = deitado ? 21 : 25; let w, a, frente, verso = null, alvoEl, A, B, curva;
      if (deitado) {
        a = Math.floor(Math.min(252, R.height - 6) / lin) * lin; w = Math.min(205, (R.width - 46) / 2, a * .95); mini.style.width = 2 * w + 2 + 'px';
        const pg = (n, ls, d) => { const e = dp(h('div', { class: 'pag' + (n % 2 ? ' esq' : '') }), w, a); if (ls) letra(e, ls, w, a); e.append(h('span', { class: 'num' }, n)); if (d) e.append(vira(d)); return e; };
        frente = pg(2, ['luz do jardim'], 1); verso = pg(3, ['proposta'], 0); alvoEl = h('div', { class: 'livrinho' }, pg(1, ['cortina'], 0), frente, h('i', { class: 'lombada' })); mini.append(alvoEl);
      } else {
        a = Math.floor(Math.min(350, R.height - 26) / lin) * lin; w = Math.min(230, R.width - 60, a * .8); mini.style.width = w + 2 + 'px';
        const fl = (n, ls) => { const e = letra(dp(h('section', { class: 'folha-v' }), w, a), ls, w, a); e.append(h('span', { class: 'num' }, n), vira(1)); return e; };
        frente = fl(1, ['cortina na sala', 'luz do jardim']); alvoEl = h('div', { class: 'caixa' }, frente); alvoEl.style.height = a + 'px'; mini.append(alvoEl); mini._f2 = fl(2, ['proposta']);
      }
      mini.append(tr, dedo); cx.style.width = 'auto'; cx.append(mini);
      const M = mini.getBoundingClientRect(), S = frente.querySelector('.vira svg').getBoundingClientRect(); A = [S.left - M.left + S.width / 2, S.top - M.top + S.height / 2]; B = deitado ? [w * .42, A[1] - 26] : [A[0] - 10, 52];
      const Q = deitado ? [(A[0] + B[0]) / 2, A[1] - 74] : [A[0] - 46, (A[1] + B[1]) / 2], em = t => [0, 1].map(k => (1 - t) ** 2 * A[k] + 2 * t * (1 - t) * Q[k] + t * t * B[k]);
      const [linha, ponta] = tr.children; linha.setAttribute('d', `M${A}Q${Q} ${B}`);
      const tela = t => { const [x, y] = em(t); dedo.style.transform = `translate(${x}px,${y}px)`; linha.style.strokeDashoffset = 1 - t; linha.style.visibility = t < .02 ? 'hidden' : ''; const [x0, y0] = em(Math.max(0, t - .04)), g = Math.atan2(y - y0, x - x0), pt = q => `${x - 13 * Math.cos(g + q)} ${y - 13 * Math.sin(g + q)}`; ponta.setAttribute('d', t > .06 ? `M${pt(.55)}L${x} ${y}L${pt(-.55)}` : ''); };
      let c = null; const armar = () => {
        if (deitado) { const fora = h('div', { style: 'position:absolute;visibility:hidden;left:0;top:0' }, verso); alvoEl.append(fora); c = encurvar(frente, verso, 'x', 1, w, a); fora.remove(); frente.replaceWith(mini._p4 ||= (() => { const e = dp(h('div', { class: 'pag' }), w, a); e.append(h('span', { class: 'num' }, 4)); return e; })()); alvoEl.append(c.el); }
        else { c = encurvar(frente, null, 'y', 1, w, a); frente.replaceWith(mini._f2); alvoEl.append(h('div', { class: 'bloco' }, c.el)); } c.girar(0);
      };
      const desarmar = () => { if (deitado) { c.el.remove(); mini._p4.replaceWith(frente); } else { c.el.parentNode.remove(); mini._f2.replaceWith(frente); } };
      const dorme = t => new Promise(r => setTimeout(r, t)), anima = (dur, f) => new Promise(r => { const t0 = performance.now(), q = t => { if (!vale()) return r(); const k = Math.max(0, Math.min(1, (t - t0) / dur)); f(k); k < 1 ? requestAnimationFrame(q) : r(); }; requestAnimationFrame(q); });
      if (calmo()) { armar(); dedo.style.opacity = 1; tela(.45); c.girar(.3); return; }
      (async () => { while (vale()) {
        tr.style.opacity = 1; tela(0); await dorme(450); await anima(350, k => { dedo.style.opacity = k; }); await dorme(650); if (!vale()) return; armar();
        await anima(3600, k => { const s = k * k * (3 - 2 * k); tela(s); c.girar(s); }); await dorme(250); await anima(350, k => { dedo.style.opacity = tr.style.opacity = 1 - k; }); await dorme(1000); if (!vale()) return; desarmar();
      } })();
    }
    function mostrar() {
      const v = ++vez; clearInterval(rel); palco.replaceChildren(); [tit.textContent, tx.textContent] = TEXTOS[n]; passos.childNodes.forEach((e, i) => e.classList.toggle('foi', i <= n)); seg.textContent = n === TEXTOS.length - 1 ? 'Abrir o caderno' : 'Próxima'; pula.hidden = n === TEXTOS.length - 1;
      const larg = Math.min(400, (innerWidth > innerHeight && innerHeight <= 600 ? innerWidth * .52 : innerWidth) - 44), topo = document.querySelector('.topo').getBoundingClientRect().bottom + 14;
      if (n === 0) { const p = cabecalho(['hora', 'mic', 'crono']); apontar([[p.hora, 'A hora exata, para você não precisar olhar o relógio na frente de ninguém'], [p.mic, 'O microfone'], [p.crono, 'O cronômetro liga sozinho e mostra quanto a reunião está durando']]); }
      if (n === 1) { // a chavinha de verdade, no lugar dela, virando sozinha
        tx.textContent = 'Reunião na sala: Presencial. Reunião no computador: Remoto nos dois aparelhos, na mesma conta. O computador grava, você escreve no tablet ou no telefone, e a nota se atualiza nos dois.';
        const r = chave.getBoundingClientRect(), c = chave.cloneNode(true); c.style.cssText = `position:absolute;margin:0;background:var(--papel);left:${r.left}px;top:${r.top}px;width:${r.width}px`; c.hidden = false; for (const b of c.children) b.tabIndex = -1; palco.append(c); const poe = m => { for (const b of c.children) b.setAttribute('aria-checked', String(b.dataset.r === m)); }; poe('presencial');
        const y = apontar([[c, noComputador ? 'Vire aqui antes de tocar no microfone' : 'Vire aqui antes de começar']]), dup = h('div', { class: 'dupla' }, h('div', { html: IC.tela }, h('b', {}, 'Computador'), h('span', {}, 'grava a reunião')), h('i', { html: '<svg viewBox="0 0 60 20"><path d="M3 10h54M10 4l-7 6 7 6M50 4l7 6-7 6"/></svg>' }), h('div', { html: IC.tab }, h('b', {}, 'Tablet'), h('span', {}, 'escreve a nota'))); cena(y, dup);
        const cor = m => { poe(m); dup.classList.toggle('viva', m === 'remoto'); }; if (calmo()) cor('remoto'); else { let q = false; rel = setInterval(() => { q = !q; cor(q ? 'remoto' : 'presencial'); }, 1900); }
      }
      if (n === 2) { const m = mao(['cortina na sala', 'proposta sexta'], larg, 1); cena(topo, m.cv); if (calmo()) m.pronta(); else m.viva(() => v === vez && d.isConnected); }
      if (n === 3) { tx.textContent = `Comece com o dedo na setinha e arraste para ${deitado ? 'a esquerda' : 'cima'}, ou só toque nela. Ela fica longe da borda para não confundir com os gestos do aparelho.`; virada(topo, () => v === vez && d.isConnected); }
      if (n === 4) { const p = cabecalho(['stop']); apontar([[p.stop, 'Toque aqui para encerrar']]); }
      if (n === 5) { const b = document.querySelector('.topo .indice'), r = b.getBoundingClientRect(), c = h('div', { class: 'topo', style: `position:absolute;display:block;padding:0;border:0;left:${r.left}px;top:${r.top}px;height:auto` }, h('span', { class: 'indice', html: IC.lista })); palco.append(c); const y = apontar([[c.firstChild, 'O índice das suas reuniões']]); cena(y, h('ul', { class: 'tem' }, [['foto', 'Fotos'], ['fita', 'Áudio da reunião'], ['lapis', 'Suas anotações'], ['doc', 'Arquivo para a sua IA']].map(([k, t]) => h('li', { html: IC[k] }, h('span', {}, t))))); }
      if (n === 6) { const m = mao(['proposta sexta'], larg, .5); m.pronta(); cena(topo, m.cv, h('div', { class: 'd-fio' }, h('b'), h('small', {}, '1 min antes'), h('small', { style: 'left:44%' }, '30 s'), h('small', { style: 'left:84%' }, 'você anotou')), h('q', {}, 'Me manda a proposta até sexta que eu aprovo.')); }
    }
    document.body.append(d); mostrar(); d.focus({ preventScroll: true });
  });
}
