const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.dataset={};this.className='';}
 append(...els){for(const el of els){el.parentNode=this;this.children.push(el)}}
 prepend(el){el.parentNode=this;this.children.unshift(el)}
 replaceChildren(...els){this.children=[];this.append(...els)}
 setAttribute(k,v){this.attrs[k]=v}
 setPointerCapture(){}
 closest(){return this.dataset.houseRow!==undefined?this:this.parentNode?.closest()}
}
const root = new Element('div'), storage = new Map();
const context={window:{},document:{createElement:tag=>new Element(tag)},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
vm.runInNewContext(fs.readFileSync('app-paola/house-editor.js','utf8'),context);
const api=context.window.PaolaHouseEditor;
const entries=[['Dispositivos',[{id:'bed',name:'Cama',room:'Quarto',floor:'Térreo'}]],['Cenas',[{id:'night',name:'Boa noite',room:'Quarto',floor:'Térreo'}]]];
const all=(el)=>[el,...el.children.flatMap(all)];
const find=(tag,text)=>all(root).find(x=>x.tagName===tag&&x.textContent===text);
api.mount(root,entries,'account-a');
find('button','Editar organização').onclick();
assert(find('button','Concluir edição'));
const floorForm = all(root).find(x=>x.tagName==='form'&&x.children.some(c=>c.textContent==='Adicionar pavimento'));
floorForm.children[0].value='Subsolo';floorForm.onsubmit({preventDefault(){}});
const roomFloor=all(root).find(x=>x.tagName==='select'&&x.children.some(c=>c.value==='Subsolo'));roomFloor.value='Subsolo';roomFloor.onchange();
assert.equal(JSON.parse(storage.get('paola.house-layout.v1:account-a')).rooms[0].floor,'Subsolo');

// Move a scene before a device; types stay mixed and stable on re-import.
const rows=all(root).filter(x=>x.className==='house-editor-row');
const sceneRow=rows.at(-1);
sceneRow.children.find(x=>x.tagName==='button'&&x.attrs['aria-label']==='Mover para antes').onclick();
assert.equal(JSON.parse(storage.get('paola.house-layout.v1:account-a')).items[0].id,'Cenas:night');
find('button','Concluir edição').onclick();
api.mount(root,entries,'account-a');
assert.equal(all(root).filter(x=>x.tagName==='span')[0].textContent,'Boa noite');
api.mount(root,entries,'account-b');
assert.equal(all(root).filter(x=>x.tagName==='span')[0].textContent,'Cama');
assert.equal(storage.has('paola.house-layout.v1:account-b'),false);
api.mount(root,entries,'');find('button','Editar organização').onclick();find('button','Concluir edição').onclick();
assert(find('button','Concluir edição'),'Without authenticated owner, do not pretend to save');
const before=api.normalize(entries).map(x=>x.id).join();
const reversed=api.normalize(entries.map(([kind,items])=>[kind,[...items].reverse()])).map(x=>x.id).join();assert.equal(before,reversed);
// Saved room-to-floor assignment beats original provider floor on every import.
api.mount(root,entries,'account-a');find('button','Editar organização').onclick();
let floorName=all(root).find(x=>x.tagName==='input'&&x.value==='Subsolo');
floorName.value='Pavimento 1';floorName.onchange();
api.mount(root,entries,'account-a');find('button','Editar organização').onclick();
assert(!all(root).some(x=>x.tagName==='input'&&x.value==='Subsolo'),'Renamed floor must not reappear');
assert.equal(all(root).find(x=>x.tagName==='select').value,'Pavimento 1');
// Pointer drop: room onto another floor, with original provider metadata unchanged.
const roomRow=all(root).find(x=>x.dataset.houseRoom==='Quarto');
const targetFloor=all(root).find(x=>x.dataset.houseFloor==='Térreo');
context.document.elementFromPoint=()=>targetFloor;
const handle=roomRow.children.find(x=>x.className==='house-drag-handle');
handle.onpointerdown({button:0,pointerId:1,preventDefault(){}});
handle.onpointermove({clientX:50,clientY:50});handle.onpointerup();
api.mount(root,entries,'account-a');find('button','Editar organização').onclick();
assert.equal(all(root).find(x=>x.tagName==='select').value,'Térreo','Room floor drop persists on reload');
// Rename a room and ensure every item follows it across reload.
let roomName=all(root).find(x=>x.tagName==='input'&&x.value==='Quarto');roomName.value='Suíte';roomName.onchange();
api.mount(root,entries,'account-a');find('button','Editar organização').onclick();
assert(!all(root).some(x=>x.tagName==='input'&&x.value==='Quarto'));
assert(all(root).filter(x=>x.tagName==='select').slice(1).every(x=>x.value==='Suíte'));
console.log('PASS Paola: edit/conclude, mixed order, restore, account isolation, no-owner safe refusal, stable IDs');
