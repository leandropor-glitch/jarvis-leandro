# gera o arquivo _headers do site: proteção para as páginas que não passam pela porta. Uso: cabecalhos.py pacote.zip|pasta
import sys,re,os,zipfile,hashlib,base64
o=sys.argv[1]
if o.endswith('.zip'):
    z=zipfile.ZipFile(o);ps={n:z.read(n) for n in z.namelist() if n.endswith(('.html','.js'))}
else:ps={os.path.relpath(os.path.join(d,f),o):open(os.path.join(d,f),'rb').read() for d,_,fs in os.walk(o) for f in fs if f.endswith(('.html','.js')) and '/.git' not in d}
ha=set();liga=set();fora=set()
for n,b in ps.items():
    t=b.decode('utf8','ignore')
    if n.endswith('.html'):
        for a,s in re.findall(r'<script([^>]*)>(.*?)</script>',t,re.S|re.I):
            m=re.search(r'src=["\']?([^"\' >]+)',a)
            if m:
                if m.group(1).startswith(('http','//')):fora.add((n,m.group(1)))
            elif s.strip() and 'ld+json' not in a:ha.add("'sha256-"+base64.b64encode(hashlib.sha256(s.replace('\r\n','\n').encode()).digest()).decode()+"'")
        if re.search(r'\son[a-z]+="',t):print('ATENÇÃO gesto embutido em',n,file=sys.stderr)
    if 'vendor/' not in n and 'three.min' not in n:
        for u in re.findall(r'(?:fetch|WebSocket|EventSource|API[A-Z_]*\s*=\s*(?:\(?window\.[A-Z_a-z]+\|\|)?)\(?\s*[\'"`](https?://[a-zA-Z0-9.-]+|wss?://[a-zA-Z0-9.-]+)',t):liga.add(u)
        for u in re.findall(r'[\'"`](https://[a-zA-Z0-9.-]*(?:uservinci\.com|palanteerhq\.com|script\.google\.com|n8n\.cloud))',t):liga.add(u)
print('fora',fora,'liga',liga,file=sys.stderr)
c="default-src 'self'; script-src 'self' 'wasm-unsafe-eval' blob: %s; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob: %s https://huggingface.co https://*.huggingface.co https://*.hf.co https://raw.githubusercontent.com; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self' https:; upgrade-insecure-requests"%(' '.join(sorted(ha)),' '.join(sorted(liga)))
assert len(c)<1900,len(c)
print('/*\n  Content-Security-Policy: '+c+'\n  X-Frame-Options: SAMEORIGIN\n  X-Content-Type-Options: nosniff\n  Strict-Transport-Security: max-age=31536000\n  Referrer-Policy: strict-origin-when-cross-origin\n\n/fixo/*\n  Cache-Control: public, max-age=604800\n  Cross-Origin-Resource-Policy: same-origin')
