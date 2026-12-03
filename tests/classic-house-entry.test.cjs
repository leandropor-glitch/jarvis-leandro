const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
for(const app of ['app','app-leda','app-leo']){
 const html=fs.readFileSync(`${app}/index.html`,'utf8');
 const render=html.slice(html.indexOf('function renderCasa(){'),html.indexOf("$$('[data-f]')",html.indexOf('function renderCasa(){')));
 const load=html.slice(html.indexOf('async function carregarCasa(force){'),html.indexOf('function estadoCasa(',html.indexOf('async function carregarCasa(force){')));
 const command=html.slice(html.indexOf('async function comandar('),html.indexOf('/* ---------- controle remoto:',html.indexOf('async function comandar(')));
 function env(session){
  const nodes=Object.fromEntries(['tiles','devs','favs','aCenas','roomChips','rcBotoes','remote','casaConta'].map(id=>[id,{children:[{tagName:'BUTTON',textContent:'Cama'}],hidden:false,replaceChildren(){this.children=[]},append(el){this.children.push(el)}}]));
  const calls=[];
  const ctx={sessao:session,casa:{cenas:['Cama'],aparelhos:[{nome:'Cama'}]},document:{getElementById:id=>nodes[id],createElement:tagName=>({tagName,style:{}})},estadoCasa:(...a)=>calls.push(['state',...a]),api:()=>{throw Error('Não pode consultar/acionar casa pela entrada')},toast:()=>{},irParaGen:()=>calls.push(['full'])};
  vm.createContext(ctx);vm.runInContext(render+'\n'+load+'\n'+command,ctx);return {ctx,nodes,calls};
 }
 test(`${app}: cache antigo não recria controles sem vínculo`,async()=>{
  const {ctx,nodes}=env({token:'fixture-only'});await ctx.carregarCasa();
  assert.equal(ctx.casa,null);for(const id of ['devs','favs','aCenas','roomChips','rcBotoes'])assert.equal(nodes[id].children.length,0);
  assert(!nodes.tiles.children.some(x=>x.tagName==='BUTTON'));assert.equal(nodes.remote.hidden,true);
  assert(nodes.tiles.children.some(x=>x.tagName==='a'&&x.href==='full.html'));
 });
 test(`${app}: entrada sem sessão não cria controle ou link autenticado`,()=>{
  const {ctx,nodes}=env(null);ctx.renderCasa();assert.equal(nodes.tiles.children.length,1);assert.equal(nodes.tiles.children[0].tagName,'p');
 });
 test(`${app}: atalho legado não aciona a ponte e encaminha ao aplicativo`,async()=>{
  const {ctx,calls}=env({token:'fixture-only'});await ctx.comandar('desligar Cama');assert(calls.some(x=>x[0]==='full'));
 });
 test(`${app}: login continua encaminhando ao Full`,()=>assert(html.includes("location.replace('full.html?' + q.toString())")));
}
