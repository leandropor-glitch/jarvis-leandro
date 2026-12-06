/* 05/12/2026 (Leandro): casa ligada pela Amazon no servidor da VINCI.
   A conta que já tem casa no servidor (ex.: final 1803 → casa 1407) entra e vê cenas e dispositivos,
   sem pedir senha de novo e sem "Conectar casa". Cada toque vai ao servidor, que confere a conta
   e manda a ordem pela ponte da Amazon daquela casa. Conta sem casa no servidor segue pelo Google, como antes.
   Fala com duo-google-house.js pelo mesmo contrato do aplicativo nativo (status, conectar, listar, ligar, desligar, executarCena). */
(function(root){
'use strict';
const URL_APP='https://ia.uservinci.com/api/felyx-pre-vps/felix/app';
const CACHE='felyx.casaServidor.v1';
const OPS=['status','conectar','desconectar','listar','ligar','desligar','executarCena'];
let ativo=false,dados=null,tokenAtivo='';
function sessao(){try{return JSON.parse(root.localStorage.getItem('felyx.sessao')||'null')||{};}catch(e){return {};}}
function token(){try{if(typeof SESSAO!=='undefined'&&SESSAO)return String(SESSAO);}catch(e){}return String(sessao().token||'');}
function telefone(){return String(sessao().telefone||'').replace(/\D/g,'');}
// Ao abrir, a última resposta do servidor para ESTA sessão vale até a próxima leitura (evita piscar "Vincular casa").
(function(){try{const c=JSON.parse(root.localStorage.getItem(CACHE)||'null');const t=token();if(c&&c.ativo===true&&t&&c.tel===telefone()&&c.dados){ativo=true;dados=c.dados;tokenAtivo=t;}}catch(e){}})();
function guardar(){try{if(ativo)root.localStorage.setItem(CACHE,JSON.stringify({ativo:true,tel:telefone(),dados}));else root.localStorage.removeItem(CACHE);}catch(e){}}
async function post(corpo){
 const ctl=root.AbortController?new AbortController():null;const tm=root.setTimeout(()=>{try{ctl&&ctl.abort();}catch(e){}},45000);
 try{const r=await root.fetch(URL_APP,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({token:token()},corpo)),signal:ctl?ctl.signal:undefined});let j=null;try{j=await r.json();}catch(e){}return {status:r.status,j};}
 finally{root.clearTimeout(tm);}
}
async function checar(){
 const t=token();
 if(!t){ativo=false;dados=null;tokenAtivo='';guardar();return false;}
 let resp;try{resp=await post({acao:'casa'});}catch(e){return t===tokenAtivo&&ativo;}  // rede caiu: não muda nada
 if(token()!==t)return false;
 const j=resp.j;
 if(resp.status===401){ativo=false;dados=null;tokenAtivo='';guardar();return false;}
 if(!j||j.ok!==true)return t===tokenAtivo&&ativo;
 ativo=j.vinculada===true&&j.vinculo_servidor===true&&j.executor==='amazon'&&typeof j.vinculo_id==='string'&&!!j.vinculo_id;
 dados=ativo?j:null;tokenAtivo=ativo?t:'';guardar();return ativo;
}
function conta(){return {email:String(dados.email||('casa '+(dados.casa_nome||dados.casa_id))),structureId:String(dados.vinculo_id),casa:String(dados.casa_nome||dados.casa_id)};}
const AR=/^(ar|ac)\b|ar[- ]condicionado/i;
function dispositivos(){
 return (dados.aparelhos||[]).filter(a=>a&&a.id&&a.nome).map(a=>{
  const acoes=Array.isArray(a.acoes)?a.acoes:[];
  const d={id:String(a.id),nome:String(a.nome),tipo:AR.test(String(a.nome).trim())?'outlet':String(a.tipo||'').toLowerCase(),ambiente:'',liga_desliga:acoes.includes('PowerController')&&!/CAMERA|LOCK/i.test(String(a.tipo||''))};
  if(typeof a.ligado==='boolean')d.ligado=a.ligado;return d;
 });
}
function cenas(){return (dados.cenas||[]).filter(c=>c&&c.id&&c.nome).map(c=>({id:String(c.id),nome:String(c.nome),executavel:true}));}
async function request(op,args){
 args=args||{};
 if(op==='status'||op==='conectar'){
  const ok=await checar();
  if(!ok&&!dados)return {ok:true,disponivel:true,houseContractVersion:3,operations:OPS,conectado:false};
  return {ok:true,disponivel:true,houseContractVersion:3,operations:OPS,conectado:true,...conta()};
 }
 if(op==='desconectar')return {ok:true,disponivel:true,houseContractVersion:3,operations:OPS,conectado:false};
 if(!ativo||!dados)return {ok:false,erro:'Vincule sua casa primeiro.'};
 if(op==='listar'){await checar();if(!ativo||!dados)return {ok:false,erro:'Vincule sua casa primeiro.'};return {ok:true,...conta(),dispositivos:dispositivos(),cenas:cenas()};}
 if(op==='ligar'||op==='desligar'||op==='executarCena'){
  const id=String(op==='executarCena'?args.id:args.dispositivo||'');
  const corpo=op==='executarCena'?{acao:'comando',alvo_id:id}:{acao:'comando',alvo_id:id,acao_alvo:op};
  let resp;try{resp=await post(corpo);}catch(e){return {ok:false,erro:'A casa não respondeu agora. Tente de novo.'};}
  const j=resp.j||{};const ok=j.ok===true&&j.confirmado===true;
  const r={ok,confirmado:ok,...conta(),executor:'amazon'};
  if(!ok)r.erro=String(j.text||j.mensagem||'A casa não confirmou o comando.');
  if(ok&&op!=='executarCena')r.ligado=op==='ligar';
  return r;
 }
 return {ok:false,erro:'Este comando ainda não chega pela casa.'};
}
// Entra sozinho: conta com casa no servidor não passa por "Vincular casa".
function desvinculadaAqui(){try{const o=root.localStorage.getItem('felyx.house.owner.v2')||'signed-out';const v=JSON.parse(root.localStorage.getItem('felyx.google.house.v2:'+o)||'{}');return v&&v.disconnected===true;}catch(e){return false;}}
let conectando=false,ultimoToken='';
async function talvezConectar(){
 if(conectando)return;const t=token();if(!t)return;
 conectando=true;
 try{
  const ok=await checar();
  if(!ok||token()!==t)return;
  if(root.VinciGoogleHouseAllowed?.()===true||desvinculadaAqui()||typeof root.VinciGoogleHouseConnect!=='function')return;
  await root.VinciGoogleHouseConnect();
 }catch(e){}
 finally{conectando=false;}
}
function vigiar(){const t=token();if(t&&t!==ultimoToken){ultimoToken=t;root.setTimeout(talvezConectar,600);}else if(!t){ultimoToken='';}}
root.VinciCasaServidor={ativo:()=>ativo&&!!dados&&token()===tokenAtivo,request,checar,talvezConectar};
if(root.document){
 root.document.addEventListener('DOMContentLoaded',()=>{root.setTimeout(talvezConectar,1500);root.setInterval(vigiar,2000);});
 root.document.addEventListener('visibilitychange',()=>{if(root.document.visibilityState==='visible')root.setTimeout(talvezConectar,1200);});
}
})(typeof window==='object'?window:null);
