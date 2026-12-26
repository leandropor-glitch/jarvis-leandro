import subprocess,re,json,glob,hashlib,time,urllib.request as U,urllib.error
B='http://127.0.0.1:8787'
def mail(de,auth='mx.cloudflare.net; spf=pass; dkim=pass; dmarc=pass',h='',env=None):
    raw=(f'Authentication-Results: {auth}\r\n' if auth else '')+h+f'From: Ana <{de}>\r\nTo: scopo@uservinci.com\r\nMessage-ID: <{time.time()}@x.com>\r\nSubject: oi\r\nDate: Sat, 26 Dec 2026 13:00:00 -0300\r\n\r\nquero entrar\r\n'
    r=subprocess.run(['curl','-s','-X','POST',f'{B}/cdn-cgi/handler/email?from={env or de}&to=scopo@uservinci.com','--data-binary',raw],capture_output=True,text=True); time.sleep(.8); return r.stdout[:120]
def log(): return open('dev.log').read()
def P(rota,**d):
    q=U.Request(B+rota,json.dumps(d).encode(),{'Origin':'scopo://localhost','content-type':'application/json'})
    try: return U.urlopen(q).read().decode()
    except urllib.error.HTTPError as e: return f'{e.code} {e.read().decode()}'
def codigo():
    fs=sorted(glob.glob('.wrangler/tmp/**/*',recursive=True)); c=None
    for f in fs:
        try: t=open(f).read()
        except: continue
        m=re.search(r'confirma(?:ção|=C3=A7=C3=A3o)[^0-9]{1,80}?(\d{6})',t); 
        if m: c=m[1]
    return c or (re.findall(r'(?:é|=C3=A9):? ?(\d{6})',log()) or [None])[-1]
k=lambda s: hashlib.sha256(s.encode()).hexdigest()
print('email',mail('ana@exemplo.com')); c=codigo(); print('codigo',c); 
print('errado',P('/criar',email='ana@exemplo.com',codigo='000000',chave=k('a'))); print('certo',P('/criar',email='Ana@exemplo.com ',codigo=c,chave=k('a'))); print('reuso',P('/criar',email='ana@exemplo.com',codigo=c,chave=k('b')))
print('entrar',P('/entrar',email='ana@exemplo.com',chave=k('a')),'senha errada',P('/entrar',email='ana@exemplo.com',chave=k('z')),'inexistente',P('/entrar',email='x@y.com',chave=k('z')))
print('falso',mail('vitima@exemplo.com','mx.cloudflare.net; dmarc=fail')); print('forjado',mail('vitima@exemplo.com','evil.com; dmarc=pass')); print('remetente trocado',mail('vitima@exemplo.com',env='golpe@mal.com')); print('robo',mail('bot@exemplo.com',h='Auto-Submitted: auto-replied\r\n'))
print('respostas enviadas',len(re.findall(r'(?i)replied|reply',log()))); print('apagar',P('/apagar',email='ana@exemplo.com',chave=k('a')),P('/entrar',email='ana@exemplo.com',chave=k('a')))
