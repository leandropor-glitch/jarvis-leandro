import json,os
exec(open('/home/claude/work/t4.py').read().split('with sync_playwright')[0]); W='/home/claude/work/wr/'
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,color_scheme='light',service_workers='block'); g=c.new_page(); g.on('pageerror',lambda m:print('ERRO',m))
    def idx(r): x=r.fetch(); r.fulfill(response=x,body=x.text().replace('https://scopo-login.leandropor.workers.dev','http://login.teste'))
    c.route('**/notes/',idx)
    def api(r):
        import urllib.request as U,urllib.error
        q=U.Request('http://127.0.0.1:8787'+r.request.url.split('login.teste')[1],r.request.post_data.encode() if r.request.post_data else b'',{'Origin':'scopo://localhost','content-type':'application/json'})
        try: x=U.urlopen(q); st,t=x.status,x.read()
        except urllib.error.HTTPError as e: st,t=e.code,e.read()
        r.fulfill(status=st,body=t,headers={'access-control-allow-origin':'*','access-control-allow-headers':'content-type'})
    c.route('http://login.teste/**',api); g.goto('http://127.0.0.1:8123/notes/'); g.wait_for_selector('.login'); g.screenshot(path=O+'k0.png')
    g.fill('[name=email]','carla@exemplo.com'); g.click('.login .cheio'); g.wait_for_selector('.seis'); g.screenshot(path=O+'k1.png'); cod=json.load(open(W+'recebido.json'))['codigo']
    g.fill('.seis','999999' if cod!='999999' else '111111'); g.wait_for_timeout(700); print('errado:',g.inner_text('.erro')); g.fill('.seis',cod); g.wait_for_selector('[name=senha]'); g.fill('[name=senha]','caderno123'); g.fill('[name=outra]','caderno12'); g.click('.login .cheio'); g.wait_for_timeout(200); print('diferente:',g.inner_text('.erro')); g.screenshot(path=O+'k2.png')
    g.fill('[name=outra]','caderno123'); g.click('.login .cheio'); g.wait_for_selector('.login',state='detached'); print('abriu',g.evaluate("localStorage['scopo.conta']")); g.reload(); g.wait_for_selector('.consente'); print('recarregou sem login',g.locator('.login').count()==0)
    g.evaluate("localStorage.removeItem('scopo.conta')"); g.reload(); g.click('text=Já tenho senha'); g.fill('[name=email]','carla@exemplo.com'); g.fill('[name=senha]','caderno123'); g.click('.login .cheio'); g.wait_for_selector('.login',state='detached'); print('entrou com senha')
    g.evaluate("localStorage.setItem('codice.ok','1');localStorage.setItem('scopo.dicas2','1')"); g.reload(); g.wait_for_selector('.capa'); g.wait_for_timeout(500); g.click('.topo .indice'); g.wait_for_timeout(300); g.click('text=Minha conta'); g.wait_for_timeout(200); g.screenshot(path=O+'k3.png'); g.fill('[name=senha]','errada123'); g.click('text=Apagar o meu login'); g.wait_for_timeout(1500); print('apagar com senha errada:',g.inner_text('.erro')); g.fill('[name=senha]','caderno123'); g.click('text=Apagar o meu login'); g.wait_for_selector('text=Crie o seu acesso'); print('apagou e voltou ao começo'); g.click('text=Já tenho senha'); g.fill('[name=email]','carla@exemplo.com'); g.fill('[name=senha]','caderno123'); g.click('.login .cheio'); g.wait_for_timeout(1500); print('login apagado não entra:',g.inner_text('.erro'))
    open(W+'fora','w').close(); g.evaluate("localStorage.removeItem('scopo.conta')"); g.reload(); g.fill('[name=email]','duda@exemplo.com'); g.click('.login .cheio'); g.wait_for_selector('text=Só mais um toque'); print('carteiro fora: caminho de reserva'); os.remove(W+'fora'); b.close()
