# confere a porta de entrada: python3 porta.py https://www.vinciautomacao.com
import subprocess,sys
B=sys.argv[1];G='https://leandropor-glitch.github.io'
def c(p,m='GET',o=None,d=None,x=(),corpo=False):
    a=['curl','-s','-m','25','--path-as-is','-X',m,B+p,'-w','\n%{http_code}']
    if o:a+=['-H','Origin: '+o]
    if d is not None:a+=['-H','content-type: application/json','-d',d]
    for h in x:a+=['-H',h]
    r=subprocess.run(a,capture_output=True).stdout.decode('utf8','replace');t,s=r.rsplit('\n',1);return (s,t) if corpo else s
for p in ['/scopo/','/scopo','/leda/','/felyx/','/felix','/felyx/full.html','/leda/full.html','/felyx/casa4d/','/scopo/vendor/transformers.min.js','/scopo/js/app.js','/vinci/noticias-fotos.json']:print('abre',p,c(p))
for p in ['/felyx/previa-controle.html','/felyx/full-antes-22nov.html','/scopo/api/fila','/leda/../CLAUDE.md','/vinci/x.ts','/felyx/README.md','/leda/%2e%2e/notes/x.js','/scopo/../../felyx-2027/index.html']:print('fechado',p,c(p))
print('par sem origem',c('/scopo/api/par','POST',None,'{}'),'| outro site',c('/scopo/api/par','POST','https://evil.example','{}'),'| site',c('/scopo/api/par','POST',B,'{}',corpo=True),'| app',c('/scopo/api/par','POST','scopo://localhost','{}',corpo=True))
print('entrar',c('/scopo/api/entrar','POST',B,'{"email":"ninguem@exemplo.com","senha":"errada-123"}',corpo=True))
for r in ['/api/felix/mercado','/api/felix/noticias']:print(r,'site',c(r,o=B),'app',c(r,o=G),'outro',c(r,o='https://evil.example'))
print('preflight',c('/api/felix/app','OPTIONS',G,x=['access-control-request-method: POST','access-control-request-headers: content-type']))
print('login felyx vazio: site',c('/api/felix/app','POST',B,'{}',corpo=True)[1][:90],'| direto',subprocess.run(['curl','-s','-m','25','-X','POST','https://ia.uservinci.com/api/felix/app','-H','Origin: '+G,'-H','content-type: application/json','-d','{}'],capture_output=True).stdout.decode()[:90])
for p in ['/scopo/','/scopo/js/app.js','/leda/','/leda/full.html','/felyx/','/felyx/full.html']:
    t=c(p,corpo=True)[1];print('endereço do GitHub em',p,t.count('github.io/'),t.count('workers.dev'))
h=subprocess.run(['curl','-sI',B+'/felyx/'],capture_output=True,text=True).stdout.lower();print({k:(k in h) for k in ['content-security-policy','strict-transport-security','x-frame-options','x-content-type-options','permissions-policy']})
