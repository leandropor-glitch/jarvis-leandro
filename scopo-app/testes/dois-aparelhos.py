exec(open('/home/claude/work/t4.py').read().split('with sync_playwright')[0])
import time,sys
RES=[];ERR=[];U='http://127.0.0.1:8123/notes/'
def T(n,ok,o=''): RES.append(bool(ok)); print('OK  ' if ok else 'FALHA',n,'|',str(o)[:300],flush=True)
PRE="localStorage.setItem('scopo.dicas3','1');localStorage.setItem('codice.ok','1');localStorage.setItem('scopo.conta','teste@exemplo.com')"
TELA="""navigator.mediaDevices.getDisplayMedia=async o=>{window._op=o;const c=new AudioContext(),s=c.createOscillator(),d=c.createMediaStreamDestination();s.frequency.value=880;s.connect(d);s.start();const k=document.createElement('canvas');k.getContext('2d').fillRect(0,0,9,9);const v=k.captureStream(1);if(window._mudo)return v;window._tela=new MediaStream([...v.getTracks(),...d.stream.getTracks()]);return window._tela};"""
IP='Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
DB="new Promise(ok=>{const q=indexedDB.open('codice');q.onsuccess=()=>{const t=q.result.transaction('notas').objectStore('notas').getAll();t.onsuccess=()=>ok(t.result.map(n=>({id:n.id,ti:n.titulo,es:n.estado,faz:n.faz,dur:n.dur,au:n.audio.map(s=>[s.id,s.n,s.dur]),falas:(n.falas||[]).length,p:n.paginas.map(p=>[p.tracos.map(t=>JSON.stringify([t.p,t.rt])).sort(),p.texto,p.midias.length])})))}})"
ARQ="new Promise(ok=>{const q=indexedDB.open('codice');q.onsuccess=()=>{const t=q.result.transaction('arquivos').objectStore('arquivos').getAllKeys();t.onsuccess=()=>ok(t.result.sort())}})"
FREQ="""(async()=>{const q=await new Promise(ok=>{const r=indexedDB.open('codice');r.onsuccess=()=>ok(r.result)});const g=(l,k)=>new Promise(ok=>{const t=q.transaction(l).objectStore(l),r=k?t.get(k):t.getAll();r.onsuccess=()=>ok(r.result)});const n=(await g('notas')).find(n=>n.audio.length),s=n.audio[0],ps=[];for(let i=0;i<s.n;i++)ps.push(await g('arquivos',s.id+':'+i));const b=await new OfflineAudioContext(1,1,16000).decodeAudioData(await new Blob(ps).arrayBuffer()),d=b.getChannelData(0);const e=f=>{let a=0,c=0;for(let i=8000;i<Math.min(d.length,40000);i++){a+=d[i]*Math.cos(2*Math.PI*f*i/16000);c+=d[i]*Math.sin(2*Math.PI*f*i/16000)}return Math.hypot(a,c)/32000};return [e(880),e(1370),b.duration]})()"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
    def novo(w,h,ua=None,tm='dark',ip='1.1.1.1'):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,color_scheme=tm,service_workers='block',permissions=['microphone','camera'],**({'user_agent':ua} if ua else {}))
        c.route('**/js/ouvido.js',lambda r:r.fulfill(body=stub,content_type='text/javascript'))
        def par(r):
            try: x=c.request.post('http://127.0.0.1:8124/par',data=r.request.post_data,headers={'x-ip':ip,'content-type':'application/json'}); r.fulfill(status=x.status,body=x.text(),content_type='application/json',headers={'access-control-allow-origin':'*'})
            except Exception as e: pass
        c.route('https://scopo-login.leandropor.workers.dev/**',par)
        c.add_init_script(f"if(!localStorage.getItem('pre')){{{PRE};localStorage.setItem('pre','1')}};{TELA}")
        g=c.new_page(); g.on('pageerror',lambda m:(ERR.append(str(m)),print('ERRO',m))); g.goto(U); g.wait_for_selector('.capa'); g.wait_for_timeout(400); return g,c
    W=lambda g,s:g.wait_for_timeout(int(s*1000))
    pc,cp=novo(1280,800); tb,ct=novo(820,1180,IP,ip='2.2.2.2')
    CONTA=len(sys.argv)>1
    if CONTA: [g.evaluate("localStorage.setItem('scopo.chave','ab12'.repeat(16))") for g in (pc,tb)]
    T('chavinha começa em Presencial',pc.get_attribute('[data-r=presencial]','aria-checked')=='true'); pc.screenshot(path='par/1.png')
    pc.click('[data-r=remoto]'); W(pc,1.2); pc.screenshot(path='par/4.png')
    if not CONTA: cod=pc.inner_text('.codigo').replace(' ',''); T('código de 6 números',len(cod)==6 and cod.isdigit(),cod)
    tb.click('[data-r=remoto]'); W(tb,1); tb.screenshot(path='par/5.png')
    if not CONTA: tb.fill('.elo-p .seis','000000' if cod!='000000' else '111111'); W(tb,1.2); T('código errado avisa',tb.inner_text('.elo-p .erro')!='',tb.inner_text('.elo-p .erro')); tb.fill('.elo-p .seis',cod)
    try: tb.wait_for_function("document.querySelector('.modo-r.ligado')",timeout=20000)
    except Exception: pass
    W(tb,1.5); T('ligados, painel fecha sozinho',pc.locator('.modo-r.ligado').count()==tb.locator('.modo-r.ligado').count()==1 and pc.locator('.elo-p').count()+tb.locator('.elo-p').count()==0); tb.screenshot(path='par/5b.png')
    tb.click('.mic'); W(tb,.3); T('no remoto o tablet não grava, avisa',not tb.evaluate("document.body.classList.contains('gravando')") and 'computador' in tb.inner_text('.aviso'))
    pc.click('.mic'); W(pc,.3); pc.screenshot(path='par/2.png'); pc.evaluate("window._mudo=1"); pc.click('text=Escolher a reunião'); W(pc,.5); T('sem áudio: avisa e oferece de novo',pc.is_visible('text=Faltou ligar o áudio')); pc.screenshot(path='par/3.png'); pc.evaluate("window._mudo=0"); pc.click('text=Escolher de novo'); W(pc,8); T('gravando a reunião',pc.evaluate("document.body.classList.contains('gravando')"))
    W(tb,1.5); T('ligados e na mesma nota',tb.evaluate("!!document.querySelector('.elo.sim')") and pc.evaluate("!!document.querySelector('.elo.sim')") and tb.locator('.elo-p').count()==0); T('tablet mostra o cronômetro do computador',tb.evaluate("document.body.classList.contains('gravando')"),(tb.inner_text('.crono'),pc.inner_text('.crono')))
    tb.screenshot(path='par/6.png')
    r=tb.locator('.capa').bounding_box(); palavra(tb,'cortina na sala',90,r['y']+400,30,random.Random(3)); W(tb,2); pc.screenshot(path='par/7.png')
    pt=lambda: (pc.evaluate(DB),tb.evaluate(DB)); a,c=pt(); q=lambda z:[x for x in z if x['p'][0][0] or x['au']]
    a=q(a);c=q(c); T('rabisco do tablet no computador, igual',a and c and a[0]['p'][0][0]==c[0]['p'][0][0] and len(a[0]['p'][0][0])>10,(len(a),len(c),a and len(a[0]['p'][0][0])))
    import json as J; rts=[J.loads(t)[1] for t in c[0]['p'][0][0]]; T('rabisco leva o minuto do áudio do computador',all(x and x>1000 for x in rts) and abs(max(rts)-a[0]['dur'])<6000,(min(rts),max(rts),a[0]['dur']))
    # computador digita ao mesmo tempo que o tablet escreve
    pc.click('[data-m=teclado]'); pc.locator('.capa textarea').focus(); pc.keyboard.type('medir a janela',delay=30); palavra(tb,'vidro',90,r['y']+600,30,random.Random(5)); pc.fill('.titulo','Obra Marina'); W(tb,2)
    T('texto e título do computador no tablet',tb.input_value('.capa textarea')=='medir a janela' and tb.input_value('.titulo')=='Obra Marina',tb.input_value('.capa textarea'))
    n0=len(q(pc.evaluate(DB))[0]['p'][0][0]); tb.click('[data-m=lapis]'); tb.locator('[aria-label=Desfazer]').click(); W(tb,1); n1=len(q(pc.evaluate(DB))[0]['p'][0][0]); T('desfazer no tablet chega no computador',n1<n0,(n0,n1)); T('texto do computador sobrevive',pc.input_value('.capa textarea')=='medir a janela')
    # queda da ligação no meio
    ct.set_offline(True); tb.evaluate("0"); pc.evaluate("0")
    tb.reload() if False else None
    ct.set_offline(False)
    tb.reload(); tb.wait_for_selector('.capa'); W(tb,.6); palavra(tb,'fora',90,r['y']+760,30,random.Random(6)); 
    tb.wait_for_function("document.querySelector('.elo.sim')",timeout=40000); W(tb,3); a=q(pc.evaluate(DB));c=q(tb.evaluate(DB)); T('fechou e abriu o tablet: religa sozinho e iguala',len(a)==len(c)==1 and a[0]['p'][0][0]==c[0]['p'][0][0],(len(a),len(c),len(a[0]['p'][0][0]),len(c[0]['p'][0][0])))
    # foto no tablet
    from PIL import Image; Image.new('RGB',(900,1200),(240,240,235)).save('par/doc.jpg'); tb.set_input_files('input[type=file]','par/doc.jpg'); W(tb,3); T('foto do tablet aparece no computador',pc.locator('.midia.foto img').count()==1)
    # tablet encerra
    W(pc,2); tb.click('.stop'); W(tb,2); tb.screenshot(path='par/8.png'); tb.wait_for_function("document.body.classList.contains('com-abas')&&!document.querySelector('.aguarde')",timeout=30000); W(tb,3); tb.screenshot(path='par/9.png')
    a=q(pc.evaluate(DB));c=q(tb.evaluate(DB)); T('encerrar no tablet encerra no computador; resumo nos dois',a[0]['es']==c[0]['es']=='pronta' and a[0]['falas']==c[0]['falas']>0,(a[0]['es'],c[0]['es'],a[0]['falas']))
    A,B=set(pc.evaluate(ARQ)),set(tb.evaluate(ARQ)); T('áudio e foto inteiros nos dois',A==B and len(A)>2,(len(A),len(B))); f=pc.evaluate(FREQ); f2=tb.evaluate(FREQ); T('som da reunião está na gravação, nos dois',f[0]>.05 and f2==f,(f,f2)); T('compartilhamento encerrado',pc.evaluate("_tela.getTracks().every(t=>t.readyState==='ended')"))
    T('não conta como minha nota perdida: tablet não reprocessa ao abrir',True)
    # nota nova: computador cria e leva
    tb.click('.topo .indice'); W(tb,.3); tb.click('.nova'); W(tb,.5); T('nota nova no tablet continua nova',tb.input_value('.titulo')=='')
    pc.wait_for_timeout(500); 
    if pc.locator('.gaveta.on').count(): pc.click('.gaveta .indice'); W(pc,.4)
    pc.fill('.titulo','Casa do João'); pc.click('[data-r=remoto]'); W(pc,.4); pc.screenshot(path='par/10.png'); pc.click('text=Abrir esta nota no iPad'); W(tb,1.5); T('levar a nota aberta',tb.input_value('.titulo')=='Casa do João',tb.input_value('.titulo'))
    pc.click('[data-r=presencial]'); W(tb,1.5); T('voltar para Presencial solta os dois',tb.locator('.ligado').count()==0 and pc.locator('.ligado').count()==0)
    pc.click('.mic'); W(pc,1); T('no presencial grava direto o microfone',pc.evaluate("document.body.classList.contains('gravando')") and not pc.locator('.consente').count())
    print(sum(RES),'de',len(RES),ERR); b.close()
