const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const E=require('../app-assets/house-editor.js');
assert.deepEqual(E.move(['device','scene','device2'],0,2),['scene','device2','device']);
let saved=0,rendered=0,room='',floor='',order=[];
const tiles=[{n:'Luz',s:'Sala'},{n:'Cena',s:'Sala'}],salas={pavimentos:['Térreo','Subsolo'],pavDe:{}};
const b={getTiles:()=>tiles,getRooms:()=>['Sala','Salão'],getSalas:()=>salas,save:()=>saved++,render:()=>rendered++,setRoom:r=>room=r,setFloor:f=>floor=f,preferences:{setRoomOrder:o=>order=o},reorder:(a,z)=>{tiles.splice(0,tiles.length,...E.move(tiles,a,z));}};
assert(E.applyDrop({type:'tile',index:0},{type:'tile',index:1},b));assert.equal(tiles[0].n,'Cena');
assert(E.applyDrop({type:'tile',index:0},{type:'room',name:'Salão'},b));assert.equal(tiles[0].s,'Salão');
assert(E.applyDrop({type:'room',name:'Salão'},{type:'floor',name:'Subsolo'},b));assert.equal(salas.pavDe['Salão'],'Subsolo');
assert(E.applyDrop({type:'floor',name:'Subsolo'},{type:'floor',name:'Térreo'},b));assert.deepEqual(salas.pavimentos,['Subsolo','Térreo']);
assert(E.applyDrop({type:'room',name:'Salão'},{type:'room',name:'Sala'},b));assert.deepEqual(order,['Salão','Sala']);
assert.equal(E.applyDrop({type:'room',name:'Favoritos'},{type:'floor',name:'Subsolo'},b),false);
for(const [app,profile] of [['app','felyx.sessao'],['app-leo','leo.sessao'],['app-leda','leda.sessao']]){
 const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
 const load=()=>{const c={window:{localStorage:storage},module:{exports:{}}};vm.runInNewContext(fs.readFileSync(`${app}/duo-house-v2.js`,'utf8'),c);return c.module.exports;};let api=load();
 storage.setItem(profile,JSON.stringify({token:'a',telefone:'5521000001803'}));api.syncOwner('a',storage);
 api.prepareSave([{n:'Cena',f:'ativar cena teste',s:'Salão'},{n:'Luz',f:'ligar teste',s:'Sala'}]);api.setRoomOrder(['Salão','Sala']);
 storage.setItem(profile.replace('.sessao','.salas.v1'),JSON.stringify(salas));
 // Reload module and reverse provider import: edited order remains.
 api=load();assert.equal(api.importTiles([{n:'Luz',f:'ligar teste'},{n:'Cena',f:'ativar cena teste'}],[])[0].n,'Cena');
 assert.equal(api.orderedRooms(['Sala','Salão'])[0],'Salão');
 // Fresh session same authenticated phone retains stable owner.
 storage.setItem(profile,JSON.stringify({token:'a2',telefone:'5521000001803'}));assert.equal(api.syncOwner('a2',storage),false);
 assert.equal(api.importTiles([{n:'Luz',f:'ligar teste'},{n:'Cena',f:'ativar cena teste'}],[])[0].s,'Salão');
 storage.setItem(profile,JSON.stringify({token:'b',telefone:'5521000002915'}));api.syncOwner('b',storage);assert.equal(storage.getItem(profile.replace('.sessao','.salas.v1')),null);
 assert.equal(api.importTiles([{n:'Luz',f:'ligar teste'},{n:'Cena',f:'ativar cena teste'}],[])[0].n,'Luz');
 api.setRoomOrder(['Sala','Salão']);
 storage.setItem(profile,JSON.stringify({token:'a3',telefone:'5521000001803'}));api.syncOwner('a3',storage);
 assert.equal(api.orderedRooms(['Sala','Salão'])[0],'Salão');assert.deepEqual(JSON.parse(storage.getItem(profile.replace('.sessao','.salas.v1'))),salas);
 assert.match(api.account('mismatched',storage),/^session-/);
 const html=fs.readFileSync(`${app}/full.html`,'utf8');let count=0;for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)){if(m[1].trim()){new Function(m[1]);count++;}}
 assert(html.includes('house-editor.js?v=20261128-edit1'));assert(html.includes("if(resposta===null)return"));console.log(app+': PASS order/reload/relogin/owner-isolation/floor-snapshot; '+count+' inline scripts parse');
}
console.log('PASS mixed tile order, tile-to-room, room-to-floor, room/floor order, protected virtual room. No network or device commands. UI touch/mouse/Concluir still require real-browser validation.');
