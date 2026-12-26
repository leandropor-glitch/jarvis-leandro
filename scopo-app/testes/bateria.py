# Bateria do Scopo: cada linha é um teste com resultado esperado. Saída: bateria.json
exec(open('/home/claude/work/t4.py').read().split('with sync_playwright')[0])
import time,os,re,base64
from PIL import Image
Image.new('RGB',(900,1200),(240,240,235)).save(O+'doc.jpg'); open(O+'planta.pdf','wb').write(b'%PDF-1.4'+b'0'*240000)
RES=[]; ERR=[]; U='http://127.0.0.1:8123/notes/'
def T(area,nome,ok,obs=''):
    RES.append([area,nome,bool(ok),str(obs)[:160]]); print('OK  ' if ok else 'FALHA',area,'|',nome,'|',str(obs)[:160],flush=True)
def grupo(f):
    try: f()
    except Exception as e: T(f.__name__,'grupo interrompido',False,str(e).split('\n')[0][:150])
PRE="localStorage.setItem('scopo.dicas2','1');localStorage.setItem('codice.ok','1');localStorage.setItem('scopo.conta','teste@exemplo.com')"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
    def novo(w=390,h=844,t='dark',pre=PRE,sem=False,sw='block',ctx=None):
        c=ctx or b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,color_scheme=t,service_workers=sw,permissions=[] if sem else ['microphone','camera','clipboard-read','clipboard-write'],accept_downloads=True)
        c.route('**/js/ouvido.js',lambda r:r.fulfill(body=stub,content_type='text/javascript'))
        if pre: c.add_init_script(f"if(!localStorage.getItem('pre')){{{pre};localStorage.setItem('pre','1')}}")
        g=c.new_page(); g.on('pageerror',lambda m:ERR.append(str(m)[:200])); g.goto(U); g.wait_for_selector('.capa' if pre else '.login',timeout=15000); g.wait_for_timeout(350); return g,c
    conta=lambda g,s:g.locator(s).count()
    def gravada(g,seg=2.6,titulo='Cobertura Marina'):
        g.click('.chave >> nth=0'); g.fill('.titulo',titulo); g.click('.chave >> nth=0'); g.click('.mic'); g.wait_for_timeout(int(seg*1000))
    def fecha(g): g.click('.stop'); g.wait_for_selector('.gaveta.on',timeout=8000); g.wait_for_timeout(900)
    def abertura():
        g,c=novo(pre="localStorage.setItem('scopo.conta','a@b.co')"); 
        T('Abertura','aviso de microfone, câmera e privacidade aparece',conta(g,'.consente')==1); g.click('.consente .cheio'); g.wait_for_selector('.dicas')
        ts=[]; 
        for i in range(6): ts.append(g.inner_text('.pe-dica h2')); g.wait_for_timeout(250); T('Abertura',f'dica {i+1} cabe na tela sem cortar',g.evaluate("(()=>{const r=document.querySelector('.pe-dica').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1})()"),ts[-1]); g.click('.pe-dica .cheio')
        T('Abertura','seis dicas diferentes e fecham no caderno',len(set(ts))==6 and conta(g,'.dicas')==0); g.reload(); g.wait_for_selector('.capa'); g.wait_for_timeout(400); T('Abertura','não repete dica nem aviso ao reabrir',conta(g,'.dicas')+conta(g,'.consente')==0)
        g.click('.topo .indice'); g.wait_for_timeout(300); g.click('text=Ver as dicas'); g.wait_for_timeout(300); T('Abertura','"Ver as dicas" reabre',conta(g,'.dicas')==1); g.keyboard.press('Escape'); g.wait_for_timeout(100); T('Abertura','fecha com Esc',conta(g,'.dicas')==0); c.close()
    def semzoom():
        g,c=novo(); s=c.new_cdp_session(g)
        try: s.send('Input.synthesizePinchGesture',{'x':190,'y':400,'scaleFactor':2.5})
        except Exception: pass
        T('Regras','sem zoom na pinça',g.evaluate('visualViewport.scale')==1,g.evaluate('visualViewport.scale')); T('Regras','campos com letra de 16 px ou mais (iPhone não amplia ao tocar)',g.evaluate("[...document.querySelectorAll('input:not([type=file]),textarea')].every(e=>parseFloat(getComputedStyle(e).fontSize)>=16)"),g.evaluate("[...document.querySelectorAll('input:not([type=file]),textarea')].map(e=>e.className+parseFloat(getComputedStyle(e).fontSize)).join(' ')")); c.close()
    def escrita():
        g,c=novo(); r=g.locator('.capa').bounding_box(); ln=34*390/420; R=random.Random(8)
        palavra(g,'Obra',56,r['y']+2*ln-5,30,R); g.wait_for_timeout(1100); palavra(g,'cortina na sala',56,r['y']+6*ln-3,23,R); g.wait_for_timeout(1500)
        n=g.evaluate("new Promise(ok=>{const q=indexedDB.open('codice');q.onsuccess=()=>{const t=q.result.transaction('notas').objectStore('notas').getAll();t.onsuccess=()=>ok(t.result.map(n=>n.paginas[0].tracos.length))}})"); T('Escrita','rabisco salvo sozinho, sem botão',n and n[0]>10,n)
        g.reload(); g.wait_for_selector('.capa'); g.click('.topo .indice'); g.wait_for_timeout(300); T('Escrita','nota aparece no índice depois de fechar e abrir',conta(g,'.item')==1); T('Escrita','título escrito à mão vira o nome no índice',conta(g,'.item canvas.mini')==1)
        g.click('.item .nome'); g.wait_for_timeout(500); T('Escrita','rabisco volta igual',g.evaluate("(()=>{const c=document.querySelector('.capa canvas');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)n+=d[i]>40;return n})()")>800)
        g.click('.chave >> nth=0'); g.keyboard.type('texto do teclado'); g.wait_for_timeout(600); T('Escrita','chave muda para teclado e digita',g.locator('.capa textarea').input_value()=='texto do teclado'); g.click('.chave >> nth=0')
        g.click('.chave >> nth=1'); T('Escrita','chave de linhas e quadriculado',g.get_attribute('#mesa','data-papel')=='quad'); g.click('.chave >> nth=1'); T('Escrita','volta para linhas',g.get_attribute('#mesa','data-papel')=='linhas')
        t0=g.evaluate("document.documentElement.dataset.tema"); g.click('[aria-label^="Usar tela"]'); t1=g.evaluate("document.documentElement.dataset.tema"); cor=g.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--caneta')"); g.reload(); g.wait_for_selector('.capa'); T('Escrita','claro e escuro troca e fica guardado',t0=='escuro' and t1=='claro' and g.evaluate("document.documentElement.dataset.tema")=='claro'); T('Escrita','caneta azul no claro',cor.strip()=='#1f3f9f',cor); c.close()
    def viradas():
        for nome,w,hh in (('iPhone em pé',390,844),('iPhone pequeno',320,568),('iPhone deitado',844,390),('Duo aberto',860,640),('iPad deitado',1180,820),('iPad em pé',820,1180)):
            g,c=novo(w,hh,'light'); s=c.new_cdp_session(g); P=lambda x,y:[{'x':x,'y':y,'id':0}]
            onde=lambda:g.evaluate("document.querySelector('.livro')?+document.querySelector('.aberto .num').textContent:Math.round(document.querySelector('#mesa').scrollTop/document.querySelector('#mesa').clientHeight)+1")
            def seta(v=False):
                for e in g.locator('.vira.atras' if v else '.vira:not(.atras)').all():
                    q=e.bounding_box()
                    if q and 0<=q['y']<hh: return q['x']+q['width']/2,q['y']+q['height']/2
            def arr(A,B,fim='touchEnd'):
                s.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':P(*A)})
                for i in range(1,16): s.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':P(A[0]+(B[0]-A[0])*i/15,A[1]+(B[1]-A[1])*i/15)}); g.wait_for_timeout(8)
                s.send('Input.dispatchTouchEvent',{'type':fim,'touchPoints':[]}); g.wait_for_timeout(850)
            livro=conta(g,'.livro'); d=2 if livro else 1; x,y=seta(); F=(max(8,x-w*.5),y) if livro else (x,max(70,y-hh*.55))
            T('Folha',f'{nome}: {"duas páginas" if livro else "uma folha por tela"}',livro==(w>hh)); T('Folha',f'{nome}: seta longe da borda (30 px ou mais)',min(x-38,w-x-38,hh-y-23)>=30 or min(x,w-x)>=60 and hh-y>=50,f'{round(min(x,w-x))} px do lado, {round(hh-y)} px de baixo')
            g.touchscreen.tap(x,y); g.wait_for_timeout(900); a1=onde(); X=seta(True); g.touchscreen.tap(*X); g.wait_for_timeout(900); a2=onde(); arr((x,y),F); a3=onde(); X=seta(True); arr(X,(min(w-8,X[0]+w*.5),X[1]) if livro else (X[0],X[1]+hh*.55)); a4=onde(); arr((x,y),F,'touchCancel'); a5=onde(); arr((w-3,hh*.4),(w*.2,hh*.4)); arr((3,hh*.4),(w*.8,hh*.4)); arr((w*.4,hh-3),(w*.4,hh*.4)); arr((w*.4,2),(w*.4,hh*.6)); a6=onde()
            T('Folha',f'{nome}: toque vira e volta',(a1,a2)==(1+d,1),(a1,a2)); T('Folha',f'{nome}: arrasto vira e volta',(a3,a4)==(1+d,1),(a3,a4)); T('Folha',f'{nome}: gesto tomado pelo sistema não vira',a5==1); T('Folha',f'{nome}: as quatro bordas não viram',a6==1); T('Folha',f'{nome}: nada passa da largura da tela',g.evaluate('document.documentElement.scrollWidth<=innerWidth')); T('Folha',f'{nome}: botões de baixo inteiros na tela',g.evaluate("[...document.querySelectorAll('.pe button,.topo button:not([hidden])')].filter(e=>e.offsetParent).every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5})")); c.close()
        g,c=novo(860,640); r=g.locator('.capa').bounding_box(); palavra(g,'garagem',r['x']+60,r['y']+150,22,random.Random(2)); g.wait_for_timeout(1300); q="new Promise(ok=>{const q=indexedDB.open('codice');q.onsuccess=()=>{const t=q.result.transaction('notas').objectStore('notas').getAll();t.onsuccess=()=>ok(t.result[0].paginas.reduce((s,p)=>s+p.tracos.length,0))}})"; a=g.evaluate(q); g.set_viewport_size({'width':640,'height':860}); g.wait_for_timeout(700); m=conta(g,'.folha-v')>0; g.set_viewport_size({'width':860,'height':640}); g.wait_for_timeout(700); T('Folha','girar o aparelho troca caderno por bloco e não perde nada',m and conta(g,'.livro')==1 and g.evaluate(q)==a,a); c.close()
    def gravacao():
        g,c=novo(t='light'); T('Gravação','antes de gravar não há stop nem cronômetro',not g.is_visible('.stop') and not g.is_visible('.crono')); g.click('.mic'); g.wait_for_timeout(2300)
        T('Gravação','cronômetro liga sozinho e anda',g.inner_text('.crono') in('00:01','00:02','00:03'),g.inner_text('.crono')); T('Gravação','hora exata aparece com segundos',re.fullmatch(r'\d\d:\d\d:\d\d',g.inner_text('.hora')) is not None,g.inner_text('.hora')); T('Gravação','bola toda cinza, sem o desenho do microfone',g.evaluate("getComputedStyle(document.querySelector('.mic svg *')).stroke")=='none'); T('Gravação','stop só com borda, sem vermelho',g.evaluate("getComputedStyle(document.querySelector('.stop')).borderColor")=='rgb(0, 0, 0)')
        g.click('.mic'); g.wait_for_timeout(500); a=g.inner_text('.crono'); g.wait_for_timeout(1300); T('Gravação','tocar de novo pausa e o tempo para',g.inner_text('.crono')==a and g.is_visible('.stop')); g.click('.mic'); g.wait_for_timeout(1500); T('Gravação','retoma de onde parou',g.inner_text('.crono')>a)
        a=g.inner_text('.crono'); g.click('[aria-label="Fotografar documento"]'); g.wait_for_timeout(1600); cam=g.evaluate("!!document.querySelector('video')"); T('Gravação','câmera abre e o áudio continua',cam and g.inner_text('.crono')>a and g.evaluate("document.body.classList.contains('gravando')")); g.click('.cam-sair'); g.wait_for_timeout(200)
        r=g.locator('.capa').bounding_box(); palavra(g,'garagem',60,r['y']+8*31,23,random.Random(2)); T('Gravação','escrever não interrompe a gravação',g.evaluate("document.body.classList.contains('gravando')")); g.click('.topo .indice'); g.wait_for_timeout(300); g.click('.nova'); g.wait_for_timeout(200); T('Gravação','não deixa abrir outra nota gravando',g.evaluate("document.body.classList.contains('gravando')")); g.click('.gaveta .indice'); g.wait_for_timeout(300)
        g.reload(); g.wait_for_selector('.capa'); g.wait_for_timeout(900); T('Gravação','fechar no meio não perde o áudio: a nota volta com o stop',g.is_visible('.stop'),g.inner_text('.crono')); fecha(g); T('Gravação','encerrar guarda e abre o índice',conta(g,'.item')>=1); T('Gravação','depois de encerrar abre caderno novo',not g.is_visible('.stop')); c.close()
        g,c=novo(sem=True); g.evaluate("navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('x','NotAllowedError'));0"); g.click('.mic'); g.wait_for_timeout(500); T('Gravação','microfone negado mostra aviso claro','bloqueado' in g.inner_text('body')); c.close()
    def leitura():
        g,c=novo(); gravada(g,2.2,'Obra <img src=x onerror=window.X=1>'); r=g.locator('.capa').bounding_box(); palavra(g,'parede azul',60,r['y']+6*31.6-3,24,random.Random(3)); g.wait_for_timeout(1200); fecha(g); g.click('.item .nome'); g.wait_for_timeout(700)
        t=g.inner_text('article'); T('Resumo','resumo pronto para validar','Validar resumo' in t); T('Resumo','pergunta qual voz é a minha','Qual dessas vozes é a sua?' in t); T('Resumo','nomes tirados da conversa',g.evaluate("[...document.querySelectorAll('.vozes input')].map(e=>e.value).sort().join()")=='Leandro,Marina',g.evaluate("[...document.querySelectorAll('.vozes input')].map(e=>e.value).join()")); g.locator('.vozes > div').filter(has=g.locator('input')).nth(g.evaluate("[...document.querySelectorAll('.vozes input')].findIndex(e=>e.value=='Leandro')")).locator('.sou').click(); g.wait_for_timeout(400); t=g.inner_text('article')
        i,j=t.find('Você ficou de retornar'),t.find('Ficaram de retornar a você'); T('Resumo','o que prometi fica no lado certo','proposta' in t[i:j],t[i:j][:120].replace('\n',' ')); T('Resumo','o que prometeram a mim fica no lado certo','planta' in t[j:j+300]); T('Resumo','agenda com dia e hora','terça' in t); 
        g.click('.abas >> text=Relatório'); g.wait_for_timeout(400); t=g.inner_text('article'); k=t.find('Perfil psicológico'); T('Relatório','perfil só dos outros, sem quem anota','Marina' in t[k:] and '\nLeandro\n' not in t[k:t.find('Aprofundar')]); g.click('.abas >> text=Transcrição'); g.wait_for_timeout(300); T('Transcrição','falas com nome, minuto e anotação no meio',conta(g,'.fala')>=9 and conta(g,'.anotou')>=1)
        g.click('text=Ver o momento'); g.wait_for_timeout(300); T('Momento','mostra o rabisco e o que era dito',conta(g,'.momento .recorte')==1 and 'dizia' in g.inner_text('.momento') or 'disse' in g.inner_text('.momento')); g.click('.volta button >> nth=0'); g.wait_for_timeout(700); T('Momento','botão toca o áudio',conta(g,'.volta .tocando')==1); g.click('.momento header button')
        g.click('.abas >> text=Caderno'); g.wait_for_timeout(500); ok=False
        for dx in range(0,14,2):
            g.mouse.click(60+dx,r['y']+6*31.6-9+ (g.locator('.capa').bounding_box()['y']-r['y'])); g.wait_for_timeout(150)
            if conta(g,'.momento'): ok=True; break
        T('Momento','tocar no rabisco abre o momento',ok); ok and g.click('.momento header button'); g.click('.abas >> text=Resumo'); g.wait_for_timeout(300); g.click('text=Validar resumo'); g.wait_for_timeout(300); T('Obsidian','só oferece depois de validar','Jogar esta nota no Obsidian?' in g.inner_text('article'))
        with g.expect_download() as d: g.click('text=Baixar o arquivo')
        md=open(d.value.path(),encoding='utf8').read(); T('Obsidian','arquivo com ficha, resumo, promessas, perfil, desenho e transcrição',all(x in md for x in('tags: [reuniao, scopo]','## Resumo','## O que eu fiquei de retornar','## Perfil dos participantes','data:image/svg+xml','## Transcrição')),d.value.suggested_filename)
        g.click('text=Copiar só o texto'); g.wait_for_timeout(300); pk=g.evaluate('navigator.clipboard.readText()'); T('Sua IA','pedido pronto pede participantes, promessas e perfil',all(x in pk for x in('"participantes"','perfil psicológico','Quem anotou: Leandro','TRANSCRIÇÃO'))); g.fill('textarea[placeholder^="Cole"]','isto não é resposta'); g.click('text=Ler a resposta'); g.wait_for_timeout(200); T('Sua IA','resposta errada avisa e não estraga a nota','Não achei o bloco' in g.inner_text('body'))
        rp={"scopo":1,"resumo":"Resumo da IA forte <b>x</b>","devo":[{"quem":"Leandro","texto":"mandar a proposta","quando":"sexta"}],"participantes":[{"nome":"Marina","papel":"arquiteta","perfil":"Objetiva <img src=x onerror=window.X=2>","padroes":["Quer prazo por escrito"],"provas":[{"minuto":"00:09","frase":"Tenho receio do prazo"}]}]}; g.fill('textarea[placeholder^="Cole"]','Aqui está:\n```json\n'+json.dumps(rp,ensure_ascii=False)+'\n```'); g.click('text=Ler a resposta'); g.wait_for_timeout(600); T('Sua IA','resposta certa volta para a nota e pede nova validação','Resumo da IA forte' in g.input_value('textarea.resumo') and 'Validar resumo' in g.inner_text('article')); g.click('.abas >> text=Relatório'); g.wait_for_timeout(300); T('Sua IA','perfil e padrões guardados','Quer prazo por escrito' in g.inner_text('article')); T('Segurança','código escondido em título ou resposta de IA não roda',g.evaluate('window.X')is None); c.close()
    def arquivos():
        g,c=novo(); gravada(g,2.4); g.set_input_files('input[type=file]',[O+'doc.jpg',O+'planta.pdf']); g.wait_for_timeout(1000); T('Arquivos','anexar não interrompe o áudio',g.evaluate("document.body.classList.contains('gravando')")); g.click('.topo .indice'); g.wait_for_timeout(300); g.click('.clipe'); g.wait_for_timeout(500); t=g.inner_text('.arqs').replace('\n',' | '); T('Arquivos','clipe abre foto, gravação com duração, arquivo e total',all(x in t for x in('1 foto','Gravação, 00:0','1 arquivo','Total da nota')),t); g.click('.gaveta .indice'); g.wait_for_timeout(300); fecha(g); c.close()
    def pesado():
        g,c=novo(); g.evaluate("""new Promise(ok=>{const q=indexedDB.open('codice');q.onsuccess=()=>{const s=q.result.transaction('notas','readwrite').objectStore('notas');const g=s.getAll();g.onsuccess=()=>{for(let k=0;k<200;k++){const pg=()=>({tracos:Array.from({length:120},(_,i)=>({p:Array.from({length:90},(_,j)=>j%3===2?.6:40+((i*7+j*3)%340)),rt:null})),texto:'',tl:{},midias:[]});s.put({id:'x'+k,criada:Date.now()-k*864e5,titulo:'Reunião '+k,local:'',W:420,linhas:11,papel:'linhas',estado:'aberta',paginas:Array.from({length:k?2:40},pg),audio:[],dur:0,falas:[],vozes:{},fundo:null})}s.transaction.oncomplete=()=>ok(1)}}})"""); t=time.time(); g.reload(); g.wait_for_selector('.capa'); a=time.time()-t; t=time.time(); g.click('.topo .indice'); g.wait_for_selector('.item'); g.wait_for_timeout(50); bb=time.time()-t; n=conta(g,'.item'); t=time.time(); g.click('.item .nome >> nth=0'); g.wait_for_selector('.capa'); cc=time.time()-t; T('Carga','200 notas: abre, lista e entra numa nota de 40 páginas',n>=200 and max(a,bb,cc)<3,f'abrir {a:.1f}s, índice {bb:.1f}s, nota {cc:.1f}s'); c.close()
    def semnet():
        c=b.new_context(viewport={'width':390,'height':844},has_touch=True); c.add_init_script(PRE); g=c.new_page(); g.goto(U); g.wait_for_selector('.capa',timeout=20000); g.wait_for_timeout(2500); c.set_offline(True); g.reload(); g.wait_for_timeout(1500); T('Sem internet','abre e escreve sem internet',conta(g,'.capa')==1 and conta(g,'.login')==0); c.set_offline(False); c.close()
    def acess():
        g,c=novo(); T('Acessibilidade','todo botão tem nome para leitor de tela',g.evaluate("[...document.querySelectorAll('button,a,input,textarea')].filter(e=>e.offsetParent&&!(e.getAttribute('aria-label')||e.textContent.trim()||e.labels?.length||e.placeholder)).length")==0)
        q="""(()=>{const L=c=>{const v=c.match(/[\\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};const bg=L(getComputedStyle(document.body).backgroundColor);return [...document.querySelectorAll('.vira,.num,.topo button,.pe button')].filter(e=>e.offsetParent).map(e=>{const f=L(getComputedStyle(e).color);return +((Math.max(f,bg)+.05)/(Math.min(f,bg)+.05)).toFixed(1)}).sort((a,b)=>a-b)[0]})()"""
        for t in('escuro','claro'): g.evaluate(f"document.documentElement.dataset.tema='{t}'"); v=g.evaluate(q); T('Acessibilidade',f'contraste dos símbolos no {t} (mínimo 3)',v>=3,v)
        c.close()
    so=sys.argv[1:]
    for f in (abertura,semzoom,escrita,viradas,gravacao,leitura,arquivos,pesado,semnet,acess):
        if not so or f.__name__ in so: grupo(f)
    T('Geral','nenhum erro de programação durante a bateria',not ERR,'; '.join(sorted(set(ERR)))); b.close()
json.dump(RES,open(O+'bateria.json','w'),ensure_ascii=False,indent=0); print(sum(r[2] for r in RES),'de',len(RES))
