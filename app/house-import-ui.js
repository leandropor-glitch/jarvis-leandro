/* Etapas "Amazon" e "Google" da casa (onboarding e Ambientes).
 * 04/12/2026 (Leandro): "Importa pela Amazon e Google e opera pelo Google. Descartando as duplicidades dos dispositivos."
 * 1) Amazon: o cliente escolhe os prints do app da Amazon (Dispositivos e cada Rotina); o aparelho lê o texto.
 * 2) Google: vincula a conta e escolhe a casa (o usuário decide; nada automático).
 * 3) Revisão: aparelhos do Google (uma vez só), duplicados descartados, o que só existe na Amazon (sem botão)
 *    e as cenas que o Google consegue rodar. Salvar grava as cenas; tudo é operado pelo Google.
 * Botão que não funciona não aparece: sem a leitura de prints no app, a etapa Amazon some.
 */
(function(root){
'use strict';
const doc=root.document;
function bridge(){return root.VinciGoogleHouseBridge||null;}
function canReadPrints(){const b=bridge();return !!(b&&b.available()&&(b.getState().operations||[]).includes('lerPrints'));}
function el(tag,attrs,...kids){const e=doc.createElement(tag);for(const [k,v] of Object.entries(attrs||{})){if(k==='text')e.textContent=v;else if(k==='style')e.style.cssText=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v);}for(const k of kids)if(k)e.append(k);return e;}
const BTN='display:block;width:100%;margin:10px 0;padding:14px;text-transform:none';
let open=null;
function friendly(e){const t=root.VinciGoogleHouseText;return t?t(e&&e.message||String(e)):'Não consegui concluir agora. Deixa eu dar uma olhadinha aqui.';}
function start(done){
 if(open)return open;
 const dialog=el('dialog',{id:'vinciHouseImport','aria-labelledby':'vhiTitle',style:'color:var(--ink,#f3f3f3);background:var(--panel,#17191d);border:1px solid var(--accent,#a9acb6);border-radius:18px;padding:22px;width:min(92vw,460px);max-height:86vh;overflow:auto;box-sizing:border-box;font:inherit'});
 const title=el('h3',{id:'vhiTitle'}),body=el('div'),note=el('p',{role:'status','aria-live':'polite',style:'min-height:1.2em;opacity:.85'});
 dialog.append(title,body,note);doc.body.appendChild(dialog);
 let amazon={aparelhos:[],rotinas:[]},finished=false;
 const finish=()=>{if(finished)return;finished=true;try{dialog.close();}catch(e){}dialog.remove();open=null;if(typeof done==='function')done();};
 dialog.addEventListener('cancel',ev=>{ev.preventDefault();finish();});
 function screen(t,...kids){title.textContent=t;body.replaceChildren(...kids.filter(Boolean));note.textContent='';}
 function stepAmazon(){
  if(!canReadPrints())return stepGoogle();
  const read=el('button',{type:'button',class:'pb',style:BTN,text:'Escolher prints da Amazon',onclick:async()=>{
   read.disabled=true;note.textContent='Lendo os prints no seu aparelho…';
   try{const r=await bridge().request('lerPrints',{});const telas=(r&&r.telas)||[];const got=root.VinciHouseImport.parseScreens(telas);
    amazon={aparelhos:[...amazon.aparelhos,...got.aparelhos],rotinas:[...amazon.rotinas,...got.rotinas]};
    note.textContent=telas.length?`Li ${telas.length} print(s): ${amazon.aparelhos.length} aparelho(s) e ${amazon.rotinas.length} rotina(s).`:'Nenhum print escolhido.';
    next.textContent=amazon.aparelhos.length||amazon.rotinas.length?'Continuar':'Pular esta etapa';
   }catch(e){note.textContent=friendly(e);}finally{read.disabled=false;}
  }});
  const next=el('button',{type:'button',class:'pb',style:BTN,text:'Pular esta etapa',onclick:()=>stepGoogle()});
  screen('Importar da Amazon',
   el('p',{text:'Abra o app da Amazon e tire prints da lista de Dispositivos e de cada Rotina (abra a rotina e tire o print com as ações). Depois escolha os prints aqui.'}),
   el('p',{style:'opacity:.75',text:'Os prints são lidos no seu aparelho. Depois tudo passa a funcionar pelo Google.'}),read,next);
 }
 function stepGoogle(){
  const b=bridge(),st=b?b.getState():{};
  if(st.verified||st.connected){return stepReview();}
  const link=el('button',{type:'button',class:'pb',style:BTN,text:'Vincular Google',onclick:async()=>{
   link.disabled=true;note.textContent='Abrindo o Google…';
   try{const r=await root.VinciGoogleHouseConnect();if(r&&r.cancelled){note.textContent='Vínculo cancelado.';return;}stepReview();}
   catch(e){note.textContent=friendly(e);}finally{link.disabled=false;}
  }});
  if(!root.VinciGoogleHouseConnect||!b||!b.available()){screen('Vincular Google',el('p',{text:'Atualize o aplicativo para vincular sua conta Google.'}),el('button',{type:'button',class:'pb',style:BTN,text:'Fechar',onclick:finish}));return;}
  screen('Vincular Google',el('p',{text:'Escolha a conta Google e a casa. É pelo Google que o app liga e desliga seus aparelhos.'}),link,
   el('button',{type:'button',class:'pb',style:BTN,text:'Agora não',onclick:finish}));
 }
 async function stepReview(){
  const b=bridge();screen('Sua casa',el('p',{text:'Carregando a casa do Google…'}));
  let inv;try{inv=b.getInventory()||await b.list();}catch(e){note.textContent=friendly(e);return;}
  const google=(inv.dispositivos||[]);const m=root.VinciHouseImport.merge(amazon,google);
  const kids=[el('p',{text:`${m.operaveis.length} aparelho(s) do Google prontos para usar.`})];
  if(m.duplicados.length)kids.push(el('p',{style:'opacity:.8',text:`${m.duplicados.length} aparelho(s) da Amazon já estão no Google e não serão repetidos.`}));
  if(m.soAmazon.length){kids.push(el('p',{text:'Só na Amazon (o Google não controla, por isso não entram no app):'}));kids.push(el('ul',{},...m.soAmazon.map(a=>el('li',{text:a.nome}))));}
  const checks=[];
  if(m.cenas.length){
   kids.push(el('p',{text:'Cenas que o Google vai rodar:'}));
   for(const c of m.cenas){const box=el('input',{type:'checkbox'});box.checked=true;checks.push([box,c]);
    const desc=c.acoes.map(a=>(a.ligar?'liga ':'desliga ')+a.nome).join(', ')+(c.faltam.length?` (sem: ${c.faltam.join(', ')})`:'');
    kids.push(el('label',{style:'display:flex;gap:10px;align-items:flex-start;margin:8px 0'},box,el('span',{},el('b',{text:c.nome}),el('br'),el('small',{text:desc}))));}
  }
  if(m.cenasIncompletas.length)kids.push(el('p',{style:'opacity:.75',text:`${m.cenasIncompletas.length} rotina(s) da Amazon não usam nenhum aparelho do Google e ficaram de fora.`}));
  const existing=root.VinciGoogleHouse.importedScenes(b.getState());
  const save=el('button',{type:'button',class:'pb',style:BTN,text:m.cenas.length?'Salvar cenas':'Concluir',onclick:async()=>{
   save.disabled=true;
   try{
    if(m.cenas.length){
     const chosen=checks.filter(([box])=>box.checked).map(([,c])=>c);
     const byName=new Map(existing.map(c=>[c.nome.toLowerCase(),c]));for(const c of chosen)byName.set(c.nome.toLowerCase(),c);
     if(!root.VinciGoogleHouse.saveImportedScenes(b.getState(),[...byName.values()]))throw Error('Não consegui guardar as cenas neste aparelho.');
     await b.refresh();
    }
    finish();
   }catch(e){note.textContent=friendly(e);save.disabled=false;}
  }});
  kids.push(save);screen('Sua casa',...kids);
 }
 dialog.showModal?dialog.showModal():dialog.setAttribute('open','');
 stepAmazon();
 open={close:finish};return open;
}
root.VinciHouseImportUI={start,canReadPrints};
})(typeof window==='object'?window:globalThis);
