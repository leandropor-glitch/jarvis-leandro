const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const handlers={};vm.runInNewContext(fs.readFileSync('app-paola/app-touch.js','utf8'),{document:{addEventListener:(n,f)=>{(handlers[n]??=[]).push(f)}},Math});
let prevented=0;
function emit(name,t,control=false,points=[[20,20]],active=0){const ev={timeStamp:t,cancelable:true,target:{closest:()=>control},touches:points.slice(0,active).map(([clientX,clientY])=>({clientX,clientY})),changedTouches:points.map(([clientX,clientY])=>({clientX,clientY})),preventDefault(){prevented++}};for(const f of handlers[name]||[])f(ev);}
function tap(t,control=false,x=20){emit('touchstart',t,control,[[x,20]],1);emit('touchend',t+40,control,[[x,20]]);}
tap(100);assert.equal(prevented,0,'single tap');tap(220);assert.equal(prevented,1,'double background tap');
emit('touchcancel',300);tap(500,true);tap(620,true);assert.equal(prevented,1,'buttons and inputs still receive both taps');
emit('touchstart',900,false,[[20,20]],1);emit('touchmove',940,false,[[20,150]],1);emit('touchend',970,false,[[20,150]]);assert.equal(prevented,1,'single finger scroll preserved');
tap(1050);assert.equal(prevented,1,'tap after scroll is not cancelled');
emit('touchcancel',1100);tap(1200,false,20);tap(1320,false,160);assert.equal(prevented,1,'distant taps not interpreted as zoom');
emit('touchmove',1500,false,[[0,0],[100,100]],2);assert.equal(prevented,2,'pinch blocked');emit('gesturestart',1600);emit('gesturechange',1650);assert.equal(prevented,4,'WebKit magnification blocked');
emit('touchcancel',1700);emit('touchstart',1800,true,[[20,20]],1);emit('touchmove',1820,true,[[30,40]],1);emit('touchend',1900,true,[[30,40]]);assert.equal(prevented,4,'drag handle events preserved');
const inventory=[];
for(const dir of ['app','app-leda','app-leo','app-paola'])for(const page of dir==='app-paola'?['index.html']:['index.html','full.html']){const h=fs.readFileSync(`${dir}/${page}`,'utf8');assert.match(h,/maximum-scale=1/);assert.match(h,/user-scalable=no/);const css=dir==='app-paola'?fs.readFileSync(`${dir}/paola.css`,'utf8'):h;assert.match(css,/touch-action:\s*manipulation/);inventory.push({dir,page,viewport:true,manipulation:true});}
const pc=fs.readFileSync('app-paola/paola.css','utf8');assert.match(pc,/#central-login input\s*\{[^}]*font-size:16px/);assert.match(fs.readFileSync('app-paola/house-editor.css','utf8'),/\.house-drag-handle\{touch-action:none/);
console.log(JSON.stringify({gestureCases:9,passed:true,inventory,physicalDevice:'pending; not simulated by VM',layout7Viewports:'pending actual browser/device validation'},null,2));
