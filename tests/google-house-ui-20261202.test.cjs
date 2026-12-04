'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const googleHouse=require('../app/duo-google-house.js');
const ops=['status','conectar','desconectar','listar','estado','ligar','desligar'];
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function setup({product='felyx',native=true,version=3,stored=false,session=true}={}){
 const elements=new Map(),store=new Map(),calls=[],listeners={},docListeners={};let linked=false,cleared=0,imported=0,locked=0,currentSession=session?'token':'';
 function element(id){const el={id,hidden:false,disabled:false,textContent:'',dataset:{},style:{},children:[],handlers:{},open:false,before(node){elements.set(node.id,node)},remove(){elements.delete(el.id)},appendChild(c){el.children.push(c);return c},append(...c){el.children.push(...c)},addEventListener(n,fn){el.handlers[n]=fn},setAttribute(){},focus(){},showModal(){el.open=true},close(){el.open=false}};return el;}
 for(const id of ['ghomeBtn','ghome','editBtn','googleHouseNotice','ghomeTxt','ghomeEmail'])elements.set(id,element(id));
 store.set(product+'.house.owner.v2','phone-123');
 const key=product+'.google.house.v2:phone-123';
 if(stored){linked=true;store.set(key,JSON.stringify({provider:'google',email:'owner@example.test',structureId:'house-1'}));}
 const doc={documentElement:{dataset:{}},getElementById:id=>elements.get(id),createElement:()=>element(''),body:{appendChild(dialog){/* 04/12: confirmação dentro da página; o teste aperta Desvincular Google */const ok=dialog.children.find(c=>c.id==='googleUnlinkConfirmOk');queueMicrotask(()=>ok.handlers.click());}},addEventListener:(name,fn)=>docListeners[name]=fn,visibilityState:'visible'};
 const host={document:doc,setTimeout,clearTimeout,confirm:()=>true,addEventListener:(name,fn)=>listeners[name]=fn,localStorage:{getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value),removeItem:key=>store.delete(key)},VinciGoogleHouse:googleHouse};
 if(native)host.webkit={messageHandlers:{felyx:{postMessage(m){calls.push(m);let response;
 if(m.op==='conectar')linked=true;
 if(m.op==='desconectar')linked=false;
 response=m.op==='listar'?{ok:true,email:'owner@example.test',structureId:'house-1',dispositivos:[{id:'allowed-device',nome:'Light',liga_desliga:true},{id:'unsupported-device',nome:'Sensor',liga_desliga:false}],cenas:[]}:{ok:true,disponivel:true,conectado:linked,houseContractVersion:version,operations:ops,...(linked?{email:'owner@example.test',structureId:'house-1'}:{})};
 queueMicrotask(()=>host.felyxGoogleHomeResposta(m.id,response));
 }}}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../app/google-house-ui.js'),'utf8'),{window:host,Promise});
 const result=host.VinciGoogleHouseUI.install({product,getSession:()=>currentSession,lock:()=>locked++,render:()=>{},clear:()=>cleared++,import:()=>imported++});
 return {host,doc,elements,store,calls,key,result,listeners,docListeners,setSession:value=>currentSession=value,get cleared(){return cleared},get imported(){return imported},get locked(){return locked}};
}
(async()=>{
 for(const product of ['felyx','leda','leo']){
  const web=setup({product,native:false,stored:true});await flush();assert(web.elements.get('ghomeBtn').hidden);assert(web.elements.get('atualizarBtn').hidden);assert(web.elements.get('editBtn').hidden);assert.equal(web.result.allowed(),false);assert.equal(web.imported,0);assert.equal(web.elements.has('ghomeTxt'),false);
  const old=setup({product,version:2,stored:true});await flush();assert(old.elements.get('ghomeBtn').hidden);assert.equal(old.imported,0);
  const current=setup({product,stored:true});await flush();assert.equal(current.result.allowed(),false);assert.equal(current.elements.get('ghomeBtn').textContent,'Vincular Google');assert.equal(current.imported,0);
  await current.elements.get('ghomeBtn').onclick();assert.equal(current.result.allowed(),true);assert(current.host.VinciGoogleHousePermittedTile({googleDeviceId:'allowed-device'}));assert.equal(current.host.VinciGoogleHousePermittedTile({googleDeviceId:'unsupported-device'}),false);assert.equal(current.host.VinciGoogleHousePermittedTile({googleDeviceId:'foreign-device'}),false);assert.equal(current.host.VinciGoogleHousePermittedTile({n:'Cama'}),false);assert.equal(current.elements.get('ghomeBtn').textContent,'Desvincular Google');assert.equal(current.elements.get('atualizarBtn').hidden,false);assert.equal(current.elements.get('editBtn').hidden,false);assert.equal(JSON.parse(current.store.get(current.key)).contractVersion,3);
  await current.elements.get('ghomeBtn').onclick();assert.equal(current.result.allowed(),false);assert.equal(current.elements.get('atualizarBtn').hidden,true);assert.equal(current.elements.get('editBtn').hidden,true);assert.equal(JSON.parse(current.store.get(current.key)).disconnected,true);assert.equal(current.cleared,2);
  assert(![...current.store.keys()].some(k=>k.startsWith((product==='felyx'?'leda':'felyx')+'.')));
  const login=setup({product,session:false});await flush();assert(login.elements.get('ghomeBtn').hidden);login.setSession('new-token');login.host.VinciGoogleHouseAccountChanged();await flush();assert.equal(login.elements.get('ghomeBtn').hidden,false);
  console.log('PASS',product,': no native, old native, stale cache, link/import, unlink, product isolation and login without reload');
 }
 console.log('21 isolated UI cases PASS; no browser, network, account or real device access.');
})().catch(e=>{console.error(e);process.exitCode=1;});
