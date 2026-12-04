/* Importação da casa: prints de qualquer app (captura) + Google (uso).
 * 04/12/2026 01h11 (Leandro): "se você vai pedir print, pede qualquer print" (Vinci, Amazon, qualquer app).
 * 04/12/2026 01h14 (Leandro, "Sim"): print da LISTA de cenas basta; cada cena é montada pelo nome e pelos
 * aparelhos da casa, e o cliente confere e corrige numa tela só. Print de dentro da cena continua valendo (exato).
 * 04/12/2026 (Leandro): "Importa pela Amazon e Google e opera pelo Google. Descartando as duplicidades dos dispositivos."
 * A Amazon não tem API oficial para ler aparelhos e rotinas, então a captura vem dos prints do app da Amazon,
 * lidos no próprio aparelho (leitura de texto da Apple). Tudo é operado pelo Google; aparelho que existe nas duas
 * fontes aparece uma vez só (o do Google). Na tela nunca aparece a palavra da assistente da Amazon: só "Amazon".
 */
(function(root){
'use strict';
const STATUS=/^(ligad[oa]|desligad[oa]|on|off|offline|sem resposta|dispositivo sem resposta|n[aã]o responde|\d{1,3}\s?%|aberto|fechado|trancad[oa]|destrancad[oa])$/i;
const NOISE=/^(dispositivos?|todos os dispositivos|grupos?|rotinas?|minhas rotinas|em destaque|hist[oó]rico|início|inicio|comunicar|reproduzir|mais|ver tudo|filtrar|editar|salvar|adicionar|\+|novo|nova rotina|criar rotina|luzes|tomadas|plugues|interruptores|c[aâ]meras|termostatos|fechaduras|tipos de dispositivos?|favoritos|configura[cç][oõ]es|\d{1,2}:\d{2}.*|.*bateria.*|amazon.*|alexa.*|echo.*|quando|a[cç][aã]o|a[cç][oõ]es|ent[aã]o|vai|.*vai:?)$/i;
const ROUTINE_HINT=/(^|\s)(quando|quando isto acontecer|adicionar a[cç][aã]o|alexa vai|a assistente vai|ent[aã]o)(\s|:|$)/i;
const ACTION=/^(.+?)\s*[:\-–]\s*(ligar|desligar|acender|apagar|on|off)\b.*$/i;
const ACTION_VERB=/^(ligar|desligar|acender|apagar)\s+(?:o |a |os |as )?(.+)$/i;
const SPOKEN=/^(?:quando (?:voc[eê] )?(?:disser|falar)|voz)\s*[:\-–]?\s*["“”']?(.+?)["“”']?$/i;
function fold(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
function clean(s){return String(s||'').replace(/\s+/g,' ').replace(/[›>»]+$/,'').trim();}
function tokens(s){return fold(s).split(' ').filter(t=>t&&!['de','da','do','das','dos','a','o','e'].includes(t));}
function similar(a,b){
 const x=fold(a),y=fold(b);if(!x||!y)return 0;if(x===y)return 1;
 const ta=new Set(tokens(a)),tb=new Set(tokens(b));if(!ta.size||!tb.size)return 0;
 let both=0;for(const t of ta)if(tb.has(t))both++;
 return both/Math.max(ta.size,tb.size);
}
function isRoutineScreen(lines){return lines.some(l=>ROUTINE_HINT.test(fold(l).replace(/ /g,' ')));}
function onOff(word){return /^(ligar|acender|on)$/i.test(fold(word));}
/* Uma tela (um print) → aparelhos ou uma rotina. */
function parseScreen(rawLines){
 const lines=(rawLines||[]).map(clean).filter(Boolean);
 if(isRoutineScreen(lines)){
  let nome='',frase='';const acoes=[];
  for(const l of lines){
   const f=fold(l);
   const sp=l.match(SPOKEN);if(sp&&!frase){frase=clean(sp[1]);continue;}
   const a=l.match(ACTION);if(a){acoes.push({aparelho:clean(a[1]),ligar:onOff(a[2])});continue;}
   const v=l.match(ACTION_VERB);if(v){acoes.push({aparelho:clean(v[2]),ligar:onOff(v[1])});continue;}
   if(!nome&&!NOISE.test(f)&&!STATUS.test(l)&&!ROUTINE_HINT.test(f)&&l.length<=40)nome=l;
  }
  return {tipo:'rotina',rotina:{nome:nome||frase||'Rotina',frase,acoes}};
 }
 const aparelhos=[];let comodo='';
 for(let i=0;i<lines.length;i++){
  const l=lines[i],f=fold(l);
  if(!f||STATUS.test(l)||NOISE.test(f)||l.length>40)continue;
  const next=lines[i+1]||'';
  if(STATUS.test(next)){aparelhos.push({nome:l,comodo});i++;continue;}
  // linha sem estado logo abaixo: provável nome de grupo/cômodo
  if(i+1<lines.length&&!STATUS.test(next))comodo=l;
 }
 if(!aparelhos.length){
  // Nenhum aparelho com estado: é a tela da lista de cenas/rotinas. Cada linha válida é o nome de uma cena.
  const nomes=lines.filter(l=>{const f=fold(l);return f.length>=2&&l.length<=40&&!STATUS.test(l)&&!NOISE.test(f)&&!LIST_NOISE.test(f)&&!/^\d+$/.test(f);});
  return {tipo:'lista',nomes};
 }
 return {tipo:'aparelhos',aparelhos};
}
const LIST_NOISE=/^(cenas?|minhas cenas|automa[cç][oõ]es|atalhos|ambientes?|casa|vinci|smartthings|google|home|ok|cancelar|voltar|buscar|pesquisar|executar|ativar|tocar para executar|toque para executar|manual|agendad[oa]s?|\d+ (a[cç][oõ]es|dispositivos?|aparelhos?))$/i;
function parseScreens(screens){
 const aparelhos=[],rotinas=[],nomes=[];
 for(const s of screens||[]){
  const r=parseScreen(Array.isArray(s)?s:(s&&s.linhas)||[]);
  if(r.tipo==='rotina'){if(r.rotina.acoes.length||r.rotina.frase)rotinas.push(r.rotina);}
  else if(r.tipo==='lista')nomes.push(...r.nomes);
  else aparelhos.push(...r.aparelhos);
 }
 const seen=new Set(),uniq=[];
 for(const a of aparelhos){const k=fold(a.nome);if(k&&!seen.has(k)){seen.add(k);uniq.push(a);}}
 const seenR=new Set(),uniqR=[];
 for(const r of rotinas){const k=fold(r.nome);if(!seenR.has(k)){seenR.add(k);uniqR.push(r);}}
 const seenN=new Set(uniqR.map(r=>fold(r.nome))),uniqN=[];
 for(const n of nomes){const k=fold(n);if(k&&!seenN.has(k)){seenN.add(k);uniqN.push(n);}}
 return {aparelhos:uniq,rotinas:uniqR,nomes:uniqN};
}
/* Monta uma cena só pelo nome e pelos aparelhos do Google. O cliente confere e corrige antes de salvar. */
const OFF_WORD=/\b(apagar|apaga|desligar|desliga|off|fechar|fecha)\b/;
const LEAVE=/\b(sair|saindo|sai|saida|ausente|viagem|viajando|fora de casa|tchau|desligar tudo|desliga tudo)\b/;
const NIGHT=/\b(boa noite|dormir|dormindo|deitar|descanso|apagar tudo|apaga tudo)\b/;
const MORNING=/\b(bom dia|acordar|cheguei|chegada|chegando|chegar|acender tudo|acende tudo|ligar tudo|festa|receber|visitas?)\b/;
const MOVIE=/\b(cinema|filme|filmes|netflix|assistir|sessao)\b/;
function kind(d){
 const t=' '+fold((d.tipo||'')+' '+(d.nome||''))+' ';
 if(/ (tv|televisao|televisor|smart tv) /.test(t))return 'tv';
 if(/ (ar|ac|ar condicionado|climatizador|split|air) /.test(t))return 'ar';
 if(/ (luz|luzes|lampada|abajur|spot|spots|fita|led|lustre|pendente|arandela|plafon|light|lamp|iluminacao|balizador|trilho|luminaria|dimmer) /.test(t))return 'luz';
 return 'outro';
}
function roomsIn(name,google){
 const n=' '+fold(name)+' ',out=new Set();
 for(const g of google||[]){const a=fold(g.ambiente);if(a&&n.includes(' '+a+' '))out.add(a);}
 return out;
}
function inferScene(nome,google){
 const n=fold(nome),usable=(google||[]).filter(g=>g&&g.liga_desliga!==false&&g.id!=null);
 const rooms=roomsIn(nome,usable),scope=rooms.size?usable.filter(g=>rooms.has(fold(g.ambiente))):usable;
 const only=/\b(tv|televisao)\b/.test(n)?'tv':/\b(ar|ac|ar condicionado)\b/.test(n)?'ar':/\b(luz|luzes|iluminacao)\b/.test(n)?'luz':'';
 const pick=(list,kinds)=>list.filter(g=>kinds.includes(kind(g))&&(!only||kind(g)===only));
 const act=(list,ligar)=>list.map(g=>({id:String(g.id),nome:g.nome,ligar}));
 let acoes=[],motivo='';
 if(LEAVE.test(n)){acoes=act(pick(scope,['luz','tv','ar']),false);motivo='desliga luzes, TVs e ar';}
 else if(NIGHT.test(n)){acoes=act(pick(scope,['luz','tv']),false);motivo='apaga as luzes e desliga as TVs';}
 else if(MOVIE.test(n)){
  const tvs=scope.filter(g=>kind(g)==='tv'),rs=new Set(tvs.map(g=>fold(g.ambiente)).filter(Boolean));
  const lights=scope.filter(g=>kind(g)==='luz'&&(rooms.size||!rs.size||rs.has(fold(g.ambiente))));
  acoes=[...act(tvs,true),...act(lights,false)];motivo='liga a TV e apaga as luzes';
 }
 else if(MORNING.test(n)){acoes=act(pick(scope,['luz']),true);motivo='acende as luzes';}
 else if(rooms.size){const off=OFF_WORD.test(n);acoes=act(pick(scope,off?['luz','tv','ar']:(only?[only]:['luz'])),!off);motivo=(off?'desliga ':'liga ')+'o ambiente';}
 else{
  const bare=String(nome).replace(/^(ligar|liga|acender|acende|desligar|desliga|apagar|apaga)\s+(?:o |a |os |as )?/i,'');
  const g=bestGoogle(bare,'',usable);if(g){acoes=act([g],!OFF_WORD.test(n));motivo=(acoes[0].ligar?'liga ':'desliga ')+g.nome;}
 }
 return {nome:clean(nome),acoes,faltam:[],inferida:true,motivo};
}
const THRESHOLD=0.75;
function bestGoogle(nome,comodo,google){
 let best=null,score=0;
 for(const g of google||[]){
  let s=similar(nome,g.nome);
  if(s<THRESHOLD&&comodo&&g.ambiente)s=Math.max(s,similar(comodo+' '+nome,g.ambiente+' '+g.nome));
  if(s>score||(s===score&&best&&comodo&&fold(g.ambiente)===fold(comodo))){best=g;score=s;}
 }
 return score>=THRESHOLD?best:null;
}
/* Cruza as duas fontes. Operáveis = Google. Duplicados = Amazon que já existe no Google (descartados).
 * Só na Amazon = não operável pelo Google: entra só no relatório, sem botão. */
function merge(amazon,google){
 const operaveis=(google||[]).slice(),duplicados=[],soAmazon=[];
 for(const a of (amazon&&amazon.aparelhos)||[]){
  const g=bestGoogle(a.nome,a.comodo,google);
  if(g)duplicados.push({amazon:a.nome,google:g.nome,id:g.id});else soAmazon.push(a);
 }
 const cenas=[],cenasIncompletas=[];
 for(const r of (amazon&&amazon.rotinas)||[]){
  const acoes=[],faltam=[];
  for(const a of r.acoes||[]){const g=bestGoogle(a.aparelho,'',google);if(g&&g.liga_desliga!==false)acoes.push({id:g.id,nome:g.nome,ligar:!!a.ligar});else faltam.push(a.aparelho);}
  const cena={nome:r.nome,acoes,faltam};
  if(acoes.length)cenas.push(cena);else cenasIncompletas.push(cena);
 }
 // Nomes vindos da lista de cenas: montados pelo nome. Cena que já existe (no Google ou num print de detalhe) não repete.
 const have=new Set([...cenas,...cenasIncompletas].map(c=>fold(c.nome)));
 for(const g of (amazon&&amazon.cenasGoogle)||[])have.add(fold(g));
 for(const nome of (amazon&&amazon.nomes)||[]){
  if(have.has(fold(nome)))continue;have.add(fold(nome));
  const c=inferScene(nome,google);if(c.acoes.length)cenas.push(c);else cenasIncompletas.push(c);
 }
 return {operaveis,duplicados,soAmazon,cenas,cenasIncompletas};
}
root.VinciHouseImport={fold,similar,parseScreen,parseScreens,merge,bestGoogle,inferScene,kind};
})(typeof window==='object'?window:globalThis);
