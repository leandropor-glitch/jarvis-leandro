const assert=require('assert');const repo=process.argv[2]||require('path').join(__dirname,'..');
const store={};global.localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
global.window=undefined;
const H=require(repo+'/app/duo-google-house.js');const defs=require(repo+'/app/cenas-casas.js');
const acc='gh4_'+'a'.repeat(64),st='S1';
const dev=(id,nome,amb,ligado,tipo='light')=>({id,nome,ambiente:amb,liga_desliga:true,ligado,tipo});
const house={ok:true,houseContractVersion:4,accountId:acc,structureId:st,casa:'Way210',
 dispositivos:[dev('1','Café Mesa','Sala',false),dev('2','Café Bancada','Sala',true),dev('3','Café Cozinha','Sala',false),dev('4','Área Serviço','Sala',false),
  dev('5','Luminária','Sala',false),dev('6','Luz Baixa','Sala',false),dev('7','Porta','Sala',false),dev('8','Fita Pia','Sala',true),dev('9','Painel','Sala',false),
  dev('10','Sala Mesa','Sala',false),dev('11','Led','Sala',false),dev('12','3wBancada','Sala',false),dev('13','Varanda','Sala',false),dev('14','3wCortina','Sala',false),dev('15','Corredor','Sala',false),
  dev('16','Abajur','Felipe',true),dev('17','Luz Suíte','Suíte',true),dev('18','CortDir','Segurança',false),dev('19','Câmera','Segurança',null,'camera'),dev('20','Tela Esq','Sala',true),dev('21','Luminária Varanda','Sala',false)],
 cenas:[{id:'g1',nome:'Vol+ Z1',executavel:true},{id:'g2',nome:'Vol- Z1',executavel:true},{id:'g3',nome:'Mudo',executavel:true}]};
const ops=['status','conectar','desconectar','listar','ligar','desligar','executarCena'];
const calls=[];let t0=Date.now();
const host={setTimeout:(f,ms)=>setTimeout(f,ms/100),clearTimeout,webkit:{messageHandlers:{felyx:{postMessage:m=>{
 calls.push([m.op,m.args.dispositivo||m.args.id||'',Date.now()]);
 let r;if(m.op==='status')r={ok:true,conectado:true,houseContractVersion:4,operations:ops,accountId:acc,structureId:st,casa:'Way210'};
 else if(m.op==='listar')r=JSON.parse(JSON.stringify(house));
 else if(m.op==='executarCena')r={ok:true,enviado:true,confirmado:false,accountId:acc,structureId:st};
 else r={ok:true,confirmado:true,accountId:acc,structureId:st,ligado:m.op==='ligar'};
 setTimeout(()=>host.felyxGoogleHomeResposta(m.id,JSON.stringify(r)),1);}}}}};
const binding={provider:'google',contractVersion:4,accountId:acc,structureId:st};
const bridge=H.createBridge(host,{getOwner:()=>'o',getBinding:()=>binding});
host.VinciGoogleHouseAllowed=()=>true;
(async()=>{
 await bridge.status();const inv=await bridge.list();
 const txt=inv.cenas.filter(c=>c.txt);assert.equal(txt.length,18,'18 cenas');
 assert(!inv.cenas.some(c=>!c.txt&&c.nome==='Vol+ Z1'),'cena Google duplicada escondida');
 for(const c of txt)console.log((c.executavel?'OK  ':'OFF ')+c.nome.padEnd(12)+' passos:'+c.plano.filter(p=>p.t!=='esperar').length+(c.fora.length?' | fora: '+c.fora.join('; '):''));
 // executar exige estado verificado: simular import
 await bridge.refresh();
 const router=H.createHouseRouter(host,()=>bridge,()=>true,()=>null);
 const run=async nome=>{calls.length=0;const r=await router({acao:'comando',texto:'ativar a cena '+nome});return [await r.json(),calls.filter(c=>!['status','listar'].includes(c[0]))];};
 let [j,c]=await run('Luz Baixa');console.log('Luz Baixa',j.ok,j.text);console.log(c.map(x=>x[0]+':'+x[1]).join(' '));
 const i6=c.findIndex(x=>x[1]==='6'&&x[0]==='ligar'),i6b=c.findIndex(x=>x[1]==='6'&&x[0]==='desligar');assert(c[i6b][2]-c[i6][2]>=25,'esperou 3s (escala 1/100)');
 [j,c]=await run('Vol+ Z1');assert.equal(c.filter(x=>x[0]==='executarCena'&&x[1]==='g1').length,10,'Vol+ 10x');console.log('Vol+ Z1',j.ok,c.length);
 [j,c]=await run('Vol- Z1');assert.equal(c.filter(x=>x[0]==='executarCena'&&x[1]==='g2').length,10,'Vol- 10x');
 [j,c]=await run('Bancada');assert.deepEqual(c.map(x=>x[0]+x[1]),['desligar2'],'Bancada inverte (estava ligada)');
 [j,c]=await run('Cozinha');assert.deepEqual(c.map(x=>x[0]+x[1]),['ligar3'],'Cozinha inverte');
 [j,c]=await run('Apple TV');assert.equal(j.ok,false);assert.equal(c.length,0,'nada enviado');console.log('Apple TV:',j.text);
 [j,c]=await run('Master OFF');assert(!c.some(x=>x[1]==='19'),'câmera fora');assert(c.some(x=>x[1]==='16')&&c.some(x=>x[1]==='17')&&c.some(x=>x[1]==='18'));console.log('Master OFF',j.ok,c.length,'ops |',j.text);
 [j,c]=await run('Boa Noite');assert(c.some(x=>x[1]==='16')&&c.some(x=>x[1]==='17'),'quartos na Boa Noite');console.log('Boa Noite',j.ok,c.length,'ops |',j.text);
 console.log('TODOS OS TESTES PASSARAM');process.exit(0);
})().catch(e=>{console.error('FALHOU',e);process.exit(1);});
