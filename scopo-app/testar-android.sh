#!/bin/zsh
# Testa o Scopo num Android (emulador ou cabo): versão de teste, mesmo roteiro do iPad, comandado pelo depurador do WebView.
S=${1:?serial do aparelho}; export ANDROID_HOME=$HOME/Library/Android/sdk; A="$ANDROID_HOME/platform-tools/adb"; cd ~/FelyxApp/scopo/repo/scopo-app && ./montar-web.sh >/dev/null
[ -f /tmp/fs.wav ] && afconvert -f m4af -d aac /tmp/fs.wav android/app/src/main/assets/teste.m4a; cp testar-aparelho.js android/app/src/main/assets/teste.js
cd android; cp ~/FelyxApp/site-apps/android/local.properties .; ./gradlew -q :app:assembleDebug 2>&1 | grep -vE '^$|warning' | tail -5; rm -f app/src/main/assets/teste.*
$A -s $S uninstall com.vinci.scopo >/dev/null; $A -s $S install app/build/outputs/apk/debug/app-debug.apk | tail -1; for p in RECORD_AUDIO CAMERA POST_NOTIFICATIONS; do $A -s $S shell pm grant com.vinci.scopo android.permission.$p; done
$A -s $S shell am start -W -n com.vinci.scopo/.MainActivity | grep Status; sleep 8; K=$($A -s $S shell cat /proc/net/unix | grep -o 'webview_devtools_remote_[0-9]*' | tail -1); $A -s $S forward tcp:9333 localabstract:$K
cat > /tmp/cdp.mjs <<'E'
const alvo = async () => (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => x.type === 'page').webSocketDebuggerUrl;
const roda = async c => { const w = new WebSocket(await alvo()); await new Promise(r => w.onopen = r); const p = new Promise((ok, no) => { w.onmessage = e => { const d = JSON.parse(e.data); if (d.id === 1) ok(JSON.stringify(d.result?.result?.value ?? d.result ?? d.error)); }; w.onclose = () => no(new Error('fechou')); }); w.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: c, awaitPromise: true, returnByValue: true } })); return p; };
const f = "import('https://appassets.androidplatform.net/teste.js').then(m=>m.default())".replace('https://appassets.androidplatform.net/', process.argv[2] || 'https://appassets.androidplatform.net/');
console.log(await roda('location.href')); console.log(await roda(f).catch(e => 'fase 1: ' + e.message)); await new Promise(r => setTimeout(r, 6000)); console.log(await roda(f)); process.exit();
E
N=$(command -v node || ls ~/.local/bin/node); $N /tmp/cdp.mjs $2; echo FIM
