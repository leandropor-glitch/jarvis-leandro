// Carteiro do Scopo, no Google Apps Script: roda na nuvem do Google, de graça, sem Mac e sem servidor.
// O sorteio dos 6 dígitos é do login.js. Aqui só chega o número do pedido, que vale uma leitura e um minuto; com ele se busca o e-mail e o código.
const LOGIN = 'https://scopo-login.leandropor.workers.dev';

function doPost(e) {
  let ok = false;
  try {
    const pedido = String(JSON.parse(e.postData.contents).pedido || '');
    if (/^[0-9a-f]{32}$/.test(pedido)) {
      const r = UrlFetchApp.fetch(LOGIN + '/fila/' + pedido, { muteHttpExceptions: true });
      if (r.getResponseCode() === 200) { const d = JSON.parse(r.getContentText()); entregar(d.email, d.codigo); ok = true; }
    }
  } catch (x) { console.error(String(x)); }
  return ContentService.createTextOutput(JSON.stringify({ ok })).setMimeType(ContentService.MimeType.JSON);
}

function entregar(email, c) {
  MailApp.sendEmail({ to: email, name: 'Scopo', subject: 'Seu código do Scopo', replyTo: 'scopo@uservinci.com',
    body: `Boas-vindas ao Scopo!\n\nSeu código de confirmação é: ${c}\n\nEle vale por 15 minutos. Não repasse a ninguém. Nós nunca pedimos esse código.\n\nVolte ao aplicativo, digite o código e crie a sua senha.\n\nSe não foi você que pediu, ignore este e-mail.`,
    htmlBody: `<div style="font:16px/1.55 -apple-system,Segoe UI,Roboto,sans-serif;color:#222;max-width:460px"><p style="font-size:20px;font-weight:600;margin:0 0 12px">Boas-vindas ao Scopo!</p><p style="margin:0">Seu código de confirmação é:</p><p style="font-size:36px;font-weight:600;letter-spacing:7px;margin:8px 0 14px">${c}</p><p>Ele vale por 15 minutos. <b>Não repasse a ninguém.</b> Nós nunca pedimos esse código.</p><p>Volte ao aplicativo, digite o código e crie a sua senha.</p><p style="color:#777">Se não foi você que pediu, ignore este e-mail.</p></div>` });
  // aviso para a Vinci, sem o código e com o e-mail encoberto; para quando a cota do dia está no fim
  if (MailApp.getRemainingDailyQuota() > 20) { const [n, dom] = email.split('@'); MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Scopo: um código foi gerado', `${n.slice(0, 2)}***@${dom} pediu o código de acesso.`); }
}
