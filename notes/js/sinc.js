// A mesma nota em dois aparelhos: cada lado manda só o que mudou desde o último acerto e aplica o que chega.
// Rabiscos e anexos são conjuntos (juntam sem conflito); textos e campos valem pelo mais recente.
const imp = new WeakMap();
const hash = s => { let a = 0xdeadbeef ^ s.length, b = 0x41c6ce57 ^ s.length; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
const limpo = ({ b, ...t }) => t; // os limites são conta de cada tela
const chave = t => { let k = imp.get(t); if (!k) imp.set(t, k = hash(JSON.stringify(limpo(t)))); return k; };
const CAMPOS = ['criada', 'titulo', 'nome', 'local', 'papel', 'fonte', 'estado', 'faz', 'erro', 'falas', 'vozes', 'resumo', 'resumoEditado', 'validada', 'resumoValidado', 'fundo'];
const imagem = v => hash(JSON.stringify(v ?? null)), vazio = imagem(null), textoDe = p => [p.texto || '', p.tl || {}], semTexto = imagem(['', {}]);
const pagBase = () => ({ t: new Set(), m: new Set(), x: [semTexto, 0] });

export const novaBase = () => ({ c: {}, p: [], a: {} });
export const abrirBase = s => s ? { c: s.c, a: s.a, p: s.p.map(q => ({ t: new Set(q.t), m: new Set(q.m), x: q.x })) } : novaBase();
export const fecharBase = b => ({ c: b.c, a: b.a, p: b.p.map(q => ({ t: [...q.t], m: [...q.m], x: q.x })) });

export function diferenca(n, base, agora) {
  const op = { c: {}, p: {}, a: [] }; let tem = false;
  for (const k of CAMPOS) if (imagem(n[k]) !== (base.c[k]?.[0] || vazio)) { op.c[k] = [n[k] ?? null, agora]; tem = true; }
  n.paginas.forEach((p, i) => {
    const q = base.p[i] || pagBase(), d = {}, conj = (xs, b, mais, menos) => { const ks = new Set(xs.map(chave)), novos = xs.filter(t => !b.has(chave(t))), fora = [...b].filter(k => !ks.has(k)); if (novos.length) d[mais] = novos.map(limpo); if (fora.length) d[menos] = fora; };
    conj(p.tracos, q.t, 'mais', 'menos'); conj(p.midias, q.m, 'mm', 'mn'); const x = textoDe(p); if (imagem(x) !== q.x[0]) d.x = [...x, agora];
    if (Object.keys(d).length) { op.p[i] = d; tem = true; }
  });
  for (const s of n.audio) if (imagem(s) !== base.a[s.id]) { op.a.push({ ...s }); tem = true; }
  return tem ? op : null;
}
// o acerto anda igual dos dois lados: em quem mandou, quando o outro confirma; em quem recebeu, na hora
export function acertar(base, op) {
  for (const [k, [v, ts]] of Object.entries(op.c)) if (!(base.c[k]?.[1] > ts)) base.c[k] = [imagem(v), ts];
  for (const [i, d] of Object.entries(op.p)) { while (base.p.length <= i) base.p.push(pagBase()); const q = base.p[i]; d.mais?.forEach(t => q.t.add(chave(t))); d.menos?.forEach(k => q.t.delete(k)); d.mm?.forEach(t => q.m.add(chave(t))); d.mn?.forEach(k => q.m.delete(k)); if (d.x && !(q.x[1] > d.x[2])) q.x = [imagem([d.x[0], d.x[1]]), d.x[2]]; }
  for (const s of op.a) base.a[s.id] = imagem(s);
}
// junta um pacote a uma lista de rabiscos sem mexer nos que já estavam
export function juntar(lista, mais, menos, sabia) {
  const fora = new Set(menos || []), tem = new Set(lista.map(chave)), novos = (mais || []).filter(t => { const k = chave(t); return !tem.has(k) && !sabia?.has(k); });
  if (!novos.length && !(fora.size && lista.some(t => fora.has(chave(t))))) return lista; return [...(fora.size ? lista.filter(t => !fora.has(chave(t))) : lista), ...novos];
}
export function aplicar(n, op, base) {
  const r = { pags: new Map(), campos: new Set(), audio: false };
  for (const [k, [v, ts]] of Object.entries(op.c)) { const b = base.c[k]; if (b?.[1] > ts || imagem(n[k]) === imagem(v)) continue; if (imagem(n[k]) !== (b?.[0] || vazio) && b) continue; n[k] = v ?? undefined; r.campos.add(k); } // mudou aqui também: fica a daqui, que segue no próximo pacote
  for (const [i, d] of Object.entries(op.p)) {
    while (n.paginas.length <= i) n.paginas.push({ tracos: [], texto: '', tl: {}, midias: [] }); const p = n.paginas[i], q = base.p[i] || pagBase(), m = {};
    const t = juntar(p.tracos, d.mais, d.menos, q.t); if (t !== p.tracos) { m.antes = p.tracos; p.tracos = t; m.sabia = q.t.size ? new Set(q.t) : null; m.d = d; } const f = juntar(p.midias, d.mm, d.mn, q.m); if (f !== p.midias) { p.midias = f; m.midias = true; }
    if (d.x && !(q.x[1] > d.x[2])) { const eu = imagem(textoDe(p)); if (eu !== imagem([d.x[0], d.x[1]]) && eu === q.x[0]) { p.texto = d.x[0]; p.tl = d.x[1]; m.texto = true; } }
    if (Object.keys(m).length) r.pags.set(+i, m);
  }
  for (const s of op.a) { const a = n.audio.find(q => q.id === s.id); if (!a) { n.audio.push({ ...s }); r.audio = true; } else if (s.n > a.n || s.dur > a.dur) { Object.assign(a, s); r.audio = true; } }
  if (r.audio) { n.audio.sort((a, b) => a.ini - b.ini); n.dur = Math.max(n.dur || 0, ...n.audio.map(s => s.ini + s.dur)); }
  acertar(base, op); return r;
}
// o que a nota precisa ter guardado no aparelho: fotos, anexos e pedaços do áudio
// o áudio que este aparelho gravou nunca vem do outro
export const pecas = (n, eu) => [...n.paginas.flatMap(p => p.midias.map(m => m.arq)), ...n.audio.filter(s => s.de && s.de !== eu).flatMap(s => s.arquivo ? [s.arquivo] : Array.from({ length: s.n }, (_, i) => `${s.id}:${i}`))].filter(Boolean);
