// Login do Scopo. A pessoa manda um e-mail para scopo@uservinci.com e recebe de volta 6 dígitos aleatórios.
// Aqui não chega nota, foto, áudio nem transcrição. Do e-mail e da senha só ficam impressões irreversíveis;
// a senha já sai embaralhada do aparelho. Nem o dono do serviço consegue ler.
const te = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', te.encode(t)));
const sorteio = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const seis = () => { let n; do n = crypto.getRandomValues(new Uint32Array(1))[0]; while (n >= 4294000000); return String(n % 1e6).padStart(6, '0'); };
const igual = (a, b) => { if (!a || !b || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const quem = email => sha('scopo|' + email.trim().toLowerCase());
let pronto; const banco = env => pronto ||= env.BANCO.batch([
  env.BANCO.prepare('CREATE TABLE IF NOT EXISTS conta (id TEXT PRIMARY KEY, envio INTEGER DEFAULT 0, envios INTEGER DEFAULT 0, janela INTEGER DEFAULT 0, cod TEXT, csal TEXT, cate INTEGER DEFAULT 0, cerros INTEGER DEFAULT 0, sen TEXT, ssal TEXT, erros INTEGER DEFAULT 0, eate INTEGER DEFAULT 0)'),
  env.BANCO.prepare('CREATE TABLE IF NOT EXISTS freio (id TEXT PRIMARY KEY, n INTEGER, ate INTEGER)'),
]).catch(e => { pronto = null; throw e; });
const um = (env, q, ...v) => env.BANCO.prepare(q).bind(...v).first();

async function cabecalho(raw) { // só o começo do e-mail; o corpo não é lido
  const r = raw.getReader(), d = new TextDecoder(); let t = ''; while (t.length < 65536 && !/\r?\n\r?\n/.test(t)) { const { done, value } = await r.read(); if (done) break; t += d.decode(value, { stream: true }); } r.cancel().catch(() => { });
  return t.split(/\r?\n\r?\n/)[0].replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/).map(l => { const i = l.indexOf(':'); return [l.slice(0, i).trim().toLowerCase(), l.slice(i + 1).trim()]; });
}
const carta = c => ({
  subject: 'Seu código do Scopo',
  text: `Boas-vindas ao Scopo!\n\nSeu código de confirmação é: ${c}\n\nEle vale por 15 minutos. Não repasse a ninguém. Nós nunca pedimos esse código.\n\nVolte ao aplicativo, digite o código e crie a sua senha. Suas notas, fotos e gravações ficam só no seu aparelho.\n\nSe não foi você que pediu, ignore este e-mail.\n\nScopo`,
  html: `<div style="font:16px/1.55 -apple-system,Segoe UI,Roboto,sans-serif;color:#222;max-width:460px"><p style="font-size:20px;font-weight:600;margin:0 0 12px">Boas-vindas ao Scopo!</p><p style="margin:0">Seu código de confirmação é:</p><p style="font-size:36px;font-weight:600;letter-spacing:7px;margin:8px 0 14px">${c}</p><p>Ele vale por 15 minutos. <b>Não repasse a ninguém.</b> Nós nunca pedimos esse código.</p><p>Volte ao aplicativo, digite o código e crie a sua senha. Suas notas, fotos e gravações ficam só no seu aparelho.</p><p style="color:#777">Se não foi você que pediu, ignore este e-mail.</p></div>`,
});
const ORIGENS = ['https://leandropor-glitch.github.io', 'scopo://localhost', 'https://appassets.androidplatform.net'];

export default {
  // chegou e-mail: sorteia o número e responde
  async email(m, env) {
    const cab = await cabecalho(m.raw), pega = n => cab.find(c => c[0] === n)?.[1] || '';
    const de = (pega('from').match(/<([^<>]+)>\s*$/)?.[1] || pega('from')).trim().toLowerCase(), env0 = m.from.trim().toLowerCase();
    if (/^(mailer-daemon|postmaster|no-?reply)/.test(env0) || !env0 || (pega('auto-submitted') || 'no').toLowerCase() !== 'no' || /bulk|junk|list/i.test(pega('precedence'))) return;
    const prova = pega('authentication-results'); if (!/^mx\.cloudflare\.net\s*;/i.test(prova) || !/;\s*dmarc=pass\b/i.test(prova) || de !== env0) return m.setReject('Nao foi possivel confirmar que este e-mail e seu. Tente de outro endereco.');
    await banco(env); const id = await quem(de), t = Date.now(), c = seis(), sal = sorteio(8);
    const ok = await um(env, `INSERT INTO conta (id, envio, envios, janela, cod, csal, cate, cerros) VALUES (?1, ?2, 1, ?2, ?3, ?4, ?5, 0) ON CONFLICT(id) DO UPDATE SET envio = ?2, envios = CASE WHEN ?2 - janela > 3600000 THEN 1 ELSE envios + 1 END, janela = CASE WHEN ?2 - janela > 3600000 THEN ?2 ELSE janela END, cod = ?3, csal = ?4, cate = ?5, cerros = 0 WHERE ?2 - envio > 20000 AND (?2 - janela > 3600000 OR envios < 6) RETURNING id`, id, t, await sha(sal + c), sal, t + 900e3);
    if (ok) await m.reply({ from: { email: m.to, name: 'Scopo' }, ...carta(c) });
  },
  // o aplicativo confere o código, cria a senha e entra
  async fetch(r, env) {
    const o = r.headers.get('Origin') || '', cab = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin', ...(ORIGENS.includes(o) ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400' } : {}) }, diz = (s, e) => new Response(JSON.stringify(e), { status: s, headers: cab }), nao = (s, e) => diz(s, { erro: e });
    if (r.method === 'OPTIONS') return new Response(null, { status: 204, headers: cab }); if (r.method !== 'POST' || !ORIGENS.includes(o)) return nao(404, 'nada');
    let d; try { const t = await r.text(); if (t.length > 1500) throw 0; d = JSON.parse(t); } catch { return nao(400, 'pedido'); }
    const email = String(d.email || '').trim().toLowerCase(), chave = String(d.chave || ''), rota = new URL(r.url).pathname, t = Date.now();
    if (!/^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) return nao(400, 'email'); if (!/^[0-9a-f]{64}$/.test(chave)) return nao(400, 'pedido');
    await banco(env); const ip = await sha('ip|' + (r.headers.get('CF-Connecting-IP') || '-'));
    const f = await um(env, 'INSERT INTO freio (id, n, ate) VALUES (?1, 1, ?2) ON CONFLICT(id) DO UPDATE SET n = CASE WHEN ate < ?3 THEN 1 ELSE n + 1 END, ate = CASE WHEN ate < ?3 THEN ?2 ELSE ate END RETURNING n', ip, t + 3600e3, t); if (f.n > 60) return nao(429, 'espere');
    const id = await quem(email);
    if (rota === '/criar') {
      // conta a tentativa antes de conferir, para ninguém testar códigos em paralelo
      const k = await um(env, 'UPDATE conta SET cerros = cerros + 1 WHERE id = ?1 AND cate > ?2 AND cerros < 5 AND cod IS NOT NULL RETURNING cod, csal', id, t); if (!k) return nao(401, 'vencido');
      if (!igual(await sha(k.csal + String(d.codigo || '')), k.cod)) return nao(401, 'codigo');
      const sal = sorteio(16), u = await um(env, 'UPDATE conta SET sen = ?2, ssal = ?3, cod = NULL, erros = 0 WHERE id = ?1 AND cod = ?4 RETURNING id', id, await sha(sal + chave), sal, k.cod); return u ? diz(200, { ok: true }) : nao(401, 'vencido');
    }
    if (rota === '/entrar' || rota === '/apagar') {
      const k = await um(env, 'UPDATE conta SET erros = CASE WHEN eate < ?2 THEN 1 ELSE erros + 1 END, eate = CASE WHEN eate < ?2 THEN ?3 ELSE eate END WHERE id = ?1 AND sen IS NOT NULL AND (eate < ?2 OR erros < 10) RETURNING sen, ssal', id, t, t + 900e3);
      if (!k || !igual(await sha(k.ssal + chave), k.sen)) return nao(401, 'senha');
      await env.BANCO.prepare(rota === '/apagar' ? 'DELETE FROM conta WHERE id = ?1' : 'UPDATE conta SET erros = 0 WHERE id = ?1').bind(id).run(); return diz(200, { ok: true });
    }
    return nao(404, 'nada');
  },
};
