/* 05/12/2026 (Leandro, AGENTE CRIAR CENAS): cópia das cenas da casa no servidor, por conta (ia.uservinci.com/api/felyx-cenas).
   Nunca aciona aparelho. Falha de rede não apaga nada: a cópia do aparelho continua valendo. */
(function(w){
'use strict';
const URL='https://ia.uservinci.com/api/felyx-cenas';
const feito=new Set();
function token(){try{return typeof SESSAO==='string'&&SESSAO?SESSAO:(localStorage.getItem('felyx_sessao')||'');}catch(e){return '';}}
async function chamar(corpo){
 const t=token();if(!t)return null;
 const ctl=w.AbortController?new AbortController():null;const tm=setTimeout(()=>{try{ctl&&ctl.abort();}catch(e){}},6000);
 try{const r=await fetch(URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...corpo,token:t}),signal:ctl?ctl.signal:undefined});return await r.json().catch(()=>null);}
 catch(e){return null;}finally{clearTimeout(tm);}
}
async function sincronizar({estrutura,local,fonte,aplicar}){
 const chave=token()+'|'+estrutura+'|'+(local&&local.versao||'');if(!estrutura||feito.has(chave))return;feito.add(chave);
 const lido=await chamar({acao:'ler',estrutura});if(!lido||lido.ok!==true)return;
 // 05/12/2026 (Leandro): mesmo login = mesmas cenas em qualquer aparelho; a conta no servidor guarda a cena valendo.
 // Casa com pasta de cenas: o cena.txt é a fonte e sobe para a conta quando muda. Sem pasta: a conta manda.
 // A cópia do aparelho só vale sem internet.
 if(fonte==='arquivo'){if(local&&Array.isArray(local.cenas)&&lido.versao!==local.versao)await chamar({acao:'salvar',estrutura,dados:local});return;}
 if(lido.dados&&Array.isArray(lido.dados.cenas)&&(!local||local.versao!==lido.versao)){aplicar({...lido.dados,versao:lido.versao});try{if(w.VinciGoogleHouseBridge?.getState?.().verified)w.VinciGoogleHouseBridge.refresh().then(()=>w.VinciGoogleHouseRedraw?.()).catch(()=>{});}catch(e){}}
}
w.VinciCenasConta={sincronizar};
})(window);
