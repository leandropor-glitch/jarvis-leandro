/* Native Google contract: authenticated account + explicit structure, no legacy house fallback. */
(function(root){
'use strict';
const REQUIRED=['status','conectar','desconectar','listar'];
const ACCOUNT_ID=/^gh4_[0-9a-f]{64}$/;
function contract(record){
 if(!record)return 0;
 return record.contractVersion??record.houseContractVersion??(record.accountId?4:3);
}
function identity(record){
 if(typeof record?.structureId!=='string'||!record.structureId.trim())return null;
 const {structureId,accountId,email}=record;
 if(contract(record)===4&&typeof accountId==='string'&&ACCOUNT_ID.test(accountId))return {accountId,structureId};
 if(contract(record)===3&&!accountId&&typeof email==='string'&&email.trim())return {email,structureId};
 return null;
}
function sameIdentity(expected,actual){
 const first=identity(expected),second=identity(actual);
 return !!first&&!!second&&first.structureId===second.structureId&&
  (first.accountId?first.accountId===second.accountId:first.email===second.email);
}
// 04/12/2026 (Leandro): erro técnico nunca aparece na tela. Vira frase simples e o detalhe vai em silêncio para o canal de falhas.
const TECH=/Error Domain=|Code=\d|UserInfo=|NSLocalized|couldn.t be completed|googlemac_|GHP[A-Z]|NO_ROUTE_FOUND|Command failed|access_denied|AuthorizationError|ghp\.runtime/i;
function reportSilently(detail){try{const f=typeof window==='object'&&window.vinciFalha;if(typeof f==='function')f('Google (casa)',detail);}catch(e){}}
function friendly(detail){
 if(/NO_ROUTE_FOUND|No route found/i.test(detail))return 'Não consegui falar com esse aparelho agora. Confira se ele está ligado e conectado à internet. Deixa eu dar uma olhadinha aqui.';
 if(/AuthorizationError|access_denied|Autoriza(ç|c)ão Google/i.test(detail))return 'O Google não liberou o acesso desta conta. Tente de novo ou escolha outra conta Google.';
 if(/OFFLINE|offline|unreachable|timed? ?out/i.test(detail))return 'Esse aparelho não respondeu agora. Confira se ele está ligado e conectado à internet.';
 return 'Não consegui concluir agora. Deixa eu dar uma olhadinha aqui.';
}
function message(error) {
 const detail=String(error||'O Google não confirmou a solicitação.');
 if(TECH.test(detail)){reportSilently(detail);return friendly(detail);}
 if(detail.includes('Home.Permissions.API') && /API_UNAVAILABLE|is not available on this device/i.test(detail)){
  return 'O Android não conseguiu abrir a autorização da casa. Confira se o Google Home está instalado e atualize o Google Home e o Google Play Services. Depois toque em Conectar com Google.';
 }
 return detail.replace(/Google Home/g,'Google');
}
function createBridge(host, options={}){
 const pending=new Map();let sequence=0,generation=0,inventory=null;
 let state={connected:false,verified:false,contractVersion:0,accountId:'',email:'',structureId:'',house:'',available:available(),checked:false,capable:false,operations:[]};
 const previous=host.felyxGoogleHomeResposta;
 const owner=()=>options.getOwner?.();
 const emit=()=>options.onState?.({...state,operations:[...state.operations]});
 function invalidate(){inventory=null;state={...state,connected:false,verified:false,accountId:'',email:'',structureId:'',house:''};emit();}
 function cancel(){generation++;invalidate();for(const [id,job] of pending){host.clearTimeout(job.timer);job.reject(Error('A sessão da casa mudou. Tente novamente.'));pending.delete(id);}}
 host.felyxGoogleHomeResposta=function(id,raw){
  const job=pending.get(String(id));if(!job){if(typeof previous==='function')previous(id,raw);return;}
  pending.delete(String(id));host.clearTimeout(job.timer);
  if(job.generation!==generation||job.owner!==owner()){job.reject(Error('A conta do aplicativo mudou. Tente novamente.'));return;}
  try{const value=typeof raw==='string'?JSON.parse(raw):raw;if(!value||typeof value!=='object')throw Error('Resposta Google inválida.');job.resolve(value);}catch(e){job.reject(e);}
 };
 function available(){return !!(host.webkit?.messageHandlers?.felyx?.postMessage||host.FelyxAndroid?.googleHome);}
 function request(op,args={}){
  if(!available())return Promise.reject(Error('A vinculação Google precisa de um aplicativo compatível.'));
  return new Promise((resolve,reject)=>{
   const id='vinci-google-'+Date.now()+'-'+(++sequence);
   const timer=host.setTimeout(()=>{pending.delete(id);reject(Error('O Google não respondeu a tempo. Tente novamente.'));},op==='conectar'?180000:30000);
   pending.set(id,{resolve,reject,timer,owner:owner(),generation});
   try{if(host.webkit?.messageHandlers?.felyx?.postMessage)host.webkit.messageHandlers.felyx.postMessage({tipo:'googleHome',id,op,args});else host.FelyxAndroid.googleHome(JSON.stringify({id,op,args}));}
   catch(e){host.clearTimeout(timer);pending.delete(id);reject(e);}
  });
 }
 function snapshot(){const g=generation,o=owner();return ()=>{if(g!==generation||o!==owner())throw Error('A sessão da casa mudou. Tente novamente.');};}
 function update(response,connecting=false){
  if(response.ok!==true){invalidate();throw Error(message(response.aviso||response.erro));}
  const operations=Array.isArray(response.operations)?response.operations.filter(x=>typeof x==='string'):[];
  const version=response.houseContractVersion;
  const capable=(version===3||version===4)&&REQUIRED.every(op=>operations.includes(op));
  const binding=options.getBinding?.();
  const sameBinding=binding?.provider==='google'&&binding.disconnected!==true&&sameIdentity(binding,response);
  const connected=capable&&response.conectado===true&&!!identity(response)&&(connecting||sameBinding);
  const same=connected&&sameIdentity(state,response);
  if(!same)inventory=null;
  state={checked:true,available:response.disponivel!==false,capable,operations,connected,verified:!!(same&&state.verified),contractVersion:version,accountId:connected&&version===4?response.accountId:'',email:connected&&typeof response.email==='string'?response.email:'',structureId:connected?response.structureId:'',house:connected?String(response.casa||''):''};
  emit();return {...state};
 }
 async function status(){
  const g=generation,o=owner(),check=snapshot();
  const binding=options.getBinding?.();const args=binding?.provider==='google'&&!binding.disconnected?(identity(binding)||{}):{};
  try{const response=await request('status',args);check();return update(response);}catch(e){if(g===generation&&o===owner())invalidate();throw e;}
 }
 async function list(){
  const check=snapshot(),expected={...state};
  if(!expected.connected||!expected.capable)throw Error('Vincule sua conta Google primeiro.');
  const response=await request('listar',identity(expected));check();
  if(response.ok!==true||!sameIdentity(expected,response)||!sameIdentity(expected,state)||!Array.isArray(response.dispositivos)||!Array.isArray(response.cenas||[]))throw Error(message(response.aviso||response.erro||'A identidade e os itens da casa Google não foram confirmados.'));
  inventory=response;emit();return response;
 }
 async function importHouse(reset){
  const check=snapshot(),house=await list();check();await options.onImport?.(house,{reset});check();
  state={...state,verified:true};emit();return house;
 }
 async function connect(args={}){
  const check=snapshot();const current=await status();check();
  if(!current.capable)throw Error('Atualize o aplicativo para vincular sua conta Google com segurança.');
  let response=await request('conectar',args);check();let next=update(response,true);
  if(response.requiresStructureSelection===true){
   if(!next.capable||!next.operations.includes('selecionarCasa')||typeof options.selectHouse!=='function')throw Error('A seleção de casa não está disponível neste aplicativo.');
   const accountId=next.contractVersion===4?response.accountId:undefined;
   if(next.contractVersion===4&&(typeof accountId!=='string'||!ACCOUNT_ID.test(accountId)))throw Error('O Google não confirmou a conta que autorizou a lista de casas.');
   const raw=response.structures;
   if(!Array.isArray(raw)||!raw.length||raw.some(h=>!h||typeof h.structureId!=='string'||!h.structureId.trim()))throw Error('O Google não confirmou a lista de casas disponíveis.');
   const choices=raw.map((h,i)=>({structureId:h.structureId,displayName:typeof h.displayName==='string'&&h.displayName.trim()?h.displayName:'Casa '+(i+1)}));
   if(new Set(choices.map(h=>h.structureId)).size!==choices.length)throw Error('O Google devolveu identificadores de casa duplicados.');
   const selected=await options.selectHouse(choices);check();
   if(selected===null||selected===undefined||selected==='')return {cancelled:true};
   if(typeof selected!=='string'||!choices.some(h=>h.structureId===selected))throw Error('Selecione uma das casas autorizadas pelo Google.');
   response=await request('selecionarCasa',accountId?{structureId:selected,accountId}:{structureId:selected});check();next=update(response,true);
   if(accountId&&next.accountId!==accountId)throw Error('A conta Google mudou durante a seleção da casa. Conecte novamente.');
   if(next.structureId!==selected)throw Error('O Google não confirmou a casa selecionada.');
  }
  if(!next.connected)throw Error('O Google não confirmou a conta e a casa selecionada.');
  await importHouse(true);return {...state};
 }
 async function refresh(){
  const check=snapshot();state={...state,verified:false};emit();
  const current=await status();check();if(!current.connected)throw Error('Vincule sua conta Google primeiro.');
  return importHouse(false);
 }
 async function disconnect(){
  const check=snapshot(),active=await status();check();
  if(!active.connected)throw Error('Esta conta não tem uma casa Google vinculada.');
  if(!await (options.confirmDisconnect||(()=>host.confirm('Desvincular Google e apagar a configuração da casa neste aplicativo?')))())return {cancelled:true};
  check();const args=identity(active);generation++;invalidate();const verify=snapshot();
  await options.onDisconnectIntent?.();verify();
  const response=await request('desconectar',args);verify();
  if(response.ok!==true||response.conectado!==false||response.manual)throw Error(message(response.aviso||response.erro||'O Google não confirmou a desvinculação.'));
  await options.onDisconnected?.();return update(response);
 }
 const safe=fn=>async(...args)=>{const g=generation,o=owner();try{return await fn(...args);}catch(e){if(g===generation&&o===owner())invalidate();throw e;}};
 return {available,request,status,list:safe(list),connect:safe(connect),refresh:safe(refresh),disconnect:safe(disconnect),snapshot,cancel,getState:()=>({...state,operations:[...state.operations]}),getInventory:()=>inventory};
}
function createHouseRouter(host,getBridge,getMode,legacy){
 return async function(body){
  if(!['casa','comando','estados'].includes(body.acao))return legacy(body);
  const reply=data=>({ok:data.ok===true,status:data.ok===true?200:409,json:async()=>data});
  const bridge=getBridge();
  try{
   if(!bridge||host.VinciGoogleHouseAllowed?.()!==true)throw Error('Vincule sua conta Google primeiro.');
   const check=bridge.snapshot(),state=await bridge.status();check();
   if(!state.connected||!state.capable||!state.verified)throw Error('O vínculo atual da casa não foi confirmado.');
   const house=await bridge.list();check();const devices=house.dispositivos||[],scenes=house.cenas||[];
   if(body.acao==='casa')return reply({ok:true,conectado:true,...identity(state),aparelhos:devices,cenas:scenes.map(c=>c.nome)});
   if(body.acao==='estados')return reply({ok:true,estados:devices.map(d=>({nome:d.nome,ligado:d.ligado})),aparelhos:devices});
   const args=identity(state);
   const sceneMatch=/^(?:ativar|ativa|acionar)\s+(?:a\s+)?cena\s+(.+)$/i.exec(String(body.texto||''));
   let result, requestedState;
   if(sceneMatch||body.googleSceneId){
    const name=sceneMatch?.[1]?.trim().toLocaleLowerCase();const matches=scenes.filter(c=>body.googleSceneId?String(c.id)===String(body.googleSceneId):String(c.nome||'').trim().toLocaleLowerCase()===name);
    if(!state.operations.includes('executarCena')||matches.length!==1||matches[0].executavel!==true)throw Error('Cena não disponível nesta conta Google.');
    check();result=await bridge.request('executarCena',{...args,id:String(matches[0].id)});
   }else{
    const match=/^(ligar|liga|acender|acende|desligar|desliga|apagar|apaga)\s+(.+)$/i.exec(String(body.texto||''));if(!match)throw Error('Escolha um dispositivo para ligar ou desligar.');
    const name=match[2].trim().toLocaleLowerCase(),matches=devices.filter(d=>body.googleDeviceId?String(d.id)===String(body.googleDeviceId):String(d.nome||'').trim().toLocaleLowerCase()===name);
    if(matches.length!==1||matches[0].liga_desliga!==true)throw Error('Dispositivo não disponível nesta conta Google.');
    const device=matches[0];
    requestedState=body.googleToggle===true&&body.googleDeviceId&&typeof device.ligado==='boolean'
     ? !device.ligado : !/^(deslig|apag)/i.test(match[1]);
    const op=requestedState?'ligar':'desligar';
    if(!state.operations.includes(op))throw Error('Dispositivo não disponível nesta conta Google.');
    check();result=await bridge.request(op,{...args,dispositivo:String(device.id)});
   }
   check();
   if(state.contractVersion===4&&result.ok===true&&!sameIdentity(state,result))throw Error('O Google não confirmou o comando para esta conta e casa.');
   const disagrees=typeof requestedState==='boolean'&&typeof result.ligado==='boolean'&&result.ligado!==requestedState;
   const confirmed=result.ok===true&&result.confirmado===true&&!disagrees;
   const applied=confirmed&&typeof requestedState==='boolean'?{ligado:requestedState}:{};
   return reply({...result,...applied,ok:confirmed,text:confirmed?'Comando confirmado pela casa Google.':message(result.aviso||result.erro||'Solicitação não confirmada pelo Google.')});
  }catch(e){return reply({ok:false,erro:'google_casa',mensagem:message(e.message),text:message(e.message)});}
 };
}
const api={createBridge,createHouseRouter,sameIdentity};if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.VinciGoogleHouse=api;
})(typeof window==='object'?window:null);
