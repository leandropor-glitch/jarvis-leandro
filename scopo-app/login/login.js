// Login do Scopo. Só confirma que o e-mail é da pessoa. Não recebe nota, foto, áudio nem transcrição.
// Guarda apenas impressões irreversíveis do e-mail e da senha: nem o dono do serviço consegue ler.
import { DurableObject } from 'cloudflare:workers';
const te = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', te.encode(t)));
const sorteio = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const seis = () => { let n; do n = crypto.getRandomValues(new Uint32Array(1))[0]; while (n >= 4294000000); return String(n % 1e6).padStart(6, '0'); };
const cifra = async (senha, sal) => hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode(sal), iterations: 100000 }, await crypto.subtle.importKey('raw', te.encode(senha), 'PBKDF2', false, ['deriveBits']), 256));
const igual = (a, b) => { if (!a || !b || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

export class Conta extends DurableObject {
  async codigo() {
    const s = this.ctx.storage, agora = Date.now(), env = ((await s.get('envios')) || []).filter(t => agora - t < 3600e3);
    if (env.length >= 5 || agora - (env.at(-1) || 0) < 45e3) return null;
    const c = seis(), sal = sorteio(8); await s.put({ envios: [...env, agora], cod: { h: await sha(sal + c), sal, ate: agora + 10 * 60e3, erros: 0 } }); return c;
  }
  async confirmar(c, senha) {
    const s = this.ctx.storage, k = await s.get('cod'); if (!k || Date.now() > k.ate || k.erros >= 5) return 'vencido';
    if (!igual(await sha(k.sal + c), k.h)) { k.erros++; await s.put('cod', k); return 'errado'; }
    const sal = sorteio(16); await s.put({ senha: { sal, h: await cifra(senha, sal) }, erros: [] }); await s.delete('cod'); return 'ok';
  }
  async entrar(senha) {
    const s = this.ctx.storage, erros = ((await s.get('erros')) || []).filter(t => Date.now() - t < 900e3); if (erros.length >= 8) return 'espere';
    const k = await s.get('senha'); const h = await cifra(senha, k?.sal || 'x'); if (k && igual(h, k.h)) { await s.delete('erros'); return 'ok'; }
    await s.put('erros', [...erros, Date.now()]); return 'errado';
  }
  async apagar(senha) { const r = await this.entrar(senha); if (r === 'ok') await this.ctx.storage.deleteAll(); return r; }
}
export class Freio extends DurableObject { async passa(max) { const s = this.ctx.storage, v = ((await s.get('v')) || []).filter(t => Date.now() - t < 3600e3); if (v.length >= max) return false; await s.put('v', [...v, Date.now()]); await s.setAlarm(Date.now() + 3600e3); return true; } async alarm() { await this.ctx.storage.deleteAll(); } }

const ORIGENS = ['https://leandropor-glitch.github.io', 'scopo://localhost', 'https://appassets.androidplatform.net'];
const carta = c => ({ subject: `${c} é o seu código do Scopo`, text: `Seu código do Scopo é ${c}.\n\nEle vale por 10 minutos. Se não foi você que pediu, ignore este e-mail.`, html: `<div style="font:16px/1.5 sans-serif;color:#222"><p>Seu código do Scopo:</p><p style="font-size:34px;font-weight:600;letter-spacing:6px;margin:8px 0">${c}</p><p>Ele vale por 10 minutos. Se não foi você que pediu, ignore este e-mail.</p></div>` });
export default {
  async fetch(r, env) {
    const o = r.headers.get('Origin') || '', cab = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin', 'Cross-Origin-Resource-Policy': 'cross-origin', ...(ORIGENS.includes(o) ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'POST' } : {}) }, diz = (s, e) => new Response(JSON.stringify(e), { status: s, headers: cab });
    if (r.method === 'OPTIONS') return new Response(null, { status: 204, headers: cab }); if (r.method !== 'POST' || !ORIGENS.includes(o)) return diz(404, { erro: 'nada aqui' });
    let d; try { const t = await r.text(); if (t.length > 2000) throw 0; d = JSON.parse(t); } catch { return diz(400, { erro: 'pedido inválido' }); }
    const email = String(d.email || '').trim().toLowerCase(), senha = String(d.senha || ''); if (!/^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) return diz(400, { erro: 'e-mail inválido' });
    const ip = r.headers.get('CF-Connecting-IP') || '-', rota = new URL(r.url).pathname; if (!await env.FREIO.get(env.FREIO.idFromName(await sha(ip))).passa(40)) return diz(429, { erro: 'muitas tentativas' });
    const c = env.CONTA.get(env.CONTA.idFromName(await sha('scopo|' + email)));
    if (rota === '/codigo') { const n = await c.codigo(); if (!n) return diz(429, { erro: 'espere um pouco' }); try { await env.CORREIO.send({ to: email, from: { email: 'scopo@uservinci.com', name: 'Scopo' }, ...carta(n) }); } catch { return diz(502, { erro: 'o e-mail não saiu' }); } return diz(200, { ok: true }); }
    if (senha.length < 8 || senha.length > 200) return diz(400, { erro: 'senha curta' });
    const v = rota === '/confirmar' ? await c.confirmar(String(d.codigo || ''), senha) : rota === '/entrar' ? await c.entrar(senha) : rota === '/apagar' ? await c.apagar(senha) : null;
    return v === null ? diz(404, { erro: 'nada aqui' }) : diz(v === 'ok' ? 200 : v === 'espere' ? 429 : 401, v === 'ok' ? { ok: true } : { erro: v });
  }
};
