// as palavras escritas à mão que o app passou a limpo, linha por linha
export const escrito = p => { const g = new Map(); for (const t of p.tracos) if (t.txt != null) g.set(t.g, [...g.get(t.g) || [], t]); return [...g.values()].map(q => q.sort((a, b) => a.x - b.x)).sort((a, b) => a[0].y - b[0].y || a[0].x - b[0].x).map(q => q.map(t => t.txt).join(' ')).join('\n'); };
export const tituloMao = n => { const ts = n.paginas[0]?.tracos.filter(t => t.p[1] < 68.85) || []; return ts.length && ts.every(t => t.txt != null) ? escrito({ tracos: ts }).replace(/\n/g, ' ') : ''; };
const p2 = n => String(n).padStart(2, '0');
export const tempo = s => { s = Math.max(0, s | 0); return s >= 3600 ? `${s / 3600 | 0}:${p2(s % 3600 / 60 | 0)}:${p2(s % 60)}` : `${p2(s / 60 | 0)}:${p2(s % 60)}`; };
export const dia = t => { const d = new Date(t); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`; };
export const hora = (t, seg) => { const d = new Date(t); return `${p2(d.getHours())}:${p2(d.getMinutes())}` + (seg ? ':' + p2(d.getSeconds()) : ''); };
export const nomeDa = n => n.nome || n.titulo?.trim() || tituloMao(n) || `${n.audio.length ? 'Reunião' : 'Nota'} de ${dia(n.criada)}, ${hora(n.criada)}`;
export const arquivoDa = n => nomeDa(n).replace(/[\\/:*?"<>|#^[\]]+/g, '-').trim();
const iso = t => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const aspas = t => JSON.stringify(t || '');
const lista = (xs, f, vazio) => xs?.length ? xs.map(x => '- ' + f(x)).join('\n') : '- ' + vazio;
const comp = x => `${x.quem ? `[[${x.quem}]]: ` : ''}${x.texto}${x.quando?.length ? ` (${Array.isArray(x.quando) ? x.quando.join(', ') : x.quando})` : ''}`;
const textoDigitado = n => n.paginas.flatMap(p => [p.texto?.trim(), escrito(p)]).filter(Boolean).join('\n\n');
export function transcricao(n) { return (n.falas || []).map(f => `[${tempo(f.s)}] ${n.vozes[f.v]?.nome || f.v}: ${f.texto}`).join('\n'); }
export function obsidian(n, r) {
  const d = n.fundo || {}, ps = r.participantes.map(p => p.nome);
  const perfil = p => { const f = d.participantes?.find(x => x.nome === p.nome); return `### [[${p.nome}]]\n${f ? [f.perfil, f.comunicacao && `**Como conversar:** ${f.comunicacao}`, f.decide_por && `**Decide por:** ${f.decide_por}`, f.cuidados && `**Cuidados:** ${f.cuidados}`].filter(Boolean).join('\n\n') : `${p.ritmo}\n${p.tracos.map(t => `- ${t.t}. “${t.prova.texto}” [${tempo(t.prova.s)}]`).join('\n')}`}`; };
  return `---
titulo: ${aspas(nomeDa(n))}
data: ${iso(n.criada)}
hora: ${aspas(hora(n.criada))}
local: ${aspas(n.local)}
duracao: ${aspas(tempo((n.dur || 0) / 1000))}
participantes: [${ps.map(p => aspas(`[[${p}]]`)).join(', ')}]
temas: [${(r.temas || []).map(aspas).join(', ')}]
tags: [reuniao, scopo]
---

# ${nomeDa(n)}

## Resumo
${n.resumoValidado || n.resumo || ''}

## Agendado
${lista(d.agendado?.length ? d.agendado : r.agendado, comp, 'Nada agendado.')}

## O que eu fiquei de retornar
${(d.devo?.length ? d.devo : r.devo).map(x => '- [ ] ' + comp(x)).join('\n') || '- Nada pendente.'}

## O que ficaram de me retornar
${(d.devem?.length ? d.devem : r.devem).map(x => '- [ ] ' + comp(x)).join('\n') || '- Nada pendente.'}

## Perfil dos participantes
${r.perfis.map(perfil).join('\n\n') || 'Sem outros participantes.'}
${textoDigitado(n) ? `\n## Caderno\n${textoDigitado(n)}\n` : ''}
## Transcrição
${transcricao(n).split('\n').join('  \n')}
`;
}
export function pacoteIA(n, r) {
  const eu = r.participantes.find(p => p.eu)?.nome || 'a pessoa que anotou';
  return `Você vai aprofundar a leitura de uma reunião. A primeira leitura foi feita por uma IA leve, offline, no celular; ela erra. Confira tudo contra a transcrição (e contra o áudio, se ele estiver anexado).

Quem anotou: ${eu}. Não faça perfil dessa pessoa.

Entregue:
1. Quem eram os participantes e o papel de cada um.
2. O que foi entendido: decisões, necessidades, valores e dúvidas em aberto.
3. O que ficou agendado, com data e hora.
4. O que ${eu} ficou de retornar.
5. O que cada pessoa ficou de retornar para ${eu}.
6. Um resumo inteligente da reunião.
7. O perfil psicológico de cada participante, menos ${eu}: como se comunica, o que valoriza, como decide, o que gera resistência e como conduzir a próxima conversa. Sustente cada ponto com uma frase dita por ela e o minuto. Não faça diagnóstico clínico nem suponha saúde, religião, política, orientação sexual ou origem. Se a fala for pouca, diga que a base é fraca.
8. Os padrões de cada participante que valem para as próximas reuniões, em frases curtas. Eles voltam para o aplicativo.

Corrija nomes, números e termos técnicos que a transcrição errou. Não invente: o que não estiver na conversa fica de fora.

Responda SOMENTE com este bloco, preenchido:

\`\`\`json
{
  "scopo": 1,
  "resumo": "",
  "entendi": { "decisoes": [""], "necessidades": [""], "valores": [""], "duvidas": [""] },
  "agendado": [{ "quem": "", "texto": "", "quando": "" }],
  "devo": [{ "quem": "", "texto": "", "quando": "" }],
  "devem": [{ "quem": "", "texto": "", "quando": "" }],
  "participantes": [{ "nome": "", "papel": "", "perfil": "", "comunicacao": "", "decide_por": "", "cuidados": "", "provas": [{ "minuto": "", "frase": "" }], "padroes": [""] }]
}
\`\`\`

--- REUNIÃO ---
Título: ${nomeDa(n)}
Data: ${dia(n.criada)} ${hora(n.criada)}
Local: ${n.local || 'não informado'}
Duração: ${tempo((n.dur || 0) / 1000)}
Participantes: ${r.participantes.map(p => `${p.nome}${p.eu ? ' (quem anotou)' : ''}, ${p.parte}% da fala`).join('; ')}

--- PRIMEIRA LEITURA (IA leve) ---
${n.resumoValidado || n.resumo || ''}

--- ANOTAÇÕES DIGITADAS ---
${textoDigitado(n) || '(só escrita à mão; ver imagens, se anexadas)'}

--- TRANSCRIÇÃO ---
${transcricao(n)}
`;
}
export function lerResposta(t) {
  const m = t.match(/```(?:json)?\s*([\s\S]*?)```/), bruto = m ? m[1] : t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1);
  const j = JSON.parse(bruto); if (!j || typeof j !== 'object' || (!j.resumo && !j.participantes)) throw 0;
  const L = x => Array.isArray(x) ? x : []; const S = x => typeof x === 'string' ? x.trim() : '';
  const c = x => L(x).filter(i => S(i?.texto)).map(i => ({ quem: S(i.quem), texto: S(i.texto), quando: S(i.quando) }));
  return { resumo: S(j.resumo), entendi: Object.fromEntries(['decisoes', 'necessidades', 'valores', 'duvidas'].map(k => [k, L(j.entendi?.[k]).map(S).filter(Boolean)])), agendado: c(j.agendado), devo: c(j.devo), devem: c(j.devem),
    participantes: L(j.participantes).filter(p => S(p?.nome)).map(p => ({ nome: S(p.nome), papel: S(p.papel), perfil: S(p.perfil), comunicacao: S(p.comunicacao), decide_por: S(p.decide_por), cuidados: S(p.cuidados), provas: L(p.provas).map(x => ({ minuto: S(x?.minuto), frase: S(x?.frase) })).filter(x => x.frase), padroes: L(p.padroes).map(S).filter(Boolean) })) };
}
