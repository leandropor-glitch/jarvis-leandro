'use strict';
// Vinci - captura de cenas e aparelhos da Amazon (TESTE na conta do Leandro).
// A senha e digitada pelo usuario na pagina da Amazon. NAO guardamos a senha
// nem em log nem em arquivo; so a sessao (cookie) fica em memoria, so para este teste.
const Alexa = require('alexa-remote2');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.RENDER_EXTERNAL_HOSTNAME || ('localhost:' + PORT);

const alexa = new Alexa();
let capturado = null;

// Nunca deixar senha/token/cookie cair no log.
function limpo(m) { return !/senha|password|csrf|token|cookie|authorization|bearer/i.test(String(m)); }

console.log('== Vinci Amazon login ==');
console.log('Host publico:', HOST, '| porta interna:', PORT, '| regiao: amazon.com.br');
console.log('>>> Abra  https://' + HOST + '/  e faca o login na pagina da Amazon.');

alexa.init({
  proxyOnly: true,
  proxyOwnIp: HOST,
  proxyPort: PORT,
  proxyListenBind: '0.0.0.0',
  amazonPage: 'amazon.com.br',
  acceptLanguage: 'pt-BR',
  useWsMqtt: false,
  cookieRefreshInterval: 0,
  logger: (m) => { if (limpo(m)) console.log('[alexa]', m); }
}, (err) => {
  if (err) { console.error('[init] aguardando login / erro:', err && err.message ? err.message : err); return; }
  console.log('>>> LOGIN OK. Lendo cenas e aparelhos...');
  lerTudo();
});

function contarAparelhos(data) {
  let n = 0;
  try {
    const loc = data && data.locationDetails && data.locationDetails.Default_Location;
    const br = loc && loc.amazonBridgeDetails && loc.amazonBridgeDetails.amazonBridgeDetails;
    Object.values(br || {}).forEach((b) => {
      const ap = b && b.applianceDetails && b.applianceDetails.applianceDetails;
      n += Object.keys(ap || {}).length;
    });
  } catch (_) {}
  return n;
}

function lerTudo() {
  alexa.getAutomationRoutines((e1, rt) => {
    const cenas = e1 ? -1 : (Array.isArray(rt) ? rt.length : 0);
    alexa.getSmarthomeDevices((e2, d) => {
      const aparelhos = e2 ? -1 : contarAparelhos(d);
      capturado = { quando: new Date().toISOString(), cenas, aparelhos };
      console.log('==== RESULTADO ====');
      console.log('Cenas encontradas:', cenas < 0 ? 'erro ao ler' : cenas);
      console.log('Aparelhos encontrados:', aparelhos < 0 ? 'erro ao ler' : aparelhos);
      console.log('===================');
    });
  });
}

// Mantem o processo vivo (o proxy ja escuta na porta publica).
setInterval(() => {}, 1 << 30);
