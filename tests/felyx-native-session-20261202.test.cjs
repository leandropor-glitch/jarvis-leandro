const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {syncNativeSession}=require('../app/google-house-ui.js');
for(const [product,file] of [['felyx','app/full.html'],['felyx','app/next-update.html'],['leda','app-leda/full.html'],['leo','app-leo/full.html']]){
 const html=fs.readFileSync(path.join(__dirname,'..',file),'utf8');
 test(file+': all inline scripts parse',()=>{for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){if(!/\bsrc=/.test(m[1])&&!/application\/ld\+json/.test(m[1]))new vm.Script(m[2]);}});
 test(file+': login and expiry reach native before house recheck',()=>{
 const fn=html.match(/function salvarSessao\(t,telefone\)\{[\s\S]*?\n\}/)[0],data=new Map(),events=[];
 const localStorage={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)||null,removeItem:k=>data.delete(k)};
 const context={localStorage,document:{getElementById:()=>null},VinciGoogleHouseUI:{syncNativeSession},window:{localStorage,webkit:{messageHandlers:{felyx:{postMessage:m=>events.push(['ios',m])}}},FelyxAndroid:{evento:s=>events.push(['android',JSON.parse(s)])}},syncMatrixOwner:()=>{events.push(['house-check']);return false}};
 vm.createContext(context);vm.runInContext(fn+';salvarSessao("new-account-token","+55 21 123");',context);
 assert.equal(events[0][1].tipo,'login');assert.equal(events[0][1].token,'new-account-token');assert.equal(events[1][1].tipo,'login');assert.equal(events[2][0],'house-check');assert.equal(JSON.parse(data.get(product+'.sessao')).telefone,'5521123');
 events.length=0;vm.runInContext('salvarSessao("");',context);assert.equal(events[0][1].tipo,'logout');assert.equal(events[1][1].tipo,'logout');assert.equal(events[2][0],'house-check');assert.equal(data.has(product+'.sessao'),false);assert.equal(data.has(product+'_sessao'),false);
 });
}
