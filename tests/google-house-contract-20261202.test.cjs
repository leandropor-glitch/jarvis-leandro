'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const {createBridge,createHouseRouter}=require('../app/duo-google-house.js');
const operations=['status','conectar','desconectar','listar','estado','ligar','desligar','executarCena'];
const ident={email:'owner@example.test',structureId:'house-1'};
function fixture(config={}){
 const calls=[];let connected=config.connected??true,owner='one',binding=config.binding||{provider:'google',...ident},imports=0,clears=0;
 const host={setTimeout,clearTimeout,confirm:()=>true,webkit:{messageHandlers:{felyx:{postMessage(m){
  calls.push(m);let result;
  if(m.op==='status'||m.op==='conectar'){if(m.op==='conectar')connected=true;result={ok:true,disponivel:true,conectado:connected,houseContractVersion:config.version??3,operations:config.operations||operations,...(connected?ident:{}),casa:'House'};if(config.noStructure)delete result.structureId;}
  else if(m.op==='listar')result={ok:true,...ident,dispositivos:[{id:'device-1',nome:'Light',liga_desliga:true}],cenas:[{id:'scene-1',nome:'Night',executavel:true}]};
  else if(m.op==='desconectar'){connected=false;result=config.disconnectFailure?{ok:false,erro:'revoke_failed'}:{ok:true,conectado:false,houseContractVersion:3,operations};}
  else result={ok:true,enviado:true,confirmado:config.confirmed!==false};
  if(config.reply)result=config.reply(m,result);
  queueMicrotask(()=>host.felyxGoogleHomeResposta(m.id,result));
 }}}}};
 const bridge=createBridge(host,{getOwner:()=>owner,getBinding:()=>binding,selectHouse:config.selectHouse,onImport:()=>{imports++;binding={provider:'google',...ident};},onDisconnectIntent:()=>{clears++;binding={disconnected:true};}});
 host.VinciGoogleHouseAllowed=()=>bridge.getState().verified;
 return {host,bridge,calls,setOwner:v=>owner=v,get imports(){return imports},get clears(){return clears}};
}
async function test(name,fn){await fn();console.log('PASS',name);}
(async()=>{
 await test('contract2 remains unavailable without native connect',async()=>{const f=fixture({version:2});await assert.rejects(f.bridge.connect(),/Atualize/);assert.equal(f.imports,0);assert(!f.calls.some(m=>m.op==='conectar'));});
 await test('Android Home Permissions failure gives actionable recovery without linking',async()=>{
  const unavailable='13: Task failed: Home.Permissions.API is not available on this device. ConnectionResult{statusCode=API_UNAVAILABLE}';
  const responseError=text=>fixture({reply:(m,result)=>m.op==='conectar'?{ok:false,erro:text}:result});
  const unavailableHome=responseError(unavailable);
  await assert.rejects(unavailableHome.bridge.connect(),/Google Home.*Google Play Services/);
  assert.equal(unavailableHome.imports,0);
  assert.equal(unavailableHome.bridge.getState().verified,false);
  await assert.rejects(responseError('Acesso negado pelo usuário.').bridge.connect(),/^Error: Acesso negado pelo usuário\.$/);
 });
 await test('missing operations fail closed',async()=>{const f=fixture({operations:['status','conectar','listar']});assert.equal((await f.bridge.status()).capable,false);});
 await test('missing structure ID never imports or verifies',async()=>{const f=fixture({noStructure:true});await assert.rejects(f.bridge.connect(),/conta e a casa/);assert.equal(f.imports,0);assert.equal(f.bridge.getState().verified,false);});
 await test('cached binding requires fresh list and matching identity',async()=>{const f=fixture();await f.bridge.status();assert.equal(f.bridge.getState().verified,false);await f.bridge.refresh();assert.equal(f.bridge.getState().verified,true);assert.deepEqual(f.calls.find(m=>m.op==='listar').args,ident);assert.deepEqual(f.calls[0].args,ident);});
 await test('foreign inventory is rejected',async()=>{const f=fixture({reply:(m,r)=>m.op==='listar'?{...r,structureId:'foreign'}:r});await assert.rejects(f.bridge.refresh(),/identidade/);assert.equal(f.imports,0);assert.equal(f.bridge.getState().verified,false);});
 await test('connect verifies identity, fresh inventory and binding',async()=>{const f=fixture({binding:{}});await f.bridge.connect();assert.equal(f.imports,1);assert.equal(f.bridge.getState().verified,true);});
 await test('desvincular clears before revoke and blocks all commands',async()=>{const f=fixture();await f.bridge.refresh();await f.bridge.disconnect();assert.equal(f.clears,1);assert.equal(f.bridge.getState().verified,false);assert.deepEqual(f.calls.find(m=>m.op==='desconectar').args,ident);let legacy=0;const route=createHouseRouter(f.host,()=>f.bridge,()=>false,()=>legacy++);assert.equal((await(await route({acao:'comando',texto:'ligar Light'})).json()).ok,false);assert.equal(legacy,0);});
 await test('failed native unlink still hides/clears local controls',async()=>{const f=fixture({disconnectFailure:true});await f.bridge.refresh();await assert.rejects(f.bridge.disconnect(),/revoke_failed/);assert.equal(f.clears,1);assert.equal(f.bridge.getState().verified,false);});
 await test('native command carries account and house ID; no legacy fallback',async()=>{const f=fixture();await f.bridge.refresh();let legacy=0;const route=createHouseRouter(f.host,()=>f.bridge,()=>false,()=>legacy++);assert.equal((await(await route({acao:'comando',texto:'ligar Light',googleDeviceId:'device-1'})).json()).ok,true);assert.deepEqual(f.calls.find(m=>m.op==='ligar').args,{...ident,dispositivo:'device-1'});assert.equal(legacy,0);});
 await test('unconfirmed execution is not success',async()=>{const f=fixture({confirmed:false});await f.bridge.refresh();const route=createHouseRouter(f.host,()=>f.bridge,()=>true,()=>{throw Error('legacy');});const result=await(await route({acao:'comando',texto:'ativar cena Night'})).json();assert.equal(result.ok,false);assert.equal(result.enviado,true);assert.equal(result.confirmado,false);});
 await test('unsupported scene operation is never sent',async()=>{const f=fixture({operations:operations.filter(o=>o!=='executarCena')});await f.bridge.refresh();const route=createHouseRouter(f.host,()=>f.bridge,()=>true,()=>{});assert.equal((await(await route({acao:'comando',texto:'ativar cena Night'})).json()).ok,false);assert(!f.calls.some(m=>m.op==='executarCena'));});
 await test('account changed during native response invalidates result',async()=>{let held,who='one';const host={setTimeout,clearTimeout,webkit:{messageHandlers:{felyx:{postMessage:m=>held=m}}}};const b=createBridge(host,{getOwner:()=>who});const promise=b.status();who='two';host.felyxGoogleHomeResposta(held.id,{ok:true,houseContractVersion:3,operations,conectado:true,...ident});await assert.rejects(promise,/conta do aplicativo mudou/);assert.equal(b.getState().verified,false);});
 await test('cancel rejects all pending work immediately',async()=>{let held;const host={setTimeout,clearTimeout,webkit:{messageHandlers:{felyx:{postMessage:m=>held=m}}}};const b=createBridge(host);const waiting=b.status();b.cancel();await assert.rejects(waiting,/sessão da casa mudou/);host.felyxGoogleHomeResposta(held.id,{ok:true,conectado:true,...ident,operations,houseContractVersion:3});assert.equal(b.getState().verified,false);});
 await test('late error from old import does not erase newly verified account',async()=>{
  let owner='old',rejectOld,notifyImport;const started=new Promise(resolve=>notifyImport=resolve);
  const host={setTimeout,clearTimeout,webkit:{messageHandlers:{felyx:{postMessage(m){const response=m.op==='listar'?{ok:true,...ident,dispositivos:[],cenas:[]}:{ok:true,disponivel:true,conectado:true,...ident,houseContractVersion:3,operations};queueMicrotask(()=>host.felyxGoogleHomeResposta(m.id,response));}}}}};
  const bridge=createBridge(host,{getOwner:()=>owner,getBinding:()=>({provider:'google',...ident}),onImport:()=>{if(owner==='old'){notifyImport();return new Promise((_,reject)=>rejectOld=reject);}}});
  const old=bridge.connect();await started;bridge.cancel();owner='new';await bridge.connect();assert.equal(bridge.getState().verified,true);rejectOld(Error('old import failed'));await assert.rejects(old,/old import failed/);assert.equal(bridge.getState().verified,true);
 });
 const choices=[{structureId:'house-1',displayName:'First'},{structureId:'house-2',displayName:'Second'}];
 const selectionReply=(m,r)=>m.op==='conectar'?{ok:true,conectado:false,houseContractVersion:3,operations:[...operations,'selecionarCasa'],requiresStructureSelection:true,structures:choices}:m.op==='selecionarCasa'?{ok:true,conectado:true,...ident,structureId:'house-2',houseContractVersion:3,operations:[...operations,'selecionarCasa']}:m.op==='listar'?{...r,structureId:'house-2'}:r;
 await test('two houses require explicit choice and use selected ID without OAuth again',async()=>{let offered;const f=fixture({reply:selectionReply,selectHouse:homes=>{offered=homes;return 'house-2';}});await f.bridge.connect();assert.deepEqual(offered,choices);assert.equal(f.bridge.getState().structureId,'house-2');assert.equal(f.bridge.getState().verified,true);assert.equal(f.calls.filter(m=>m.op==='conectar').length,1);assert.deepEqual(f.calls.find(m=>m.op==='selecionarCasa').args,{structureId:'house-2'});assert.equal(f.calls.find(m=>m.op==='listar').args.structureId,'house-2');});
 await test('cancel house selection sends no selection and imports nothing',async()=>{const f=fixture({reply:selectionReply,selectHouse:()=>null});assert.equal((await f.bridge.connect()).cancelled,true);assert.equal(f.imports,0);assert(!f.calls.some(m=>m.op==='selecionarCasa'));assert.equal(f.bridge.getState().verified,false);});
 await test('missing selection operation fails without displaying picker',async()=>{let asked=false;const f=fixture({reply:(m,r)=>{const value=selectionReply(m,r);if(m.op==='conectar')value.operations=operations;return value;},selectHouse:()=>{asked=true;return 'house-2';}});await assert.rejects(f.bridge.connect(),/seleção de casa não está disponível/);assert.equal(asked,false);assert.equal(f.imports,0);});
 await test('picker cannot select an ID absent from authorized list',async()=>{const f=fixture({reply:selectionReply,selectHouse:()=> 'foreign'});await assert.rejects(f.bridge.connect(),/uma das casas autorizadas/);assert(!f.calls.some(m=>m.op==='selecionarCasa'));});
 await test('account change while choosing discards selection',async()=>{let f;f=fixture({reply:selectionReply,selectHouse:()=>{f.setOwner('new');return 'house-2';}});await assert.rejects(f.bridge.connect(),/sessão da casa mudou/);assert(!f.calls.some(m=>m.op==='selecionarCasa'));assert.equal(f.imports,0);});
 await test('account change before native selected response discards result',async()=>{let f;f=fixture({reply:(m,r)=>{if(m.op==='selecionarCasa')f.setOwner('new');return selectionReply(m,r);},selectHouse:()=> 'house-2'});await assert.rejects(f.bridge.connect(),/conta do aplicativo mudou/);assert.equal(f.imports,0);assert.equal(f.bridge.getState().verified,false);});
 await test('native cannot substitute another house after explicit selection',async()=>{const f=fixture({reply:(m,r)=>{const value=selectionReply(m,r);if(m.op==='selecionarCasa')value.structureId='wrong-house';return value;},selectHouse:()=> 'house-2'});await assert.rejects(f.bridge.connect(),/não confirmou a casa selecionada/);assert.equal(f.imports,0);});
 await test('all Full scripts parse and use strict shared controller',async()=>{for(const app of ['app']){const html=fs.readFileSync(path.join(root,app,'full.html'),'utf8');for(const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))if(match[1].trim())new vm.Script(match[1]);assert(html.includes('data-google-house="unlinked"'));assert(html.includes('VinciGoogleHouseUI.install'));assert(!html.includes('Google Home'));assert(!html.includes('id="ghomeTxt"'));assert(!/<script src="[^\"]*(atualizar-casa|controle-co-ui)\.js/.test(html));assert(html.includes('googleDeviceId:t.googleDeviceId'));assert(html.includes('if(window.VinciGoogleHouseAllowed?.()!==true){gridEl.replaceChildren()'));}});
 await test('preference identity preserves distinct Google IDs',async()=>{for(const app of ['app']){const module=require('../'+app+'/duo-house-v2.js');assert.notEqual(module.key({n:'Twin',f:'ligar Twin',googleDeviceId:'one'}),module.key({n:'Twin',f:'ligar Twin',googleDeviceId:'two'}));}});
 console.log('24 isolated contract cases PASS; no network, real account or device access.');
})().catch(error=>{console.error(error);process.exitCode=1;});
