import { gravar, ler } from './banco.js';
import { Gravador } from './audio.js';
// Ponte com o app das lojas. Na web, nativo é nulo e nada disto entra.
const ios = window.webkit?.messageHandlers?.scopo, and = window.ScopoAndroid;
export const nativo = ios ? 'ios' : and ? 'android' : null;
const pend = new Map(); window.scopoResposta = (id, ok, v) => { const p = pend.get(id); pend.delete(id); p?.[ok ? 0 : 1](v); };
export const chamar = (acao, d = {}) => ios ? ios.postMessage({ acao, ...d }) : new Promise((ok, no) => { const id = crypto.randomUUID(); pend.set(id, [ok, no]); and.chamar(id, JSON.stringify({ acao, ...d })); });
const b64 = b => new Promise(ok => { const l = new FileReader(); l.onload = () => ok(l.result.split(',')[1] || ''); l.readAsDataURL(b); });
export async function entregar(fs) { const id = crypto.randomUUID(), nomes = []; for (const f of fs) { nomes.push(f.name); for (let i = 0; i === 0 || i < f.size; i += 3e6) await chamar('juntar', { id, nome: f.name, b64: await b64(f.slice(i, i + 3e6)) }); } await chamar('compartilhar', { id, nomes }); }
// Gravador do próprio sistema: segue com a tela bloqueada e com a câmera aberta. Uma parte por minuto.
export class GravadorNativo extends Gravador {
  constructor(m) { super(m); window.scopoAudio = e => { if (e === 'caiu' && this.ativo) { this.volta = true; this.pausar(); } if (e === 'voltou' && this.volta) { this.volta = false; this.iniciar(this.nota).catch(() => this.aoMudar('caiu')); } }; }
  async iniciar(nota) {
    this.nota = nota; this.base = nota.dur || 0; this.cheio = false; await chamar('permitir');
    const seg = this.novo(this.base); await chamar('gravar', { id: seg.id }); this.ini = performance.now(); this.ativo = true; this.seg = seg; this.agendar(); this.aoMudar('gravando');
  }
  novo(ini) { return { id: crypto.randomUUID(), ini, dur: 0, n: 0, tipo: 'audio/mp4', de: localStorage.getItem('scopo.eu') || undefined }; }
  agendar() { clearInterval(this.troca); this.troca = setInterval(() => this.trocar(), 60e3); }
  trocar() { return this.fio = (this.fio || Promise.resolve()).then(async () => { if (!this.ativo) return; const velho = this.seg, novo = this.novo(this.ms()); await chamar('gravar', { id: novo.id }); velho.dur = novo.ini - velho.ini; this.seg = novo; await this.recolher(velho); }).catch(() => this.semEspaco()); }
  // o que não coube fica na fila e é guardado na próxima vez
  async recolher(s) { this.partes = [...this.partes || [], [s, this.nota]]; while (this.partes.length) { await this.guardar(...this.partes[0]); this.partes.shift(); } }
  async guardar(s, nota) { const r = await fetch(new URL('../_gravacao/' + s.id + '.m4a', import.meta.url)); const b = await r.blob(); if (!b.size) return; await gravar('arquivos', new Blob([b], { type: 'audio/mp4' }), s.id + ':0'); s.n = 1; nota.audio.push(s); nota.audio.sort((a, b) => a.ini - b.ini); nota.dur = Math.max(nota.dur, s.ini + s.dur); await gravar('notas', nota); chamar('apagar', { id: s.id }); }
  async pausar() { clearInterval(this.troca); if (!this.ativo) return this.fio; await this.fio; const fim = this.ms(); this.base = fim; this.ativo = false; this.nota.dur = fim; this.aoMudar('pausado'); await chamar('parar'); const s = this.seg; s.dur = fim - s.ini; await this.recolher(s); await gravar('notas', this.nota); }
}
