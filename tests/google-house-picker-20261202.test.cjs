'use strict';
const assert=require('node:assert/strict');
const {createHousePicker}=require('../app/google-house-ui.js');
function documentFixture(){
 const doc={activeElement:{focus(){}}};
 function element(tag){return {tag,children:[],attributes:{},listeners:{},style:{},open:false,appendChild(child){this.children.push(child);child.parent=this;},setAttribute(key,value){this.attributes[key]=value},addEventListener(name,fn){this.listeners[name]=fn},focus(){},showModal(){this.open=true},close(){this.open=false;this.listeners.close?.()},remove(){this.removed=true;},click(){this.listeners.click?.()}};}
 doc.createElement=element;doc.body=element('body');return doc;
}
(async()=>{
 const doc=documentFixture(),picker=createHousePicker({document:doc}),homes=[{structureId:'one',displayName:'<img src=x onerror=alert(1)>'},{structureId:'two',displayName:'Casa 2'}];
 let current=true;
 const first=picker.select(homes,()=>current),dialog=doc.body.children.at(-1),buttons=dialog.children.filter(c=>c.tag==='button');
 assert.equal(dialog.attributes['aria-labelledby'],'googleHousePickerTitle');assert.equal(buttons[0].textContent,homes[0].displayName);assert.equal(buttons[0].innerHTML,undefined);buttons[1].click();assert.equal(await first,'two');assert(dialog.removed);
 const cancelled=picker.select(homes),cancelDialog=doc.body.children.at(-1);cancelDialog.children.at(-1).click();assert.equal(await cancelled,null);assert(cancelDialog.removed);
 const escape=picker.select(homes),escapeDialog=doc.body.children.at(-1);let prevented=false;escapeDialog.listeners.cancel({preventDefault(){prevented=true}});assert.equal(await escape,null);assert(prevented);
 const stale=picker.select(homes,()=>current);const staleDialog=doc.body.children.at(-1);current=false;staleDialog.children.find(c=>c.tag==='button').click();assert.equal(await stale,null);
 current=true;const unloaded=picker.select(homes);picker.cancel();assert.equal(await unloaded,null);assert(doc.body.children.at(-1).removed);
 console.log('PASS picker: explicit selected ID, textContent safety, Cancelar, Escape, owner/generation invalidation, lifecycle cancellation. No browser or network.');
})().catch(e=>{console.error(e);process.exitCode=1;});
