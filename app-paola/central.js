const form = document.getElementById('central-login');
const controls = document.getElementById('paola-house-status');
const status = document.getElementById('central-status');
const sessionKey = 'paola.session.v1';
let token = localStorage.getItem(sessionKey) || '';
let houseOwner = localStorage.getItem('paola.house-owner.v1') || '';
async function ownerKey(phone) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('paola:' + phone));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}

function showPanel() {
  form.hidden = true;
  controls.hidden = false;
  document.body.classList.remove('signed-out');
}

// Login and code recovery enter the same account with the session returned by the server.
async function acceptSession(result, telefone) {
  if (!result.token) throw new Error('A central não devolveu uma sessão.');
  const owner = await ownerKey(telefone);
  token = result.token;
  houseOwner = owner;
  localStorage.setItem('paola.house-owner.v1', houseOwner);
  localStorage.setItem(sessionKey, token);
  await finishProfile();
  location.hash = 'paola';
  try{googleSync();}catch{}
  status.textContent = '';
}

document.getElementById('paola-recovery').addEventListener('click', () => {
  window.paolaRecuperar({
    telefone: form.elements.telefone.value,
    aparelho: 'Paola Web',
    aoEntrar: async (result) => {
      try { await acceptSession(result, result.telefone); }
      catch (error) { status.textContent = error.message; }
    },
  });
});

// 03/12/2026 (Claude, ordem de Leandro): a conta de revisão das lojas (final 9999) entra pela rota exclusiva da Paola;
// todas as demais contas e ações continuam na central VINCI.
const REVISAO_LOJAS = '5521999999999';
async function request(data, url = 'https://ia.uservinci.com/api/felix/app') {
  const response = await fetch(url, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok || result.ok === false || result.erro) {
    const error = new Error(result.mensagem || 'A central não confirmou a solicitação.');
    error.expired = result.erro === 'sessao'; // 03/12 Claude: 401 sem erro 'sessao' (proxy, rede) não desloga
    throw error;
  }
  return result;
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const data = new FormData(form);
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    const digits = String(data.get('telefone')).replace(/\D/g, '');
    const telefone = /^(55)?0{10,11}$/.test(digits) ? '0000000000' : (digits.length === 11 || digits.length === 10 ? '55' + digits : digits);
    const result = await request({acao: 'entrar', telefone,
      senha: data.get('senha'), aparelho: 'Paola Web'},
      telefone === REVISAO_LOJAS ? 'https://ia.uservinci.com/api/paola/revisao-entrar' : undefined);
    await acceptSession(result, telefone);
  } catch (error) {
    status.textContent = error.message;
  } finally {
    form.elements.senha.value = '';
    submit.disabled = false;
  }
});

const importButton = document.getElementById('paola-house-import');
const houseStatus = document.getElementById('paola-house-result');
const houseList = document.getElementById('paola-house-list');
importButton.addEventListener('click', async () => {
  importButton.disabled = true;
  houseStatus.textContent = 'Consultando a central VINCI…';
  houseList.replaceChildren();
  try {
    const result = await request({acao: 'casa', token});
    const entries = [['Dispositivos', result.aparelhos], ['Cenas', result.cenas], ['Controles', result.controles]];
    const count = window.PaolaHouseEditor.normalize(entries).length;
    window.PaolaHouseEditor.mount(houseList, entries, houseOwner);
    houseStatus.textContent = count ? 'Casa encontrada na central VINCI.' : 'A central não retornou cenas ou dispositivos para esta conta.';
  } catch (error) {
    houseStatus.textContent = error.message;
    if (error.expired) {
      localStorage.removeItem(sessionKey);
      localStorage.removeItem('paola.house-owner.v1');
      houseOwner = '';
      token = '';
      form.hidden = false;
      controls.hidden = true;
      document.body.classList.add('signed-out');
      status.textContent = 'Sua sessão expirou. Entre novamente.';
    }
  } finally {
    importButton.disabled = false;
  }
});

async function finishProfile() {
  try {
    await window.PaolaOnboarding.confirmar({token});
    showPanel();
    syncGoogleStep();
  } catch (error) {
    if (error.expired || error.cancelled) {
      localStorage.removeItem(sessionKey);
      localStorage.removeItem('paola.house-owner.v1');
      token = ''; houseOwner = '';
    }
    form.hidden = false; controls.hidden = true;
    document.body.classList.add('signed-out');
    throw error;
  }
}
if (token) finishProfile().catch(error => { status.textContent = error.message; });

// Vincular Google (02/12/2026, ordem do Leandro): só Vincular/Desvincular Google. Vinculado: Atualizar, Desvincular e editar.
// Desvinculado: só "Vincular Google", sem casa na tela. Sem conta disponível: nenhum botão.
importButton.hidden=true;
const googleBox=document.createElement('div');googleBox.className='google-box';
const linkBtn=document.createElement('a');linkBtn.href='#onboarding-google';linkBtn.textContent='Vincular Google';
const refreshBtn=document.createElement('button');refreshBtn.type='button';refreshBtn.textContent='Atualizar';
const unlinkBtn=document.createElement('button');unlinkBtn.type='button';unlinkBtn.textContent='Desvincular Google';
// 03/12 Claude: vinculado mostra Atualizar, Editar e Desvincular Google; "Editar" abre a organização da casa.
const editBtn=document.createElement('button');editBtn.type='button';editBtn.textContent='Editar';
linkBtn.id='paola-google-link';refreshBtn.id='paola-google-refresh';editBtn.id='paola-google-edit';unlinkBtn.id='paola-google-unlink';
editBtn.addEventListener('click',()=>{const edit=document.getElementById('paola-edit-organization');if(edit)edit.click();else houseStatus.textContent='Atualize para carregar a casa antes de editar.';});
googleBox.append(linkBtn,refreshBtn,editBtn,unlinkBtn);[linkBtn,refreshBtn,editBtn,unlinkBtn].forEach(b=>b.hidden=true);
importButton.before(googleBox);
let googleLinked=false, googleAvailable=false;
async function googleRequest(action){
 const response=await fetch('https://felyx-local.uservinci.com/webhook/paola-google/'+action,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({token})});
 const data=await response.json().catch(()=>({}));
 if(!response.ok||data.ok===false){const e=new Error({sessao_expirada:'Entre na Paola novamente.',google_nao_vinculado:'Vincule sua conta Google.'}[data.erro]||'O Google não respondeu agora. Tente de novo.');e.expired=response.status===401&&data.erro==='sessao_expirada';throw e;}
 return data;
}
let googleInfo={email:'',casa:''};
function drawInfo(){const box=document.getElementById('paola-google-info');if(!box)return;box.hidden=!googleLinked;
 const em=document.getElementById('paola-google-email'),ca=document.getElementById('paola-google-casa');
 if(em)em.textContent=googleInfo.email||'Não informado pela central';if(ca)ca.textContent=googleInfo.casa||'Não informada pela central';}
function readInfo(data){if(!data||typeof data!=='object')return;const email=data.email||data.conta_google||data.google_email||data.conta?.email;const casa=data.casa||data.nome_casa||data.structures?.[0]?.displayName;
 if(typeof email==='string'&&email)googleInfo.email=email;if(typeof casa==='string'&&casa)googleInfo.casa=casa;drawInfo();if(googleLinked)setGoogleState('vinculado');}
function clearHouse(){googleInfo={email:'',casa:''};drawInfo();houseList.replaceChildren();houseStatus.textContent='';try{if(houseOwner)localStorage.removeItem('paola.house-layout.v1:'+houseOwner);}catch{}}
function showHouse(data){
 readInfo(data);
 const devs=(data.dispositivos||[]).filter(d=>d.tipo!=='CENA'),cenas=(data.dispositivos||[]).filter(d=>d.tipo==='CENA');
 window.PaolaHouseEditor.mount(houseList,[['Dispositivos',devs.map(d=>({nome:d.nome}))],['Cenas',cenas.map(c=>({nome:c.nome}))]],houseOwner);
 houseStatus.textContent='';
}
// 03/12 Claude: um só estado de vínculo, dito igual no Dashboard e em Ambientes.
const GOOGLE_TEXT={desconhecido:'Verificando o vínculo Google…',vinculado:'Google vinculado.',desvinculado:'Google não vinculado. Vincule em Ambientes para ver sua casa.',indisponivel:'Vínculo Google indisponível para esta conta no momento.',erro:'Não foi possível confirmar o vínculo Google agora.'};
function setGoogleState(state){document.body.dataset.google=state;
 const casa=[googleInfo.email,googleInfo.casa].filter(Boolean).join(' · ');
 const dash={...GOOGLE_TEXT,vinculado:'Google vinculado'+(casa?' · '+casa:'')+'.'};
 const amb={...GOOGLE_TEXT,vinculado:'Google vinculado.',desvinculado:'Google não vinculado.'};
 const a=document.getElementById('paola-amb-google'),d=document.getElementById('paola-dash-google');
 if(d)d.textContent=dash[state]||GOOGLE_TEXT.desconhecido;if(a)a.textContent=amb[state]||GOOGLE_TEXT.desconhecido;}
function drawGoogle(available){googleAvailable=available;setGoogleState(!token?'desconhecido':!available?'indisponivel':googleLinked?'vinculado':'desvinculado');linkBtn.hidden=!token||!available||googleLinked;refreshBtn.hidden=!available||!googleLinked;unlinkBtn.hidden=!available||!googleLinked;editBtn.hidden=!available||!googleLinked;drawInfo();const e=document.querySelector('#dashboard .house-card button');if(e)e.hidden=!googleLinked;}
async function googleSync(){
 if(!token)return;
 try{const st=await googleRequest('estado');googleLinked=!!st.vinculado;if(googleLinked)readInfo(st);drawGoogle(!!st.disponivel);syncGoogleStep();
  if(!st.disponivel||!googleLinked){clearHouse();return;}
  showHouse(await googleRequest('atualizar'));
 }catch(e){googleLinked=false;clearHouse();drawGoogle(false);setGoogleState('erro');houseStatus.textContent=e.message;}
}
async function busy(btn,fn){[linkBtn,refreshBtn,editBtn,unlinkBtn].forEach(b=>b.disabled=true);try{await fn();}catch(e){houseStatus.textContent=e.message;}finally{[linkBtn,refreshBtn,editBtn,unlinkBtn].forEach(b=>b.disabled=false);}}
const googleStep = document.getElementById('onboarding-google');
const confirmLink = googleStep.querySelector('[type=submit]');
const backToRooms = googleStep.querySelector('[type=button]');
const stepStatus = googleStep.querySelector('[role=status]');
function returnToRooms() {
  if (googleStep.open) googleStep.close();
  if (location.hash === '#onboarding-google') location.replace('#ambientes');
}
function syncGoogleStep() {
  if (location.hash !== '#onboarding-google') {
    if (googleStep.open) googleStep.close();
    return;
  }
  if (!token || googleLinked || linkBtn.hidden || document.body.classList.contains('signed-out')) return;
  if (!googleStep.open) {
    confirmLink.disabled = !googleAvailable;
    stepStatus.textContent = googleAvailable ? '' : 'O vínculo Google ainda não está disponível para esta conta.';
    googleStep.showModal();
  }
}
window.addEventListener('hashchange', syncGoogleStep);
backToRooms.addEventListener('click', returnToRooms);
googleStep.addEventListener('cancel', event => {
  event.preventDefault();
  if (!backToRooms.disabled) returnToRooms();
});
googleStep.querySelector('form').addEventListener('submit', async event => {
  event.preventDefault();
  if (confirmLink.disabled || !token || googleLinked) return;
  const session = token;
  confirmLink.disabled = backToRooms.disabled = true;
  try {
    await googleRequest('vincular');
    if (session !== token) return;
    const state = await googleRequest('estado');
    if (session !== token) return;
    if (!state.disponivel || !state.vinculado) throw new Error('O vínculo ainda não foi confirmado.');
    returnToRooms();
  } catch (error) {
    stepStatus.textContent = error.message;
  } finally {
    confirmLink.disabled = backToRooms.disabled = false;
  }
});
refreshBtn.addEventListener('click',()=>busy(refreshBtn,async()=>{houseStatus.textContent='Atualizando…';showHouse(await googleRequest('atualizar'));}));
unlinkBtn.addEventListener('click',()=>busy(unlinkBtn,async()=>{if(!confirm('Desvincular sua conta Google? A casa, as cenas e a organização somem desta conta.'))return;await googleRequest('desvincular');googleLinked=false;clearHouse();drawGoogle(true);}));
window.addEventListener('hashchange',()=>{if(location.hash==='#ambientes')googleSync();});
if(token)googleSync();

const dashboardEdit = document.createElement('button');
dashboardEdit.type = 'button';
dashboardEdit.textContent = 'Editar organização da casa';
dashboardEdit.onclick = () => { location.hash = 'ambientes'; const edit = document.getElementById('paola-edit-organization'); if (edit && edit.getAttribute('aria-pressed') !== 'true') edit.click(); else if (!edit) houseStatus.textContent = 'Busque sua casa para organizar ambientes e pavimentos.'; };
dashboardEdit.hidden = true;
(document.querySelector('#dashboard .house-card .house-actions') || document.querySelector('#dashboard .house-card')).append(dashboardEdit);

// 03/12 Claude: saída deliberada. Só esta ação, a expiração confirmada pelo servidor ou o cancelamento do perfil tiram da conta.
document.getElementById('paola-sair')?.addEventListener('click', async () => {
  const t = token;
  localStorage.removeItem(sessionKey);
  localStorage.removeItem('paola.house-owner.v1');
  token = ''; houseOwner = '';
  try { clearHouse(); } catch {}
  googleLinked = false; try { drawGoogle(false); } catch {}
  form.hidden = false; controls.hidden = true;
  document.body.classList.add('signed-out');
  status.textContent = 'Você saiu deste aparelho.';
  if (t) { try { await request({acao: 'sair', token: t}); } catch {} }
});
