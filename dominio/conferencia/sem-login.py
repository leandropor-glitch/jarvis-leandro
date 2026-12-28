# bate em cada rota do servidor sem sessão e com sessão inventada; nenhuma pode devolver dado de ninguém
import subprocess,json,sys
B=sys.argv[1];O=sys.argv[2]
def p(r,d,m='POST'):
    a=['curl','-s','-m','25','-X',m,B+r,'-H','Origin: '+O,'-w','\n%{http_code}']
    if m=='POST':a+=['-H','content-type: application/json','-d',json.dumps(d)]
    x=subprocess.run(a,capture_output=True).stdout.decode('utf8','replace').rsplit('\n',1);print(m,r,json.dumps(d)[:90],'->',x[1],len(x[0]),x[0][:170].replace('\n',' '))
F='AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
for r in ['/api/felix/app','/api/felyx-pre-vps/felix/app','/api/leda/app','/api/felyx-beta-81/felix/app']:
    for a in ['sessao','eu','cenas','casa','perfil','listar','memoria','dispositivos']:
        p(r,{'acao':a,'token':F,'produto':'felyx'})
for r in ['/api/felyx-cenas','/api/felyx-pre-vps/felyx-cenas']:
    p(r,{'acao':'ler','tipo':'cenas','produto':'felyx'});p(r,{'acao':'ler','tipo':'cenas-google-v2','produto':'felyx','estrutura':'google-v1:'+'0'*64,'token':F});p(r,{'acao':'ler','tipo':'cenas','produto':'felyx','token':F,'telefone':'21900000000'})
for r in ['/api/felix/token','/api/felyx-pre-vps/felix/token','/api/leda/token']:p(r,{},'GET');p(r,{});p(r,{'token':F})
for r in ['/api/vinci/onboarding','/api/vinci/ia','/api/felyx-pre-vps/vinci/ia','/api/vinci/casa-atualizar','/api/felix/pergunta','/api/leda/pergunta','/api/felix/simli-sessao','/api/felix/liveavatar','/api/felyx-beta-82/planta']:p(r,{});p(r,{'token':F,'pergunta':'oi','texto':'oi'})
