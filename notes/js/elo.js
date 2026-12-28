// O elo entre dois aparelhos da mesma pessoa. O servidor só os apresenta um ao outro, com um bilhete cifrado que some;
// nota e áudio vão direto de um aparelho para o outro e nunca passam por ele.
const te = new TextEncoder(), td = new TextDecoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), dehex = s => Uint8Array.from(s.match(/../g), x => parseInt(x, 16));
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), deb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const sha = async t => hex(await crypto.subtle.digest('SHA-256', te.encode(t))), dorme = ms => new Promise(ok => setTimeout(ok, ms)), sorte = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const guarda = 'scopo.par', PEDACO = 16000, ICE = [{ urls: 'stun:stun.cloudflare.com:3478' }];
export const esteAparelho = () => { const u = navigator.userAgent, t = navigator.maxTouchPoints > 1; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || /Macintosh/.test(u) && t ? 'iPad' : /Android/.test(u) ? (/Mobile/.test(u) ? 'telefone' : 'tablet') : 'computador'; };

export class Elo {
  constructor({ url, aoLigar, aoCair, aoOuvir, aoChegar, aoMudar }) {
    Object.assign(this, { url, aoLigar, aoCair, aoOuvir, aoChegar, aoMudar }); this.eu = localStorage.getItem('scopo.eu') || sorte(16); localStorage.setItem('scopo.eu', this.eu);
    try { this.par = JSON.parse(localStorage.getItem(guarda)); } catch { } this.ligado = false; this.atraso = 0; this.dif = 0;
    const acorda = () => { if (!document.hidden) this.acordar(); }; document.addEventListener('visibilitychange', acorda); addEventListener('online', acorda);
  }
  // liga a procura. Com a mesma conta nos dois aparelhos não há código: a chave sai da senha, em cada um
  async comecar(fresca) { if (fresca) this.fresca = this.primeira = true; const k = localStorage.getItem('scopo.chave'); if (!this.par && k) { this.par = { sala: await sha('sala|' + k), chave: await sha('chave|' + k), nome: 'outro aparelho', conta: true }; localStorage.setItem(guarda, JSON.stringify(this.par)); this.cripto = null; } if (this.par && !this.rodando) this.rodar(); this.acordar(); this.aoMudar(); }
  descansar() { const era = this.ligado; this.ligado = false; this.rodando = null; if (era) this.aoCair(); this.derrubar(); this.desperta?.(); this.aoMudar(); }
  conhecer(m) { if (m?.n && ['iPhone', 'iPad', 'telefone', 'tablet', 'computador'].includes(m.n) && this.par.nome !== m.n) { this.par.nome = m.n; localStorage.setItem(guarda, JSON.stringify(this.par)); } }
  agora() { return Date.now() + this.dif; } // hora combinada entre os dois, para "o mais recente" valer igual
  async pedir(d) { const r = await fetch(this.url + '/par', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ eu: this.eu, ...d }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error('par'), { cod: j.erro || r.status }); return j.outros || []; }

  // ---- primeira vez: um mostra seis números, o outro digita ----
  async chaves() { const k = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']); return { k, b: JSON.stringify({ p: b64(await crypto.subtle.exportKey('raw', k.publicKey)), n: esteAparelho() }) }; }
  async fechar(k, meu, dele, cod, dono) {
    const o = JSON.parse(dele), m = JSON.parse(meu).p, pub = await crypto.subtle.importKey('raw', deb64(o.p), { name: 'ECDH', namedCurve: 'P-256' }, false, []), s = hex(await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, k.privateKey, 256)), t = `${s}|${cod}|${[m, o.p].sort().join('|')}`;
    this.par = { sala: await sha('sala|' + t), chave: await sha('chave|' + t), nome: ['iPhone', 'iPad', 'telefone', 'tablet', 'computador'].includes(o.n) ? o.n : 'outro aparelho' }; localStorage.setItem(guarda, JSON.stringify(this.par)); this.cripto = null; this.visto = null; this.dif = 0; this.primeira = this.fresca = true; this.derrubar(); this.rodar(); this.acordar(); this.aoFechar?.(); this.aoMudar();
  }
  async mostrar(aoTer) { // devolve quando o outro digitou, ou quando pararam de esperar
    const vez = this.vez = {}, vale = () => this.vez === vez; while (vale()) {
      let n; do n = crypto.getRandomValues(new Uint32Array(1))[0]; while (n >= 4294000000); const cod = String(n % 1e6).padStart(6, '0'), sala = await sha('cod|' + cod), { k, b } = await this.chaves(), ate = Date.now() + 180e3; let falhas = 0; if (!vale()) return;
      while (vale() && Date.now() < ate) { let r; try { r = await this.pedir({ sala, b }); aoTer(cod); falhas = 0; } catch { if (++falhas > 1) aoTer(null); } const o = r?.find(x => x.b); if (!vale()) break; if (o) { this.vez = null; this.pedir({ sala, fim: true }).catch(() => { }); return this.fechar(k, b, o.b, cod, true); } await dorme(1500); }
      this.pedir({ sala, fim: true }).catch(() => { });
    }
  }
  async digitar(cod) { const { k, b } = await this.chaves(), r = await this.pedir({ sala: await sha('cod|' + cod), b, entra: true }), o = r.find(x => x.b); if (!o) throw Object.assign(new Error('par'), { cod: 'codigo' }); this.vez = null; await this.fechar(k, b, o.b, cod, false); }
  parar() { this.vez = null; }

  // ---- das outras vezes: os dois se procuram sozinhos ----
  acordar() { this.voltas = 0; this.desperta?.(); }
  cifra() { return this.cripto ||= crypto.subtle.importKey('raw', dehex(this.par.chave), 'AES-GCM', false, ['encrypt', 'decrypt']); }
  async selar(o) { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await this.cifra(), te.encode(JSON.stringify(o)))); }
  async abrirSelo(s) { try { const [iv, c] = s.split('.').map(deb64); return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await this.cifra(), c))); } catch { return null; } }
  async rodar() {
    const vez = this.rodando = {}; this.voltas = 0; let b = '';
    while (this.rodando === vez && this.par) {
      if (this.ligado) { if (b) { b = ''; this.pedir({ sala: this.par.sala, b }).catch(() => { }); } await this.pausa(20000); continue; }
      let perto = false; try {
        const o = (await this.pedir({ sala: this.par.sala, b }))[0]; if (this.rodando !== vez) return;
        if (o) {
          perto = true; const m = o.b ? await this.abrirSelo(o.b) : null; this.conhecer(m);
          if (this.eu < o.eu) { // quem oferece
            if (m?.t === 'a' && m.s === this.sessao && this.pc?.signalingState === 'have-local-offer') await this.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp });
            else if (!this.pc || Date.now() - this.desde > 14000) { this.montar(); this.canal(this.pc.createDataChannel('vivo')); this.canal(this.pc.createDataChannel('carga')); await this.pc.setLocalDescription(await this.pc.createOffer()); await this.gelo(); b = await this.selar({ t: 'o', n: esteAparelho(), s: this.sessao, sdp: this.pc.localDescription.sdp }); continue; }
          } else if (m?.t === 'o' && m.s !== this.visto) { this.visto = m.s; this.montar(); this.pc.ondatachannel = e => this.canal(e.channel); await this.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); await this.pc.setLocalDescription(await this.pc.createAnswer()); await this.gelo(); b = await this.selar({ t: 'a', n: esteAparelho(), s: m.s, sdp: this.pc.localDescription.sdp }); continue; }
        }
      } catch { }
      if (this.perto !== perto) { this.perto = perto; this.aoMudar(); } this.voltas = perto ? Math.min(this.voltas, 30) : this.voltas + 1; const v = this.voltas;
      await this.pausa(v < 40 ? 1500 : v < 80 ? 6000 : v < 100 ? 30000 : 3e8); // sozinho há muito tempo: só volta a procurar quando a pessoa mexer
    }
  }
  pausa(ms) { return new Promise(ok => { const t = setTimeout(ok, Math.min(ms, 2e9)); this.desperta = () => { clearTimeout(t); ok(); }; }); }
  montar() { this.derrubar(); this.desde = Date.now(); this.sessao = sorte(8); const pc = this.pc = new RTCPeerConnection({ iceServers: ICE }); this.canais = {}; pc.onconnectionstatechange = () => { if (pc === this.pc && ['failed', 'closed'].includes(pc.connectionState)) this.caiu(); }; }
  gelo() { const pc = this.pc; return new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); }); }
  canal(c) {
    const pc = this.pc; c.binaryType = 'arraybuffer'; c.bufferedAmountLowThreshold = 2e5; const cx = this.canais[c.label] = { c, fila: Promise.resolve(), partes: [] };
    c.onopen = () => { if (pc === this.pc && !this.ligado && ['vivo', 'carga'].every(k => this.canais[k]?.c.readyState === 'open')) this.subiu(); }; c.onclose = () => { if (pc === this.pc) this.caiu(); };
    c.onmessage = e => { if (pc !== this.pc) return; const u = new Uint8Array(e.data); cx.partes.push(u.subarray(1)); cx.peso = (cx.peso || 0) + u.length; if (cx.peso > (c.label === 'vivo' ? 6e7 : 2.2e8)) { cx.partes = []; cx.peso = 0; return this.caiu(); } if (!u[0]) return; cx.peso = 0; const t = cx.partes.reduce((s, p) => s + p.length, 0), m = new Uint8Array(t); let i = 0; for (const p of cx.partes) { m.set(p, i); i += p.length; } cx.partes = []; this.visto2 = performance.now(); if (c.label === 'vivo') { let j; try { j = JSON.parse(td.decode(m)); } catch { return; } this.ouvir(j); } else { if (m.length < 4) return; const n = new DataView(m.buffer).getUint32(0); if (4 + n > m.length) return; let j; try { j = JSON.parse(td.decode(m.subarray(4, 4 + n))); } catch { return; } this.aoChegar(j, m.slice(4 + n)); } };
  }
  subiu() { this.ligado = true; this.perto = true; this.visto2 = performance.now(); clearInterval(this.pulso); const bate = () => { if (performance.now() - this.visto2 > 12000) return this.caiu(); this.dizer({ t: 'eco', a: Date.now() }); }; this.pulso = setInterval(bate, 2500); bate(); const p = this.primeira; this.primeira = false; this.desperta?.(); this.aoLigar(!!p); setTimeout(() => { this.fresca = false; }, 4000); this.aoMudar(); }
  ouvir(m) {
    if (m.t === 'eco') return this.dizer({ t: 'oce', a: m.a, d: Date.now() });
    if (m.t === 'oce') { const v = Date.now() - m.a; this.atraso = v / 2; if (!(v > this.menor)) { this.menor = v; if (this.par && !this.oferece()) this.dif = m.d - (m.a + v / 2); } return; }
    this.aoOuvir(m);
  }
  oferece() { return !this.visto; } // a hora de quem oferece é a que vale
  caiu() { const era = this.ligado; this.derrubar(); if (era) { this.aoCair(); this.aoMudar(); } this.acordar(); }
  derrubar() { clearInterval(this.pulso); this.ligado = false; this.menor = undefined; const pc = this.pc; this.pc = null; this.canais = {}; try { pc?.close(); } catch { } }
  mandar(qual, u) { const x = this.canais?.[qual]; if (!this.ligado || !x) return Promise.resolve(false); return x.fila = x.fila.then(async () => { for (let i = 0; i === 0 || i < u.length; i += PEDACO) { if (x.c.readyState !== 'open') return false; if (x.c.bufferedAmount > 8e5) await new Promise(ok => { x.c.addEventListener('bufferedamountlow', ok, { once: true }); setTimeout(ok, 4000); }); const p = u.subarray(i, i + PEDACO), q = new Uint8Array(p.length + 1); q[0] = i + PEDACO >= u.length ? 1 : 0; q.set(p, 1); x.c.send(q); } return true; }).catch(() => false); }
  dizer(o) { return this.mandar('vivo', te.encode(JSON.stringify(o))); }
  async levar(o, blob) { const c = te.encode(JSON.stringify(o)), b = new Uint8Array(await blob.arrayBuffer()), u = new Uint8Array(4 + c.length + b.length); new DataView(u.buffer).setUint32(0, c.length); u.set(c, 4); u.set(b, 4 + c.length); return this.mandar('carga', u); }
}
