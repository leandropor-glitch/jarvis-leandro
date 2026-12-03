(function () {
  'use strict';
  const ENDPOINT = 'https://felyx-local.uservinci.com/webhook/paola-onboarding';
  let pending = null;
  async function request(token, acao, perfil) {
    const response = await fetch(ENDPOINT, {
      method: 'POST', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(12000),
      headers: {'Content-Type': 'application/json'}, body: JSON.stringify({acao, token, ...(perfil ? {perfil} : {})}),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.ok !== true || data.ia !== 'paola') {
      const error = new Error(response.status === 401 ? 'Sua sessão expirou. Entre novamente.' : 'Não foi possível confirmar seu perfil. Tente novamente.');
      error.expired = response.status === 401 && data?.erro === 'sessao'; throw error;
    }
    if (typeof data.onboarding_required !== 'boolean' || !data.perfil || typeof data.perfil.nome !== 'string') throw new Error('O serviço não confirmou seu perfil. Tente novamente.');
    return data;
  }
  function confirmar({token}) {
    if (pending) return pending;
    pending = new Promise((resolve, reject) => {
      const dialog = document.createElement('dialog');
      dialog.id = 'paola-profile'; dialog.setAttribute('aria-labelledby', 'paola-profile-title');
      dialog.innerHTML = '<form><h2 id="paola-profile-title" tabindex="-1">Seu perfil na Paola</h2>' +
        '<p>Confirme como você quer ser chamado. O vínculo com o Google é feito em Ambientes.</p>' +
        '<label hidden>Nome<input name="nome" autocomplete="name" maxlength="60" required></label>' +
        '<p class="profile-status" role="status" aria-live="polite">Consultando seu perfil…</p>' +
        '<button type="submit" hidden>Salvar e continuar</button><button type="button" class="profile-retry" hidden>Tentar novamente</button>' +
        '<button type="button" class="profile-exit">Voltar ao login</button></form>';
      const form = dialog.querySelector('form'), label = dialog.querySelector('label'), field = form.elements.nome;
      const status = dialog.querySelector('.profile-status'), save = dialog.querySelector('[type=submit]');
      const retry = dialog.querySelector('.profile-retry'), leave = dialog.querySelector('.profile-exit');
      let active = true, loaded = false, busy = false;
      const finish = (error, value) => {
        if (!active) return; active = false; dialog.close(); dialog.remove();
        if (error) reject(error); else resolve(value);
      };
      function fail(error) {
        if (!active) return;
        if (error.expired) return finish(error);
        status.textContent = error.message || 'Não foi possível salvar seu perfil. Tente novamente.';
        retry.hidden = loaded; save.hidden = !loaded;
      }
      function lock(value) { busy = value; save.disabled = value; retry.disabled = value; leave.disabled = value; field.disabled = value; }
      async function load() {
        lock(true); retry.hidden = true;
        try {
          const data = await request(token, 'ler'); if (!active) return;
          if (data.onboarding_required === false) { finish(null, data); return; }
          loaded = true; field.value = data.perfil.nome; label.hidden = false; save.hidden = false;
          status.textContent = 'Salve seu nome para concluir o perfil.';
        } catch (error) { fail(error); }
        finally { if (active) lock(false); }
      }
      form.addEventListener('submit', async event => {
        event.preventDefault(); if (busy || !loaded || !form.reportValidity()) return;
        lock(true); status.textContent = 'Salvando seu perfil…';
        try {
          const data = await request(token, 'salvar', {nome: field.value.trim()});
          if (data.onboarding_required !== false || typeof data.perfil.completed_at !== 'string' || !data.perfil.completed_at) throw new Error('O serviço ainda não confirmou o salvamento. Tente novamente.');
          finish(null, data);
        } catch (error) { fail(error); }
        finally { if (active) lock(false); }
      });
      retry.addEventListener('click', load);
      const cancel = () => { if (!busy) { const error = new Error('Perfil não concluído. Entre para continuar.'); error.cancelled = true; finish(error); } };
      leave.addEventListener('click', cancel);
      dialog.addEventListener('cancel', event => { event.preventDefault(); cancel(); });
      document.body.appendChild(dialog); dialog.showModal(); dialog.querySelector('h2').focus(); load();
    }).finally(() => { pending = null; });
    return pending;
  }
  window.PaolaOnboarding = {confirmar};
})();
