/* Shared, fail-closed account controls. Product/session storage never crosses applications. */
(function(root){
'use strict';
function syncNativeSession(host, product, token){
 let name='',phone='';
 try {
  const saved=JSON.parse(host.localStorage.getItem(product+'.sessao'));
  if(token && saved?.token===token && typeof saved.nome==='string') name=saved.nome;
  if(token && saved?.token===token && saved.telefone) phone=String(saved.telefone);
 } catch(e) {}
 // 03/12/2026: o telefone identifica a conta no app; o vínculo Google fica preso à conta, não ao token.
 const message=token ? (phone?{tipo:'login',token,nome:name,telefone:phone}:{tipo:'login',token,nome:name}) : {tipo:'logout'};
 try { host.webkit?.messageHandlers?.felyx?.postMessage(message); } catch(e) {}
 try { host.FelyxAndroid?.evento(JSON.stringify(message)); } catch(e) {}
}
function createHousePicker(host){
 let pending=null;
 const cancel=()=>{if(pending)pending(null);};
 function select(structures,isCurrent=()=>true){
  cancel();
  return new Promise(resolve=>{
   const doc=host.document,previousFocus=doc.activeElement,dialog=doc.createElement('dialog');
   dialog.id='googleHousePicker';dialog.setAttribute('aria-labelledby','googleHousePickerTitle');
   dialog.style.cssText='color:var(--ink,#f3f3f3);background:var(--panel,#17191d);border:1px solid var(--accent,#a9acb6);border-radius:18px;padding:24px;width:min(90vw,420px);max-height:80dvh;overflow:auto;box-sizing:border-box;font:inherit';
   const heading=doc.createElement('h3');heading.id='googleHousePickerTitle';heading.textContent='Escolha a casa';dialog.appendChild(heading);
   const hint=doc.createElement('p');hint.textContent='Selecione a casa que deseja vincular a este aplicativo.';dialog.appendChild(hint);
   let settled=false;
   const finish=value=>{if(settled)return;settled=true;pending=null;if(dialog.open)dialog.close();dialog.remove();resolve(isCurrent()?value:null);if(isCurrent())previousFocus?.focus?.();};
   pending=finish;
   structures.forEach(h=>{const button=doc.createElement('button');button.type='button';button.className='pb';button.textContent=h.displayName;button.style.cssText='display:block;width:100%;margin:10px 0;padding:14px;white-space:normal;word-break:break-word;text-transform:none';button.addEventListener('click',()=>finish(h.structureId));dialog.appendChild(button);});
   const cancelButton=doc.createElement('button');cancelButton.type='button';cancelButton.className='pb';cancelButton.textContent='Cancelar';cancelButton.addEventListener('click',()=>finish(null));dialog.appendChild(cancelButton);
   dialog.addEventListener('cancel',event=>{event.preventDefault();finish(null);});
   dialog.addEventListener('close',()=>finish(null));
   doc.body.appendChild(dialog);
   if(typeof dialog.showModal==='function')dialog.showModal();else{dialog.setAttribute('open','');dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');}
   cancelButton.focus?.();
  });
 }
 return {select,cancel};
}
function install(options){
 const doc=root.document,storage=root.localStorage,product=options.product;
 const owner=()=>options.getSession()?storage.getItem(product+'.house.owner.v2')||'signed-out':'signed-out';
 const marker=()=>product+'.google.house.v2:'+owner();
 const read=()=>{
  try{
   const value=JSON.parse(storage.getItem(marker())||'{}');
   if(![3,4].includes(value?.contractVersion))return {};
   if(value.disconnected===true)return {contractVersion:value.contractVersion,disconnected:true};
   return value.provider==='google'&&root.VinciGoogleHouse.sameIdentity(value,value)?value:{};
  }catch(e){return {};}
 };
 const write=value=>storage.setItem(marker(),JSON.stringify(value));
 let busy=false,verifiedOwner='',current={},generation=0;
 const picker=createHousePicker(root);
 const onboardingLink=doc.getElementById('googleOnboardingLink');
 if(onboardingLink){onboardingLink.textContent='Vincular Google';}
 if(onboardingLink)onboardingLink.onclick=event=>{event.preventDefault();if(owner()!=='signed-out')root.VinciOnboarding.abrirCasa();};
 const button=doc.getElementById('ghomeBtn'),box=doc.getElementById('ghome'),edit=doc.getElementById('editBtn');
 const note=doc.getElementById('googleHouseNotice');
 doc.getElementById('ghomeTxt')?.remove();doc.getElementById('ghomeEmail')?.remove();
 let refresh=doc.getElementById('atualizarBtn');
 if(!refresh){refresh=doc.createElement('button');refresh.id='atualizarBtn';refresh.type='button';refresh.className='pb';edit.before(refresh);}
 refresh.textContent='Atualizar';edit.textContent='Editar';
 const allowed=()=>current.connected===true&&current.verified===true&&verifiedOwner===owner()&&owner()!=='signed-out';
 root.VinciGoogleHouseAllowed=allowed;root.VinciGoogleHouseMode=()=>true;root.VinciGoogleHouseDisconnected=()=>!allowed();root.VinciGoogleHouseOwner=owner;
 function draw(state){
  current=state;if(state.verified)verifiedOwner=owner();
  const verified=allowed(),canLink=state.checked&&state.available&&state.capable&&owner()!=='signed-out';
  const previousHouseState=doc.documentElement.dataset.googleHouse;
  doc.documentElement.dataset.googleHouse=verified?'verified':'unlinked';
  if(previousHouseState!==doc.documentElement.dataset.googleHouse)
   doc.dispatchEvent?.(new root.Event('vinci-google-house-change'));
  box.hidden=false;
  if(onboardingLink)onboardingLink.hidden=verified||owner()==='signed-out';
  button.hidden=onboardingLink?!verified:!canLink;button.disabled=busy;button.textContent=verified?'Desvincular Google':'Vincular Google';
  // 03/12/2026 (Leandro): vinculado mostra a conta (e-mail) e a casa, e o botão Desvincular Google fica visível.
  if(verified)button.dataset.connected='true';else delete button.dataset.connected;
  let account=doc.getElementById('ghomeConta');
  if(!account&&typeof box.prepend==='function'){account=doc.createElement('span');account.id='ghomeConta';account.className='ghome-conta';box.prepend(account);}
  if(account){account.hidden=!verified;account.textContent=verified?['Google vinculado',state.email,state.house].filter(Boolean).join(' · '):'';}
  refresh.hidden=!verified;refresh.disabled=busy;edit.hidden=!verified;
  if(!verified)options.lock();
  options.render();
  if(!busy){note.hidden=verified;note.textContent=owner()==='signed-out'?'Entre no aplicativo para vincular sua conta Google.':!state.available?'Use um aplicativo compatível para vincular sua conta Google.':!state.checked?'Verificando disponibilidade da vinculação Google…':!state.capable?'Atualize o aplicativo para vincular sua conta Google com segurança.':'Vincule sua conta Google para importar a casa.';}
 }
 function clear(){options.clear();write({contractVersion:current.contractVersion===4?4:3,disconnected:true});}
 const bridge=root.VinciGoogleHouse.createBridge(root,{
  getOwner:owner,getBinding:read,onState:draw,
  selectHouse:structures=>{const g=generation,o=owner();return picker.select(structures,()=>g===generation&&o===owner());},
  onDisconnectIntent:clear,
  onImport:(data,{reset})=>{
   const account=bridge.getState(),old=read();
   const changed=old.provider!=='google'||!root.VinciGoogleHouse.sameIdentity(old,account);
   if(reset||changed)options.clear();
   options.import(data,account,{reset:reset||changed});
   const binding={contractVersion:account.contractVersion,provider:'google',structureId:account.structureId,house:account.house,disconnected:false};
   if(account.contractVersion===4)binding.accountId=account.accountId;
   else binding.email=account.email;
   write(binding);
  }
 });
 root.VinciGoogleHouseBridge=bridge;
 root.VinciGoogleHousePermittedTile=tile=>{
  if(!allowed())return false;const house=bridge.getInventory();if(!root.VinciGoogleHouse.sameIdentity(current,house))return false;
  return tile.googleDeviceId?current.operations.includes('ligar')&&current.operations.includes('desligar')&&house.dispositivos.some(d=>String(d.id)===String(tile.googleDeviceId)&&d.liga_desliga===true):tile.googleSceneId?current.operations.includes('executarCena')&&(house.cenas||[]).some(c=>String(c.id)===String(tile.googleSceneId)&&c.executavel===true):false;
 };
 // Native imports allow presentation edits, not arbitrary commands without a Google ID.
 for(const id of ['edPhrase','edPhrase2','edTipo','edAlvo','edRc']){const field=doc.getElementById(id);if(field){field.disabled=true;const label=field.closest?.('label');if(label)label.hidden=true;}}

 let backgroundCheck;
 async function run(task,propagate=false){
  if(busy){if(propagate)throw Error('Já existe uma solicitação em andamento. Aguarde a resposta do Google.');return;}
  const g=generation;busy=true;button.disabled=true;refresh.disabled=true;note.hidden=true;
  try{return await task();}catch(e){if(g===generation){note.hidden=false;note.textContent=String(e.message);}if(propagate)throw e;}
  finally{if(g===generation){busy=false;const text=note.hidden?'':note.textContent;draw(bridge.getState());if(text){note.hidden=false;note.textContent=text;}}}
 }
 root.VinciGoogleHouseAccountChanged=(recheck=true)=>{generation++;busy=false;verifiedOwner='';picker.cancel();bridge.cancel();draw(bridge.getState());if(recheck)Promise.resolve().then(start);};
 root.VinciGoogleHouseConnect=async()=>{
  const check=bridge.snapshot();
  if(backgroundCheck)await backgroundCheck;
  check();
  if(owner()==='signed-out')throw Error('Entre no aplicativo para vincular sua conta Google.');
  return run(()=>bridge.connect(),true);
 };
 button.onclick=()=>run(()=>allowed()?bridge.disconnect():bridge.connect());refresh.onclick=()=>run(()=>bridge.refresh());
 const start=()=>{if(owner()==='signed-out'||!bridge.available()){draw(bridge.getState());return;}
  if(busy)return;
  backgroundCheck=run(async()=>{const state=await bridge.status();if(state.connected)await bridge.refresh();});
  return backgroundCheck;};
 root.addEventListener('storage',event=>{if(event.key===product+'.house.owner.v2'||event.key===product+'.sessao'||event.key===marker()){root.VinciGoogleHouseAccountChanged(false);start();}});
 root.addEventListener('pagehide',()=>root.VinciGoogleHouseAccountChanged(false));
 doc.addEventListener('visibilitychange',()=>{if(doc.visibilityState==='hidden'){if(!busy)root.VinciGoogleHouseAccountChanged(false);}else if(!busy)start();});
 draw(bridge.getState());start();
 return {bridge,allowed,start};
}
if(root){root.VinciGoogleHouseAllowed=()=>false;root.VinciGoogleHouseUI={install,syncNativeSession};}
if(typeof module==='object'&&module.exports)module.exports={install,createHousePicker,syncNativeSession};
})(typeof window==='object'?window:null);
