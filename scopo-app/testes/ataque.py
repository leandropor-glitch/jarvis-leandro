import json,urllib.request as U,urllib.error,secrets,collections
def P(ip,rota='/par',**d):
    q=U.Request('http://127.0.0.1:8124'+rota,json.dumps(d).encode(),{'Origin':'scopo://localhost','content-type':'application/json','x-ip':ip})
    try:return U.build_opener(U.ProxyHandler({})).open(q).status
    except urllib.error.HTTPError as e:return e.code
c=collections.Counter(P('6.6.6.7',sala=secrets.token_hex(32),eu=secrets.token_hex(16),b='x'*500) for _ in range(300));print('salas inventadas, atacante',dict(c))
s,e=secrets.token_hex(32),secrets.token_hex(16);print('vizinho',collections.Counter(P('5.5.5.5',sala=s,eu=e,b='oi') for _ in range(100)))
print('entrar',collections.Counter(P('4.4.4.5','/entrar',email='a@b.com',chave='0'*64) for _ in range(80)))
