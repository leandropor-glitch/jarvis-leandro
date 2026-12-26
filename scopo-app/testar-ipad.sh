#!/bin/zsh
# Testa o Scopo no iPad de verdade (cabo): compila, instala, roda o roteiro e escreve o resultado.
export PATH=$HOME/FelyxApp/bin/xcodegen/bin:$PATH
D=${1:?identificador do aparelho}; cd ~/FelyxApp/scopo/repo && git pull -q; cd scopo-app && ./montar-web.sh >/dev/null
i=0; while IFS='|' read -r v t; do say -v "$v" -o /tmp/fs$i.wav --data-format=LEI16@16000 "$t"; i=$((i+1)); done <<'E'
Rocko (Português (Brasil))|Boa tarde, meu nome é Leandro, eu sou da Vinci Automação. Vou te mandar a proposta até sexta-feira.
Luciana|Meu nome é Marina, eu sou a arquiteta. O orçamento é de oitenta mil reais e eu te envio a planta amanhã.
E
python3 -c "
import wave
o=wave.open('/tmp/fs.wav','wb');o.setnchannels(1);o.setsampwidth(2);o.setframerate(16000)
for i in (0,1): w=wave.open(f'/tmp/fs{i}.wav');o.writeframes(w.readframes(w.getnframes()));o.writeframes(b'\0'*24000)
o.close()"
afconvert -f m4af -d aac /tmp/fs.wav web/teste.m4a; cp testar-aparelho.js web/teste.js
cd apple && xcodegen generate -q && xcodebuild build -project Scopo.xcodeproj -scheme Scopo -configuration Debug -destination "id=$D" -derivedDataPath build/ipad -allowProvisioningUpdates -quiet 2>&1 | grep -E 'error' ; rm -f ../web/teste.m4a ../web/teste.js
xcrun devicectl device install app --device $D build/ipad/Build/Products/Debug-iphoneos/Scopo.app 2>&1 | grep -iE "error|installed|bundleID" | head -5
export DEVICECTL_CHILD_SCOPO_TESTE='return (await import("./teste.js")).default()'
(xcrun devicectl device process launch --device $D --terminate-existing --console com.vinci.scopo > /tmp/scopo-ipad.log 2>&1 &); for k in $(seq 120); do grep -q 'FEITO\|ERROR' /tmp/scopo-ipad.log && break; sleep 2; done; pkill -f "devicectl device process launch"; cut -c1-3500 /tmp/scopo-ipad.log; echo FIM
