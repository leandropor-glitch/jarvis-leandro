(() => {
  'use strict';
  const motorURL = 'https://script.google.com/macros/s/AKfycbyYzB4W_omCbBVCqUNGLqz4EGJps2PHoDbiOeRHqc-iKsU70lHAsLiFShNIRgCtxgen/exec';
  let motorRequest;
  // 02/12/2026 (Claude): mesmas fotos de notícia de Felyx, Leda e Leo (servidor acha a foto da matéria a cada 15 min).
  const fotosURL='https://ia.uservinci.com/vinci/noticias-fotos.json';
  let fotos={};
  const chave=t=>String(t||'').replace(/\s+[-|]\s+[^-|]{2,40}$/,'').normalize('NFKD').replace(/[^\x00-\x7f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().slice(0,120);
  const carregarFotos=()=>fetch(fotosURL+'?t='+Math.floor(Date.now()/600000),{cache:'no-store',signal:AbortSignal.timeout(15000)}).then(r=>r.ok?r.json():{}).then(j=>{fotos=j||{};}).catch(()=>{});
  function request(url){
    if(url===motorURL)return motorRequest ||= fetch(url,{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw new Error('http');return r.json();});
    return fetch(url,{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw new Error('http');return r.json();});
  }
  const weatherURL = 'https://api.open-meteo.com/v1/forecast?latitude=-22.97&longitude=-43.19&current=temperature_2m,apparent_temperature&daily=temperature_2m_max,temperature_2m_min&timezone=America/Sao_Paulo&forecast_days=1';
  const format = value => Number(value).toLocaleString('pt-BR', {maximumFractionDigits:2});
  const safeURL = value => {try {const url=new URL(value);return ['https:','http:'].includes(url.protocol)?url.href:null;}catch{return null;}};
  const paragraph = text => {const p=document.createElement('p');p.textContent=text;return p;};
  async function load(id,url,render) {
    const target=document.getElementById(id);
    try {
      const nodes=render(await request(url));
      if(!nodes.length)throw new Error('empty');
      target.replaceChildren(...nodes); target.dataset.loaded='true';
    } catch {
      if(target.dataset.loaded!=='true')target.textContent='Informações indisponíveis no momento.';
    }
  }
  let last=0;
  function refresh(){
    if(document.body.classList.contains('signed-out')||location.hash!=='#dashboard'||Date.now()-last<14*60000)return;
    last=Date.now();motorRequest=null;
    const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
    const hhmm=d=>d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
    const when=(id,text)=>{const w=document.getElementById(id);if(w)w.textContent=text;};
    // 03/12 Claude: clima e mercado no mesmo desenho da Leda e do Leo (mesmas fontes de antes).
    load('dashboard-weather',weatherURL,j=>{
      if(!Number.isFinite(j.current?.temperature_2m))return [];
      const n=v=>Math.round(Number(v));
      const box=el('div','clima-box');box.append(el('b',null,n(j.current.temperature_2m)+'°'));
      const txt=el('div');txt.append(el('span',null,'Sensação de '+n(j.current.apparent_temperature)+'°'),el('small',null,'mín '+n(j.daily.temperature_2m_min[0])+'° · máx '+n(j.daily.temperature_2m_max[0])+'°'+(Number.isFinite(j.daily.precipitation_probability_max?.[0])?' · chuva '+j.daily.precipitation_probability_max[0]+'%':'')));
      box.append(txt);when('dashboard-weather-when',hhmm(new Date()));return [box];
    });
    load('dashboard-market',motorURL,j=>{
      const c=j.cotacoes||{};
      const updated=Date.parse(j.atualizado);
      const assets=[
        {glyph:'$',nome:'USD/BRL',sub:'dólar em real',unit:'R$',dec:4,v:c.usd_brl?.valor??j.usdtbrl?.preco??j.cambio?.usdbrl,chg:c.usd_brl?.variacao??j.usdtbrl?.chg},
        {glyph:'€',nome:'EUR/BRL',sub:'euro em real',unit:'R$',dec:4,v:c.eur_brl?.valor??j.cambio?.eurbrl,chg:c.eur_brl?.variacao},
        {glyph:'₿',nome:'BTC/USD',sub:'bitcoin em dólar',unit:'US$',dec:0,v:c.btc_usd?.valor??j.cripto?.bitcoin?.usdt??j.cripto?.bitcoin?.usd,chg:c.btc_usd?.variacao??j.cripto?.bitcoin?.chg},
      ].filter(a=>Number(a.v)>0);
      if(!assets.length)return [];
      const rows=el('div','market-rows');
      for(const a of assets){
        const row=el('div','market-row');const nm=el('span','nm');nm.append(el('b',null,a.nome),el('small',null,a.sub));
        const vals=el('span','vals');const val=el('span','val');val.append(el('i',null,a.unit),document.createTextNode(Number(a.v).toLocaleString('pt-BR',{minimumFractionDigits:a.dec?2:0,maximumFractionDigits:a.dec})));
        vals.append(val);
        if(typeof a.chg==='number'&&Number.isFinite(a.chg)){vals.append(el('span','chg '+(a.chg>0.05?'up':a.chg<-0.05?'dn':''),(a.chg>0?'+':'')+format(a.chg)+'% 24h'));}
        row.append(el('span','av',a.glyph),nm,vals);rows.append(row);
      }
      when('dashboard-market-when',Number.isFinite(updated)?hhmm(new Date(updated)):'');
      return [rows,el('p','panel-foot','Fonte central VINCI'+(Number.isFinite(updated)?' · '+new Date(updated).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):' · horário não informado'))];
    });
    carregarFotos().finally(()=>load('dashboard-news',motorURL,j=>{
      j=j.noticias||j;
      const seen=new Set();
      return [...(j.politica||[]),...(j.destaques||[]),...(j.tecnologia||[]),...(j.economia||[])].filter(n=>{const link=safeURL(n.link);if(!link||seen.has(link))return false;seen.add(link);return true;}).slice(0,12).map(n=>{
        const a=document.createElement('a');a.href=safeURL(n.link);a.target='_blank';a.rel='noopener noreferrer';
        const image=safeURL(n.foto||n.image||n.imagem||fotos[chave(n.title||n.titulo)]);if(image){const img=document.createElement('img');img.src=image;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.addEventListener('error',()=>img.remove(),{once:true});a.append(img);}
        a.append(paragraph(String(n.title||n.titulo||'Notícia').replace(/\s+[-|]\s+[^-|]{2,40}$/,'')));
        const source=document.createElement('small');source.textContent=n.source||n.fonte||'';a.append(source);return a;
      });
    }));
  }
  window.addEventListener('hashchange',refresh);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
  setInterval(refresh,60000);refresh();
})();
