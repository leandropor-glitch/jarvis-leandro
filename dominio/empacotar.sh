#!/bin/zsh
# monta o pacote do site inteiro: site ao vivo (producao.zip) + porta + bibliotecas + cabeçalhos. Roda no Mac.
set -e; cd ~/FelyxApp/scopo/dominio; C=$(git ls-remote https://github.com/leandropor-glitch/jarvis-leandro main | cut -c1-40); U=https://raw.githubusercontent.com/leandropor-glitch/jarvis-leandro/$C
rm -rf novo; mkdir -p novo/fixo; for f in _worker.js _routes.json cabecalhos.py fixo/livekit-2.9.0.js fixo/simli-3.2.0.js; do curl -sf $U/dominio/$f -o novo/$f; done
cp ~/FelyxApp/scopo/transformers.min.js novo/fixo/transformers-4.3.2.min.js
python3 - <<'P'
import zipfile
# o menu Felyx do site continua levando à página de assinatura, como antes; /felyx/ é o aplicativo
TROCA={'felyx.html':'<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Felyx</title><meta http-equiv="refresh" content="0;url=https://ia.uservinci.com/felyx/assinar/"><link rel="canonical" href="https://ia.uservinci.com/felyx/assinar/"></head><body><a href="https://ia.uservinci.com/felyx/assinar/">Felyx</a></body></html>'}
a=zipfile.ZipFile('producao.zip');b=zipfile.ZipFile('novo/base.zip','w',zipfile.ZIP_DEFLATED)
for i in a.infolist():
    if i.filename not in('_worker.js','_routes.json'):b.writestr(i.filename,TROCA.get(i.filename) or a.read(i))
b.close()
P
python3 novo/cabecalhos.py novo/base.zip > novo/_headers
python3 - <<'P'
import zipfile
b=zipfile.ZipFile('novo/base.zip','a',zipfile.ZIP_DEFLATED)
for f in('_worker.js','_routes.json','_headers','fixo/livekit-2.9.0.js','fixo/simli-3.2.0.js','fixo/transformers-4.3.2.min.js'):b.write('novo/'+f,f)
print(len(b.namelist()),b.testzip());b.close()
P
mv novo/base.zip saida/producao-4.zip; shasum -a 256 saida/producao-4.zip novo/fixo/* novo/_worker.js; head -c 900 novo/_headers
