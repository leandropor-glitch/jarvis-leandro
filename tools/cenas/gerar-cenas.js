#!/usr/bin/env node
// AGENTE CRIAR CENAS — gerador (05/12/2026, ordem do Leandro).
// Lê "Cenas <apto>_<casa Google>/<Nome da cena>/cena.txt" e grava app/cenas-casas.js.
// O cena.txt é a fonte: para corrigir uma cena, edita-se só o texto e roda-se este gerador de novo.
// Uso: node tools/cenas/gerar-cenas.js "<pasta Cenas 1803_Way210>" [...outras pastas]
'use strict';
const fs = require('fs'), path = require('path');

const GENERICOS = new Set(['on/off', 'onoff', 'switch', 'tomada', 'smart cort', 'interruptor desconhecido', 'power', 'receiver', 'tv']);
const lower = s => String(s || '').trim().toLocaleLowerCase('pt-BR');

function acaoDe(texto) {
  const a = lower(texto);
  if (/^(on|ligad[oa]|ligar|liga)$/.test(a)) return { t: 'set', ligar: true };
  if (/^(off|desligad[oa]|desligar|desliga)$/.test(a)) return { t: 'set', ligar: false };
  if (/^revert/.test(a)) return { t: 'inv' };
  if (/^executar/.test(a)) {
    const m = /\((\d+)\s*vezes\)/.exec(a);
    return { t: 'cena', vezes: m ? Number(m[1]) : 1, diy: /diy/.test(a) };
  }
  const pct = /^(\d{1,3})\s*%$/.exec(a);
  if (pct) return { t: 'brilho', valor: Number(pct[1]) };
  return null;
}

function lerCena(arquivo) { const c = lerTexto(fs.readFileSync(arquivo, 'utf8')); if (!c.nome) throw new Error('Sem "CENA:" em ' + arquivo); return c; }
// Lê o texto de UM cena.txt (também usado pelo leitor automático do servidor).
function lerTexto(texto) {
  const linhas = String(texto || '').split(/\r?\n/);
  const cena = { nome: '', passos: [], notas: [], naoEntendi: [] };
  for (const bruta of linhas) {
    const linha = bruta.trim();
    if (!linha) continue;
    let m;
    if ((m = /^CENA:\s*(.+)$/i.exec(linha))) { cena.nome = m[1].trim(); continue; }
    if (/^(TIPO|REGRA|ATENÇÃO|ATENCAO|FORA|ORIGEM):/i.test(linha)) { cena.notas.push(linha); continue; }
    m = /^(\d+)(?:-(\d+))?\.\s*(.+)$/.exec(linha);
    if (!m) { cena.naoEntendi.push(linha); continue; }
    const corpo = m[3].trim();
    const repeticoes = m[2] ? Number(m[2]) - Number(m[1]) + 1 : 1;
    const espera = /^esperar\s+(\d+(?:[.,]\d+)?)\s*s/i.exec(corpo);
    if (espera) { cena.passos.push({ t: 'esperar', s: Number(espera[1].replace(',', '.')) }); continue; }
    const p = corpo.split('|').map(x => x.trim());
    if (p.length !== 4) { cena.naoEntendi.push(linha); continue; }
    const [b, c, k, acaoTxt] = p;
    const acao = acaoDe(acaoTxt);
    if (!acao) { cena.naoEntendi.push(linha); continue; }
    const desc = [b, k].filter(x => x && !/^cômodo inteiro$/i.test(x)).join(' · ') + (c && !/^grupo:/i.test(c) ? ' (' + c + ')' : '');
    if (/^cômodo inteiro$/i.test(b)) {
      if (acao.t !== 'set') { cena.naoEntendi.push(linha); continue; }
      cena.passos.push({ t: 'comodo', comodo: c, ligar: acao.ligar, desc: 'cômodo ' + c });
      continue;
    }
    const alvo = { b, c, k, generico: GENERICOS.has(lower(k)) };
    if (lower(k) === 'brilho' && acao.t === 'brilho') { cena.passos.push({ t: 'brilho', alvo: { b, c, k: '', generico: true }, valor: acao.valor, desc }); continue; }
    if (acao.t === 'cena') {
      const nomes = [k, b].filter(x => x && !GENERICOS.has(lower(x)));
      const vezes = Math.max(acao.vezes, repeticoes);
      cena.passos.push({ t: 'cena', nomes, vezes, diy: acao.diy, desc: desc + (vezes > 1 ? ' ×' + vezes : '') });
      continue;
    }
    cena.passos.push({ ...acao, alvo, desc });
  }
  // Cena de um passo só que executa algo pelo nome: o próprio nome da cena também serve para achar a cena do Google.
  if (cena.passos.length === 1 && cena.passos[0].t === 'cena' && !cena.passos[0].nomes.includes(cena.nome)) cena.passos[0].nomes.push(cena.nome);
  return cena;
}

function lerPasta(pasta) {
  const base = path.basename(pasta);
  const m = /^Cenas\s+(\S+?)_(.+)$/.exec(base);
  if (!m) throw new Error('Pasta precisa se chamar "Cenas <apto>_<casa Google>": ' + base);
  const cenas = fs.readdirSync(pasta, { withFileTypes: true })
    .filter(d => d.isDirectory() && fs.existsSync(path.join(pasta, d.name, 'cena.txt')))
    .map(d => lerCena(path.join(pasta, d.name, 'cena.txt')))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  return { apto: m[1], casa: m[2], cenas };
}

if (require.main === module) {
  const pastas = process.argv.slice(2);
  if (!pastas.length) { console.error('Uso: node gerar-cenas.js "<pasta Cenas apto_casa>" ...'); process.exit(2); }
  const casas = pastas.map(lerPasta);
  const versao = require('crypto').createHash('sha256').update(JSON.stringify(casas)).digest('hex').slice(0, 12);
  for (const c of casas) {
    for (const s of c.cenas) if (s.naoEntendi.length) console.warn('NÃO ENTENDI em ' + s.nome + ':\n  ' + s.naoEntendi.join('\n  '));
    console.log(c.casa + ': ' + c.cenas.length + ' cenas — ' + c.cenas.map(s => s.nome).join(', '));
  }
  const saida = path.join(__dirname, '..', '..', 'app', 'cenas-casas.js');
  fs.writeFileSync(saida, '/* Gerado por tools/cenas/gerar-cenas.js a partir dos cena.txt. Não editar à mão: corrija o cena.txt e gere de novo. */\n' +
    '(function(r){var d=' + JSON.stringify({ versao, casas: casas.map(c => ({ casa: c.casa, apto: c.apto, cenas: c.cenas.map(({ nome, passos, notas }) => ({ nome, passos, notas })) })) }) +
    ';if(typeof module===\'object\'&&module.exports)module.exports=d;if(r)r.VinciCenasCasas=d;})(typeof window===\'object\'?window:null);\n');
  console.log('gravado ' + saida + ' versão ' + versao);
  console.log('Agora grave na conta: node felyx-local/cenas-gravar.js app/cenas-casas.js <final do telefone> <casa>');
}
module.exports = { lerCena, lerTexto, lerPasta };
