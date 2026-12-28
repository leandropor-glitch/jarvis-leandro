import {DatabaseSync} from 'node:sqlite'; import http from 'node:http'; import {readFileSync,writeFileSync} from 'node:fs';
writeFileSync('/home/claude/work/par/w.mjs',readFileSync('/home/claude/jarvis-leandro/scopo-app/login/login.js')); const W=(await import('/home/claude/work/par/w.mjs')).default;
const db=new DatabaseSync(':memory:'); let gr=0;
const prep=(q,v=[])=>({bind:(...a)=>prep(q,a),run(){const o=Object.fromEntries(v.map((x,i)=>['?'+(i+1),x]));const s=db.prepare(q);return v.length?s.all(o):s.all()},async first(){return this.run()[0]??null}});
const env={BANCO:{prepare:q=>({...prep(q)}),batch:async xs=>xs.map(x=>({results:x.run()}))}};
http.createServer(async(q,s)=>{let b='';for await(const c of q)b+=c;const h=new Headers({Origin:'https://leandropor-glitch.github.io','CF-Connecting-IP':q.headers['x-ip']||'1.1.1.1'});const r=await W.fetch(new Request('https://x'+q.url,{method:q.method,headers:h,body:q.method==='POST'?b:undefined}),env).catch(e=>{console.log(e);return new Response('{}',{status:500})});s.writeHead(r.status,{'content-type':'application/json','access-control-allow-origin':'*','access-control-allow-headers':'*'});s.end(await r.text())}).listen(8124);
