'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const google = require('../app/duo-google-house.js');

const apple = 'gh4_' + 'a'.repeat(64);
const orange = 'gh4_' + 'b'.repeat(64);
const structureId = 'house-a';
const operations = ['status','conectar','selecionarCasa','listar','desconectar','ligar','desligar'];
const lamp = {id:'test-lamp',nome:'Luz de teste',liga_desliga:true};
const v4 = {contractVersion:4,accountId:apple,structureId};
const v3 = {contractVersion:3,email:'teste@example.invalid',structureId};
const options = [{structureId,displayName:'Casa A'},{structureId:'house-b',displayName:'Casa B'}];

function fixture(overrides={}) {
 const state = {subject:apple,house:structureId,email:null,connected:false,owner:'review-one',version:4};
 const log = [], imports = [];
 const bindings = new Map();
 function response(op,args) {
  const common = {ok:true,disponivel:true,conectado:state.connected,houseContractVersion:state.version,operations};
  const subject = state.version===4 ? {accountId:state.subject} : {};
  const identity = {...subject,structureId:state.house,...(state.email===null?{}:{email:state.email})};
  if(op==='conectar' && overrides.choose) return {...common,...subject,requiresStructureSelection:true,structures:options};
  if(op==='conectar' || op==='selecionarCasa') {
   state.connected = true;
   if(op==='selecionarCasa') {state.house=args.structureId;identity.structureId=args.structureId;}
   return {...common,conectado:true,...identity,casa:'Casa vinculada'};
  }
  if(op==='listar')return {...common,...identity,dispositivos:[lamp],cenas:[]};
  if(op==='desconectar'){state.connected=false;return {...common,conectado:false};}
  if(op==='ligar')return {ok:true,confirmado:true,...identity};
  return state.connected?{...common,...identity,casa:'Casa vinculada'}:common;
 }
 const host = {setTimeout,clearTimeout,confirm:()=>true,webkit:{messageHandlers:{felyx:{postMessage(msg) {
  log.push(msg);
  const packet = response(msg.op,msg.args);
  const deliver = () => host.felyxGoogleHomeResposta(msg.id,overrides.reply?.(msg,packet)??packet);
  if(overrides.hold?.(msg,deliver))return;
  queueMicrotask(deliver);
 }}}}};
 const bridge = google.createBridge(host,{
  getOwner:()=>state.owner,getBinding:()=>bindings.get(state.owner)||{},
  selectHouse:overrides.choose,
  onDisconnectIntent:()=>bindings.set(state.owner,{disconnected:true}),
  onImport:(items,{reset})=>{
   imports.push({items,reset});
   bindings.set(state.owner,{provider:'google',...bridge.getState()});
  }
 } );
 host.VinciGoogleHouseAllowed=()=>bridge.getState().verified;
 const route=google.createHouseRouter(host,()=>bridge,()=>true,()=>{throw Error('unexpected fallback');});
 return {state,log,bindings,imports,host,bridge,route};
}

test('v4 compares provider account and structure, v3 still compares email and structure',()=>{
 assert.equal(google.sameIdentity(v4,{...v4,email:'optional@example.invalid'}),true);
 assert.equal(google.sameIdentity(v4,{...v4,accountId:orange}),false);
 assert.equal(google.sameIdentity(v4,{...v4,structureId:'house-b'}),false);
 assert.equal(google.sameIdentity(v3,{email:v3.email,structureId}),true);
 assert.equal(google.sameIdentity(v3,{...v3,email:undefined}),false);
 assert.equal(google.sameIdentity(v3,{...v4,email:v3.email}),false);
 assert.equal(google.sameIdentity(v4,{...v3,accountId:apple}),false);
 for(const accountId of [null,'','opaque-id','gh4_'+('Z'.repeat(64)),'gh4_'+('a'.repeat(63))]) {
  assert.equal(google.sameIdentity({...v4,accountId,email:v3.email},{...v4,accountId,email:v3.email}),false);
 }
});
test('an authorized house imports without metadata, refresh and commands use only the verified pair',async()=>{
 const f=fixture();
 await f.bridge.connect();
 assert.equal(f.bridge.getState().verified,true);
 assert.equal(f.bridge.getInventory().dispositivos[0].id,lamp.id);
 assert.equal(f.bridge.getState().email,'');
 await f.bridge.refresh();
 const result=await (await f.route({acao:'comando',googleDeviceId:lamp.id,texto:'ligar Luz de teste'})).json();
 assert.equal(result.ok,true);
 assert.deepEqual(f.log.find(r=>r.op==='listar').args,{accountId:apple,structureId});
 assert.deepEqual(f.log.find(r=>r.op==='ligar').args,{accountId:apple,structureId,dispositivo:lamp.id});
 await f.bridge.disconnect();
 assert.deepEqual(f.log.find(r=>r.op==='desconectar').args,{accountId:apple,structureId});
 assert.equal(f.bridge.getState().verified,false);
});
test('multiple authorized homes are shown and the chosen structure is bound to that principal',async()=>{
 const f=fixture({choose:offered=>{assert.deepEqual(offered,options);return options[1].structureId;}});
 await f.bridge.connect();
 assert.equal(f.bridge.getState().structureId,'house-b');
 assert.deepEqual(f.log.find(r=>r.op==='selecionarCasa').args,{accountId:apple,structureId:'house-b'});
 assert.deepEqual(f.log.find(r=>r.op==='listar').args,{accountId:apple,structureId:'house-b'});
});
test('foreign selection subject and missing picker identity never import the house',async()=>{
 for(const phase of ['conectar','selecionarCasa']) {
  const f=fixture({choose:()=>structureId,reply:(q,r)=>q.op===phase?{...r,accountId:phase==='conectar'?'':orange}:r});
  await assert.rejects(f.bridge.connect());
  assert.equal(f.log.some(q=>q.op==='listar'),false);
  assert.equal(f.bridge.getState().verified,false);
 }
});
test('malformed v4 metadata cannot fall back to email even if email matches',async()=>{
 const f=fixture();
 f.state.email=v3.email;f.state.subject='invalid';
 await assert.rejects(f.bridge.connect());
 assert.equal(f.imports.length,0);
 assert.equal(f.bridge.getInventory(),null);
});
test('a cached v3 binding and a different v4 account sharing the house are each insufficient',async()=>{
 const f=fixture();
 f.state.connected=true;f.state.email=v3.email;
 for(const cached of [v3,{...v4,accountId:orange},{...v4,structureId:'house-b'}]){
  f.bindings.set(f.state.owner,{provider:'google',...cached});
  assert.equal((await f.bridge.status()).connected,false);
  await assert.rejects(f.bridge.refresh());
 }
 assert.equal(f.log.some(q=>q.op==='listar'),false);
 assert.equal(f.bridge.getInventory(),null);
});
test('foreign inventory after switching Google principals is refused even with identical homes and emails',async()=>{
 let foreign=false;
 const f=fixture({reply:(q,r)=>q.op==='listar'&&foreign?{...r,accountId:orange}:r});
 f.state.email=v3.email;await f.bridge.connect();foreign=true;
 const result=await (await f.route({acao:'comando',googleDeviceId:lamp.id,texto:'ligar Luz'})).json();
 assert.equal(result.ok,false);
 assert.equal(f.log.some(q=>q.op==='ligar'),false);
 assert.equal(f.bridge.getState().verified,false);
 assert.equal(f.bridge.getInventory(),null);
});
test('a v4 command is confirmed only by the identical Google account and structure',async()=>{
 for(const result of [{accountId:orange,structureId},{accountId:apple,structureId:'house-b'},{}]){
  const f=fixture({reply:(q,r)=>q.op==='ligar'?{ok:true,confirmado:true,...result}:r});
  await f.bridge.connect();
  const command=await (await f.route({acao:'comando',googleDeviceId:lamp.id,texto:'ligar Luz'})).json();
  assert.equal(command.ok,false);
  assert.notEqual(command.confirmado,true);
  assert.equal(f.log.filter(q=>q.op==='ligar').length,1);
 }
});
test('revocation and VINCI account changes invalidate inventory and outstanding callbacks',async()=>{
 let release,arrived;
 const waiting=new Promise(resolve=>arrived=resolve);
 const f=fixture({hold:(q,deliver)=>{if(q.op!=='listar'||!release)return false;release=deliver;arrived();return true;}});
 await f.bridge.connect();
 f.state.connected=false;
 assert.equal((await f.bridge.status()).verified,false);
 assert.equal(f.bridge.getInventory(),null);
 f.state.connected=true;release=()=>{};
 const delayed=f.bridge.refresh();
 await waiting;
 f.state.owner='review-two';f.bridge.cancel();release();
 await assert.rejects(delayed);
 assert.equal((await f.bridge.status()).verified,false);
 assert.equal(f.log.filter(q=>q.op==='ligar').length,0);
 assert.equal(f.bridge.getInventory(),null);
});

function installUI(f, product) {
 const elements=new Map(),storage=new Map(),resets=[];
 function node(id){return {id,hidden:false,disabled:false,textContent:'',dataset:{},before(child){elements.set(child.id,child);},remove(){elements.delete(id);}};}
 for(const id of ['ghome','ghomeBtn','editBtn','googleHouseNotice'])elements.set(id,node(id));
 storage.set(product+'.house.owner.v2',f.state.owner);
 const marker=product+'.google.house.v2:'+f.state.owner;
 const host=Object.assign(f.host,{VinciGoogleHouse:google,addEventListener(){},document:{
  documentElement:{dataset:{}},getElementById:id=>elements.get(id),createElement:()=>node(''),addEventListener(){}
 },localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)}});
 vm.runInNewContext(fs.readFileSync(require.resolve('../app/google-house-ui.js'),'utf8'),{window:host,Promise});
 const ui=host.VinciGoogleHouseUI.install({product,getSession:()=>f.state.owner,lock(){},render(){},clear(){},import:(data,account,{reset})=>resets.push(reset)});
 return {host,marker,storage,elements,resets,ui};
}
for(const product of ['felyx','leda','leo']) {
 test(product+' marker survives fresh verification without email and preserves edits when optional email changes',async()=>{
  const f=fixture(),{host,marker,storage,elements,resets,ui}=installUI(f,product);
  await host.VinciGoogleHouseConnect();
  assert.deepEqual(JSON.parse(storage.get(marker)),{provider:'google',contractVersion:4,structureId,accountId:apple,house:'Casa vinculada',disconnected:false});
  assert.equal(host.VinciGoogleHousePermittedTile({googleDeviceId:lamp.id}),true);
  f.state.email='updated@example.invalid';
  await ui.bridge.refresh();
  assert.deepEqual(resets,[true,false]);
  assert.equal([...elements.values()].some(el=>el.textContent.includes(apple)),false);
  f.state.subject=orange;
  await assert.rejects(ui.bridge.refresh());
  assert.equal(ui.allowed(),false);
  assert.equal(host.VinciGoogleHousePermittedTile({googleDeviceId:lamp.id}),false);
  assert.equal(resets.length,2);
 });
}
