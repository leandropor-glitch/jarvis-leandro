// IA leve de leitura da reunião: roda inteira no aparelho, sem rede.
// Entrada: falas [{s,e,texto,v}], vozes {id:{nome,eu}}, notas [{rt,texto}]
const VAZIAS = new Set(('a o e é de da do das dos em no na nos nas um uma uns umas para pra pro por com sem que se não nao sim mais mas ou como eu você vocês voce ele ela eles elas nós nos a gente meu minha seu sua isso isto esse essa este esta aquele aquela aquilo aí ai lá la aqui ali então entao já ja só so muito bem também tambem quando onde porque porquê qual quais quem ser está estar foi era tem ter vai vou vamos fazer faz pode poder tudo todo toda todos todas até ate né ne tá ta ok bom boa dia tarde noite assim agora depois antes ao à às aos coisa coisas acho gente me te lhe sobre entre cada sendo são sao há ha tipo aqui olha certo beleza claro obrigado obrigada vou ficar fica seria quero quer precisa preciso ainda outro outra dar vem ver falar disse nossa nosso pelo pela pelos pelas estou estamos temos tenho mandar mando').split(' '));
const DIA = '(?:segunda|ter[çc]a|quarta|quinta|sexta)(?:-feira| feira)?|s[áa]bado|domingo';
const MES = 'janeiro|fevereiro|mar[çc]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro';
const NUM = 'primeiro|um|dois|tr[êe]s|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|quinze|vinte|trinta';
const QUANDO = new RegExp(`(?:^|[^\\p{L}])((?:at[ée] |na |no |nesta |pr[óo]xim[oa] )*(?:${DIA})(?: que vem)?|depois de amanh[ãa]|amanh[ãa](?: cedo| de manh[ãa]| [àa] tarde)?|hoje(?: ainda)?|(?:semana|m[êe]s) que vem|pr[óo]xim[oa] (?:semana|m[êe]s)|fim d[eo] m[êe]s|dia (?:\\d{1,2}|${NUM})(?: de (?:${MES})|\\/\\d{1,2})?|[àa]s? (?:\\d{1,2}|${NUM})(?:[:h]\\d{0,2}| horas?)?(?: e meia)?(?: da (?:manh[ãa]|tarde|noite))?|em (?:\\d+|${NUM}|uma|duas) (?:dias?|semanas?|m[êe]s(?:es)?))(?![\\p{L}])`, 'giu');
const VERBO = 'mand|envi|pass|entreg|faz|fa[çc]|prepar|confirm|retorn|lig|respond|apresent|mont|revis|orç|or[çc]|cheg|marc|agend|separ|verific|v[êe]j|ver|consult|fech|pag|resolv|traz|trag|lev|desenh|projet|calcul|pesquis|conversar|falar|instal|vou at|visit|assin|libera|atualiz';
const PROMESSA = [
  new RegExp(`\\b(?:eu |a gente |n[óo]s )?(?:j[áa] )?(?:te |lhe |vos )?(?:vou|vamos|vai ser eu que vou)\\s+(?:te |lhe |j[áa] |a[íi] |s[óo] )*(?:${VERBO})\\p{L}*`, 'iu'),
  new RegExp(`\\b(?:eu |a gente )(?:j[áa] |te |lhe |depois |mesmo )*(?:mando|manda|envio|envia|passo|passa|entrego|entrega|fa[çc]o|faz|preparo|confirmo|confirma|retorno|retorna|ligo|respondo|apresento|monto|monta|reviso|marco|verifico|vejo|consulto|trago|levo|desenho|calculo|pesquiso|resolvo|atualizo)\\b`, 'iu'),
  new RegExp(`\\b(?:te|lhe) (?:mando|envio|passo|entrego|aviso|ligo|retorno|respondo|confirmo|apresento)\\b`, 'iu'),
  /\b(?:pode deixar|deixa comigo|fico (?:de|respons[áa]vel)|ficamos de|fica (?:por|comigo)|me comprometo|prometo|garanto que)/iu,
];
const PEDIDO = /\b(?:voc[êe]s?|tu) (?:me |nos |pode(?:m)? |consegue(?:m)? |precisa(?:m)? |poderia(?:m)? |fica(?:m)? de )+(?:me |nos )?(?:mand|envi|pass|entreg|confirm|retorn|lig|prepar|apresent|traz|mostr|faz)\p{L}*/iu;
const TIPOS = {
  decisoes: /\b(?:fechado|combinado|decidi(?:do|mos)?|vamos (?:de|com|fazer|fechar|seguir)|fica assim|est[áa] aprovado|aprovad[oa]|aprovo|definid[oa]|definimos|bate(?:mos)? o martelo)\b/iu,
  necessidades: /\b(?:preciso|precisamos|precisa|quero|queremos|queria|gostaria|necess[áa]rio|importante|fundamental|n[ãa]o pode|tem que|faço questão|prioridade)\b/iu,
  valores: /(?:R\$ ?[\d.,]+|\b[\d.,]+ ?(?:mil|reais|milh(?:ão|ao|ões|oes)|por cento|%|metros|m²)|\b(?:or[çc]amento|pre[çc]o|custo|desconto|parcel\p{L}+|entrada de)\b)/iu,
  duvidas: /\?|\b(?:n[ãa]o sei|tenho d[úu]vida|preciso (?:ver|confirmar|pensar)|depende)\b/iu,
};
const PERFIL = {
  objetividade: { r: /\b(?:direto|objetivo|r[áa]pido|resumindo|na pr[áa]tica|prazo|quanto custa|quando|resultado|fechado|resolve[r]?)\b/giu, t: 'Vai direto ao ponto e cobra prazo, preço ou resultado' },
  detalhe: { r: /\b(?:detalhe\p{L}*|exatamente|medida\p{L}*|espec[íi]fic\p{L}*|planta|t[ée]cnic\p{L}*|norma|certeza|conferir|documento\p{L}*)\b/giu, t: 'Dá peso a detalhe técnico, medida e documentação' },
  relacao: { r: /\b(?:confian[çc]a|confio|parceria|parceiro|obrigad[oa]|adorei|gostei|fam[íi]lia|juntos|prazer|amigo|indica[çc]\p{L}*)\b/giu, t: 'Constrói a conversa pela relação e pela confiança' },
  cautela: { r: /\b(?:acho|talvez|depende|preocup\p{L}*|medo|risco|receio|n[ãa]o sei|cuidado|problema|garantia|ser[áa] que|pensar)\b/giu, t: 'Mostra cautela: levanta risco, dúvida ou pede garantia antes de avançar' },
  inovacao: { r: /\b(?:moderno|tecnologia|novo|nova|diferente|intelig\p{L}*|ideia|imagin\p{L}*|design|est[ée]tica|bonit[oa])\b/giu, t: 'Se anima com ideia nova, tecnologia e estética' },
  comando: { r: /\b(?:quero|tem que|decido|decidi|exijo|preciso que|fa[çc]a|mande|n[ãa]o aceito|do meu jeito|quem decide)\b/giu, t: 'Conduz: diz o que quer e espera execução' },
};
const palavras = t => (t.toLowerCase().match(/[\p{L}\d]+/gu) || []);
const limpa = t => { t = t.trim().replace(/\s+/g, ' '); return t ? t[0].toUpperCase() + t.slice(1) : t; };
export const quando = t => [...t.matchAll(QUANDO)].map(m => m[1].trim()).filter((x, i, a) => a.indexOf(x) === i);

export function frases(falas) {
  const out = [];
  for (const f of falas) {
    const ps = f.texto.match(/[^.!?…]+[.!?…]*/g) || []; const n = f.texto.length || 1; let c = 0;
    for (const p of ps) { const s = f.s + (f.e - f.s) * c / n; c += p.length; if (palavras(p).length) { const a = out[out.length - 1]; if (a && a.v === f.v && !/[.!?…]\s*$/.test(a.t) && s - a.s < 20) a.t += ' ' + p.trim(); else out.push({ s, v: f.v, t: p.trim() }); } }
  }
  return out.map(x => ({ ...x, t: limpa(x.t) }));
}
export function sugerirNomes(falas) {
  const r = {};
  const NAO = new Set('Eu Você Então Não Sim Bom Boa Muito Da De Do O A Para Que Aqui Gente'.split(' '));
  for (const f of falas) {
    const m = f.texto.match(/(?:meu nome é|me chamo|eu sou (?:o|a)|aqui é (?:o|a)|quem fala é (?:o|a))\s+(\p{Lu}\p{L}+(?: \p{Lu}\p{L}+)?)/iu);
    if (m && /^\p{Lu}/u.test(m[1]) && !NAO.has(m[1].split(' ')[0]) && !r[f.v]) r[f.v] = m[1].split(' ').filter(w => /^\p{Lu}/u.test(w)).join(' ');
  }
  return r;
}
export function analisar({ falas, vozes, notas = [] }) {
  const F = frases(falas), nome = v => vozes[v]?.nome || 'Voz', eu = v => !!vozes[v]?.eu;
  const temEu = Object.values(vozes).some(v => v.eu);
  const freq = {}; for (const f of F) for (const w of new Set(palavras(f.t))) if (w.length > 3 && !VAZIAS.has(w)) freq[w] = (freq[w] || 0) + 1;
  const temas = Object.entries(freq).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 7).map(x => x[0]);
  const item = f => ({ s: f.s, v: f.v, quem: nome(f.v), texto: f.t, quando: quando(f.t) });
  const ehPromessa = t => !/\?\s*$/.test(t) && !/\bn[ãa]o (?:te )?(?:vou|vamos)\b/iu.test(t) && PROMESSA.some(r => r.test(t));
  const prom = F.filter(f => ehPromessa(f.t)), ped = F.filter(f => PEDIDO.test(f.t) && !ehPromessa(f.t));
  const devo = [...prom.filter(f => eu(f.v)), ...(temEu ? ped.filter(f => !eu(f.v)) : [])].sort((a, b) => a.s - b.s).map(item);
  const devem = [...prom.filter(f => !eu(f.v)), ...ped.filter(f => eu(f.v))].sort((a, b) => a.s - b.s).map(item);
  const agendado = F.filter(f => quando(f.t).length && (ehPromessa(f.t) || /\b(?:marc|agend|reuni|visit|encontr|entreg|prazo|combinad|apresent|come[çc]|volt|fica para|at[ée])/iu.test(f.t))).map(item);
  const pega = (r, n) => F.filter(f => r.test(f.t) && palavras(f.t).length > 3).slice(0, n).map(item);
  const entendi = { decisoes: pega(TIPOS.decisoes, 6), necessidades: pega(TIPOS.necessidades, 6), valores: pega(TIPOS.valores, 6), duvidas: pega(TIPOS.duvidas, 6) };
  const pont = F.map((f, i) => {
    const p = palavras(f.t); if (p.length < 5) return { i, n: 0 };
    let n = p.reduce((s, w) => s + (freq[w] > 1 ? Math.log2(freq[w] + 1) : 0), 0) / Math.sqrt(p.length);
    if (TIPOS.decisoes.test(f.t)) n += 2.2; if (TIPOS.valores.test(f.t)) n += 1.4; if (TIPOS.necessidades.test(f.t)) n += 1.2;
    if (ehPromessa(f.t)) n += 1.2; if (quando(f.t).length) n += .8; if (/\?\s*$/.test(f.t)) n -= 1;
    if (notas.some(a => a.rt != null && Math.abs(a.rt / 1000 - f.s) < 12)) n += 1.3; // o que foi anotado na hora pesa mais
    return { i, n };
  });
  const k = Math.max(5, Math.min(9, Math.round(F.length * .16)));
  const resumo = pont.filter(x => x.n > 0).sort((a, b) => b.n - a.n).slice(0, k).sort((a, b) => a.i - b.i).map(x => item(F[x.i]));
  const total = falas.reduce((s, f) => s + f.e - f.s, 0) || 1;
  const participantes = Object.entries(vozes).map(([v, o]) => { const fs = falas.filter(f => f.v === v), t = fs.reduce((s, f) => s + f.e - f.s, 0); return { v, nome: o.nome, eu: !!o.eu, tempo: t, parte: Math.round(t / total * 100), falas: fs.length }; }).filter(p => p.falas).sort((a, b) => b.tempo - a.tempo);
  const perfis = participantes.filter(p => !p.eu).map(p => {
    const mf = F.filter(f => f.v === p.v && !/(?:meu nome é|me chamo|eu sou (?:o|a) |aqui é (?:o|a) )/iu.test(f.t)), pal = mf.reduce((s, f) => s + palavras(f.t).length, 0) || 1;
    const tr = Object.entries(PERFIL).map(([id, { r, t }]) => {
      let n = 0, prova = null; for (const f of mf) { const c = (f.t.match(r) || []).length; n += c; if (c && !prova && palavras(f.t).length > 3) prova = { s: f.s, texto: f.t }; } return { id, t, n, taxa: n / pal * 100, prova };
    }).filter(x => x.n && x.prova).sort((a, b) => b.n - a.n).slice(0, 3);
    const perg = mf.filter(f => /\?\s*$/.test(f.t)).length;
    const ritmo = [p.parte >= 55 ? 'Ocupou a maior parte da conversa' : p.parte <= 20 ? 'Falou pouco' : 'Dividiu a conversa', perg > mf.length * .25 ? 'pergunta bastante' : perg ? `fez ${perg} pergunta${perg > 1 ? 's' : ''}` : 'não fez perguntas'].join(' e ') + '.';
    return { v: p.v, nome: p.nome, ritmo, tracos: tr, prometeu: prom.filter(f => f.v === p.v).length, amostra: pal < 60 ? 'pequena' : pal < 250 ? 'média' : 'boa' };
  });
  return { temEu, temas, participantes, resumo, entendi, agendado, devo, devem, perfis };
}
