/* Etapas "prints" e "Google" da casa (onboarding e Ambientes). Os prints podem vir de qualquer app (04/12, 01h11).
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
function canReadAmazon(){const b=bridge();return !!(b&&b.available()&&(b.getState().operations||[]).includes('lerAmazon'));}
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
  // 04/12/2026 08h57 (Leandro): "Integra e o Google assume as cenas. Regra: ao vincular a Amazon e capturar
  // cenas e dispositivos, desvincular imediatamente sem voltar ao onboarding." A leitura é única, no aparelho
  // (op nativa lerAmazon): o cliente entra na página da própria Amazon, o app lê aparelhos e rotinas e apaga o acesso.
  // Os prints (de qualquer app) ficam como segunda opção.
  const amz=canReadAmazon(),prints=canReadPrints();
  if(!amz&&!prints)return stepGoogle();
  const add=got=>{amazon={aparelhos:[...amazon.aparelhos,...(got.aparelhos||[])],rotinas:[...amazon.rotinas,...(got.rotinas||[])],nomes:[...(amazon.nomes||[]),...(got.nomes||[])]};
   const n=amazon.rotinas.length+amazon.nomes.length;next.textContent=amazon.aparelhos.length||n?'Continuar':'Pular esta etapa';return n;};
  const conn=amz&&el('button',{type:'button',class:'pb',style:BTN,text:'Conectar Amazon',onclick:async()=>{
   conn.disabled=true;note.textContent='Abrindo a Amazon…';
   try{const r=await bridge().request('lerAmazon',{});
    if(r&&r.cancelado){note.textContent='Conexão com a Amazon cancelada.';return;}
    if(!r||r.ok!==true)throw Error((r&&r.erro)||'Não consegui ler a Amazon agora.');
    const got={aparelhos:(r.aparelhos||[]).filter(a=>a&&a.nome).map(a=>({nome:String(a.nome),comodo:String(a.comodo||'')})),
     rotinas:(r.rotinas||[]).filter(x=>x&&x.nome).map(x=>({nome:String(x.nome),frase:String(x.frase||''),acoes:(x.acoes||[]).filter(a=>a&&a.aparelho).map(a=>({aparelho:String(a.aparelho),ligar:!!a.ligar}))}))};
    const n=add(got);
    note.textContent=`Li ${n} cena(s) e ${got.aparelhos.length} aparelho(s) da Amazon. `+(r.desvinculado===true?'A Amazon já foi desconectada; daqui em diante tudo roda pelo Google.':'');
    conn.style.display='none';if(read)read.style.display='none';
   }catch(e){note.textContent=friendly(e);}finally{conn.disabled=false;}
  }});
  const read=prints&&el('button',{type:'button',class:'pb',style:BTN,text:amz?'Usar prints de outro app':'Escolher prints',onclick:async()=>{
   read.disabled=true;note.textContent='Lendo os prints no seu aparelho…';
   try{const r=await bridge().request('lerPrints',{});const telas=(r&&r.telas)||[];const n=add(root.VinciHouseImport.parseScreens(telas));
    note.textContent=telas.length?`Li ${telas.length} print(s): ${n} cena(s) e ${amazon.aparelhos.length} aparelho(s).`:'Nenhum print escolhido.';
   }catch(e){note.textContent=friendly(e);}finally{read.disabled=false;}
  }});
  const next=el('button',{type:'button',class:'pb',style:BTN,text:'Pular esta etapa',onclick:()=>stepGoogle()});
  if(amz)screen('Trazer suas cenas',
   el('p',{text:'Conecte sua conta Amazon para trazer suas rotinas e aparelhos. Você entra na página da própria Amazon.'}),
   el('p',{style:'opacity:.75',text:'A leitura é feita uma vez só. Logo depois o app desconecta a Amazon e não guarda nenhum acesso; as cenas passam a rodar pelo Google.'}),conn,read,next);
  else screen('Trazer suas cenas',
   el('p',{text:'Tire prints da lista de cenas (ou rotinas) do app que você já usa na casa: Vinci, Amazon, SmartThings ou outro. Um print por tela da lista basta.'}),
   el('p',{style:'opacity:.75',text:'O app monta cada cena pelo nome e pelos seus aparelhos, e você confere antes de salvar. Para uma cena exata, inclua também o print de dentro dela. Os prints são lidos no seu aparelho.'}),read,next);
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
  const google=(inv.dispositivos||[]);
  const jaTem=(inv.cenas||[]).map(c=>c&&c.nome).filter(Boolean);
  const m=root.VinciHouseImport.merge({...amazon,cenasGoogle:jaTem},google);
  const usable=google.filter(g=>g&&g.liga_desliga===true);
  const kids=[el('p',{text:`${m.operaveis.length} aparelho(s) do Google prontos para usar.`})];
  if(m.duplicados.length)kids.push(el('p',{style:'opacity:.8',text:`${m.duplicados.length} aparelho(s) dos prints já estão no Google e não serão repetidos.`}));
  if(m.soAmazon.length){kids.push(el('p',{text:'Só no outro app (o Google não controla, por isso não entram):'}));kids.push(el('ul',{},...m.soAmazon.map(a=>el('li',{text:a.nome}))));}
  const rows=[];
  function sceneRow(c,checked){
   const acoes=new Map((c.acoes||[]).map(a=>[String(a.id),!!a.ligar]));
   const box=el('input',{type:'checkbox'});box.checked=checked;
   const small=el('small');
   const paint=()=>{const list=[...acoes].map(([id,l])=>(l?'liga ':'desliga ')+((usable.find(g=>String(g.id)===id)||{}).nome||id));small.textContent=list.length?list.join(', '):'Escolha os aparelhos em Corrigir.';if(!list.length)box.checked=false;};
   const editor=el('div',{hidden:'',style:'margin:6px 0 0 28px'});
   for(const g of usable){
    const sel=el('select',{'aria-label':g.nome,style:'margin-left:8px'},el('option',{value:'',text:'—'}),el('option',{value:'1',text:'liga'}),el('option',{value:'0',text:'desliga'}));
    const id=String(g.id);sel.value=acoes.has(id)?(acoes.get(id)?'1':'0'):'';
    sel.addEventListener('change',()=>{if(sel.value==='')acoes.delete(id);else acoes.set(id,sel.value==='1');if(acoes.size)box.checked=true;paint();});
    editor.append(el('div',{style:'display:flex;justify-content:space-between;align-items:center;margin:4px 0'},el('span',{text:g.nome+(g.ambiente?' · '+g.ambiente:'')}),sel));
   }
   const fix=el('button',{type:'button',class:'pb',style:'margin-left:auto;padding:6px 10px;text-transform:none',text:'Corrigir',onclick:()=>{editor.hidden=!editor.hidden;}});
   paint();
   rows.push({box,get:()=>({nome:c.nome,acoes:[...acoes].map(([id,ligar])=>({id,ligar}))})});
   return el('div',{style:'margin:10px 0'},el('label',{style:'display:flex;gap:10px;align-items:flex-start'},box,el('span',{},el('b',{text:c.nome}),el('br'),small),fix),editor);
  }
  if(m.cenas.length){kids.push(el('p',{text:'Cenas montadas. Confira e corrija o que precisar:'}));for(const c of m.cenas)kids.push(sceneRow(c,true));}
  if(m.cenasIncompletas.length){kids.push(el('p',{style:'opacity:.8',text:'Estas eu não consegui montar pelo nome. Escolha os aparelhos em Corrigir ou deixe de fora:'}));for(const c of m.cenasIncompletas)kids.push(sceneRow(c,false));}
  const existing=root.VinciGoogleHouse.importedScenes(b.getState());
  const save=el('button',{type:'button',class:'pb',style:BTN,text:rows.length?'Salvar cenas':'Concluir',onclick:async()=>{
   save.disabled=true;
   try{
    const chosen=rows.filter(r=>r.box.checked).map(r=>r.get()).filter(c=>c.acoes.length);
    if(chosen.length){
     const st=b.getState(),ops=st.operations||[],args={accountId:st.accountId,email:st.email,structureId:st.structureId};
     const local=[];let criadas=0;
     for(const c of chosen){
      // Cena de verdade no Google quando o app já sabe criar; senão fica no aparelho e roda aparelho por aparelho.
      if(ops.includes('criarCena')){
       note.textContent=`Criando a cena ${c.nome} no Google…`;
       try{const r=await b.request('criarCena',{...args,nome:c.nome,acoes:c.acoes.map(a=>({dispositivo:a.id,ligar:a.ligar}))});if(r&&r.ok===true){criadas++;continue;}}catch(e){}
      }
      local.push(c);
     }
     if(local.length){
      const byName=new Map(existing.map(c=>[c.nome.toLowerCase(),c]));for(const c of local)byName.set(c.nome.toLowerCase(),c);
      if(!root.VinciGoogleHouse.saveImportedScenes(st,[...byName.values()]))throw Error('Não consegui guardar as cenas neste aparelho.');
     }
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
root.VinciHouseImportUI={start,canReadPrints,canReadAmazon};
})(typeof window==='object'?window:globalThis);
