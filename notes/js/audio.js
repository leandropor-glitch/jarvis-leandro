import { gravar, ler } from './banco.js';
// Gravador persistente: grava em partes no aparelho a cada 3 s e troca de arquivo a cada 5 min,
// para uma reunião longa não se perder nem estourar a memória.
const PARTE = 5 * 60e3;
const tipo = () => ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(t => window.MediaRecorder?.isTypeSupported(t)) || '';
export class Gravador {
  constructor(aoMudar) { this.aoMudar = aoMudar; this.ativo = false; this.base = 0; }
  ms() { return this.base + (this.ativo ? performance.now() - this.ini : 0); }
  // reunião online: o som que sai no computador (guia ou tela que a pessoa escolher). A imagem é descartada.
  async escolherReuniao() {
    this.largarReuniao(); const f = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 1 }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: false }, systemAudio: 'include', windowAudio: 'system', monitorTypeSurfaces: 'include', selfBrowserSurface: 'exclude', surfaceSwitching: 'include' });
    f.getVideoTracks().forEach(t => t.enabled = false); if (!f.getAudioTracks().length) { f.getTracks().forEach(t => t.stop()); return false; }
    this.tela = f; const cai = () => { if (this.tela !== f) return; this.largarReuniao(); if (this.ativo) this.aoMudar('semreuniao'); }; f.getTracks().forEach(t => t.onended = cai); return true;
  }
  largarReuniao() { const f = this.tela; this.tela = null; f?.getTracks().forEach(t => { t.onended = null; t.stop(); }); }
  async microfone() {
    let mic; try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: !!this.tela, noiseSuppression: true, autoGainControl: true } }); } catch (e) { if (!this.tela) throw e; this.aoMudar('semmic'); }
    this.mic = mic; this.mesa?.close().catch(() => { }); this.mesa = null;
    // se o sistema derrubar o microfone (ligação, outro app), retoma sozinho
    if (mic) mic.getAudioTracks()[0].onended = () => { if (this.ativo) this.retomar(); };
    if (!this.tela) { this.fluxo = mic; return; }
    const c = this.mesa = new AudioContext(), d = c.createMediaStreamDestination(); d.channelCount = 1; for (const f of [mic, new MediaStream(this.tela.getAudioTracks())]) if (f) c.createMediaStreamSource(f).connect(d); if (c.state !== 'running') await c.resume(); this.fluxo = d.stream;
  }
  async retomar() {
    try { this.fecharParte(); await this.microfone(); if (!this.ativo) { this.soltar(); return; } this.abrirParte(); }
    catch { this.base = this.ms(); this.ativo = false; this.aoMudar('caiu'); }
  }
  async iniciar(nota) {
    this.nota = nota; this.base = nota.dur || 0; this.cheio = false;
    await this.microfone(); this.ini = performance.now(); this.ativo = true; this.abrirParte();
    try { this.trava = await navigator.wakeLock?.request('screen'); } catch { }
    this.aoMudar('gravando');
  }
  // disco cheio: para e avisa, em vez de seguir gravando no vazio
  semEspaco() { if (!this.ativo || this.cheio) return; this.cheio = true; this.pausar().catch(() => { }); this.aoMudar('cheio'); }
  abrirParte() {
    const seg = { id: crypto.randomUUID(), ini: this.ms(), dur: 0, n: 0, tipo: tipo(), de: localStorage.getItem('scopo.eu') || undefined }; this.nota.audio.push(seg);
    const mr = new MediaRecorder(this.fluxo, { mimeType: seg.tipo || undefined, audioBitsPerSecond: 48000 });
    seg.tipo = mr.mimeType || seg.tipo; let fila = Promise.resolve();
    mr.ondataavailable = e => { if (e.data.size) { const k = `${seg.id}:${seg.n++}`; fila = fila.then(() => gravar('arquivos', e.data, k)).then(() => gravar('notas', this.nota)).catch(() => this.semEspaco()); } if (mr.state !== 'inactive') seg.dur = this.ms() - seg.ini; this.nota.dur = this.ms(); };
    mr.fim = new Promise(ok => mr.onstop = () => fila.then(ok, ok));
    mr.start(3000); this.mr = mr; this.seg = seg;
    this.troca = setTimeout(() => { if (this.ativo) { const v = this.fecharParte(); this.abrirParte(); return v; } }, PARTE);
  }
  fecharParte() { clearTimeout(this.troca); const mr = this.mr; if (!mr) return; this.seg.dur = this.ms() - this.seg.ini; if (mr.state !== 'inactive') mr.stop(); this.mr = null; return this.ultima = mr.fim; }
  soltar() { for (const f of [this.fluxo, this.mic]) f?.getTracks().forEach(t => { t.onended = null; t.stop(); }); this.fluxo = this.mic = null; this.mesa?.close().catch(() => { }); this.mesa = null; this.trava?.release?.().catch(() => { }); this.trava = null; }
  async pausar() { if (!this.ativo) { await this.ultima; return; } const f = this.fecharParte(); this.base = this.ms(); this.ativo = false; this.nota.dur = this.base; this.soltar(); this.aoMudar('pausado'); await f; await gravar('notas', this.nota); }
}
export async function blobDe(seg) {
  if (seg.arquivo) return ler('arquivos', seg.arquivo);
  const ps = []; for (let i = 0; i < seg.n; i++) { const b = await ler('arquivos', `${seg.id}:${i}`); if (b) ps.push(b); }
  return new Blob(ps, { type: seg.tipo.split(';')[0] });
}
export async function pcm16k(blob) {
  const ctx = new OfflineAudioContext(1, 1, 16000), b = await ctx.decodeAudioData(await blob.arrayBuffer());
  if (b.numberOfChannels === 1) return b.getChannelData(0).slice();
  const a = b.getChannelData(0).slice(), c = b.getChannelData(1); for (let i = 0; i < a.length; i++) a[i] = (a[i] + c[i]) / 2; return a;
}
// Toca a reunião inteira como se fosse um arquivo só.
export class Tocador {
  constructor(nota) { this.n = nota; this.a = new Audio(); this.a.onended = () => { const s = this.n.audio[this.i + 1]; if (s) this.tocar(s.ini / 1000); else this.aoParar?.(); }; }
  async tocar(seg, ate) {
    const ms = seg * 1000; let i = this.n.audio.findIndex(s => ms >= s.ini && ms < s.ini + s.dur); if (i < 0) i = 0;
    const s = this.n.audio[i]; if (!s) return; if (this.i !== i) { if (this.url) URL.revokeObjectURL(this.url); this.url = URL.createObjectURL(await blobDe(s)); this.a.src = this.url; this.i = i; }
    const t = Math.max(0, (ms - s.ini) / 1000); if (this.a.readyState < 1) await new Promise(r => { this.a.onloadedmetadata = r; this.a.onerror = r; });
    this.a.currentTime = t; clearTimeout(this.t); await this.a.play().catch(() => { }); if (ate) this.t = setTimeout(() => this.parar(), (ate - seg) * 1000);
  }
  pos() { return (this.n.audio[this.i]?.ini || 0) / 1000 + this.a.currentTime; }
  parar() { this.a.pause(); clearTimeout(this.t); this.aoParar?.(); }
}
