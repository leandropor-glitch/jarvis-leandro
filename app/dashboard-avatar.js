/* 09/12/2026 (Leandro): card do avatar no Dashboard com o botão de microfone (Felyx e Leda).
   O botão do card é um espelho do microfone principal (#talk): repassa toque, toque longo (encerrar) e mostra o mesmo
   estado (ligado, mudo, desabilitado). Não há conversa nova nem lógica nova: quem fala é o mesmo #talk de sempre. */
(function(){
  var MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a4 4 0 0 0 4-4V6a4 4 0 0 0-8 0v5a4 4 0 0 0 4 4zm6-4a1 1 0 1 1 2 0 8 8 0 0 1-7 7.93V21h2a1 1 0 1 1 0 2H9a1 1 0 1 1 0-2h2v-2.07A8 8 0 0 1 4 11a1 1 0 1 1 2 0 6 6 0 0 0 12 0z"/></svg>';
  var ESTADOS = { idle:'Toque no microfone para falar', listening:'Ouvindo', thinking:'Pensando', speaking:'Falando' };
  function montar(){
    var hud = document.getElementById('hud'), centro = hud && hud.querySelector('.stage .center'), talk = document.getElementById('talk');
    if(!hud || !centro || !talk || centro.querySelector('.dashFala')) return;
    var nome = /app-leda/.test(location.pathname) ? 'Leda' : 'Felyx';
    var box = document.createElement('div'); box.className = 'dashFala';
    box.innerHTML = '<div class="dfTxt"><div class="dfNome">' + nome + '</div><div class="dfEstado" aria-live="polite"></div></div>'
      + '<button type="button" class="dfMic" aria-label="Fale com ' + (nome === 'Leda' ? 'a Leda' : 'o Felyx') + '">' + MIC + '</button>';
    var orb = centro.querySelector('.orbWrap');
    if(orb) orb.insertAdjacentElement('afterend', box); else centro.appendChild(box);
    var bt = box.querySelector('.dfMic'), est = box.querySelector('.dfEstado');
    function espelhar(){
      bt.dataset.on = talk.dataset.on || '0'; bt.dataset.mudo = talk.dataset.mudo || '0'; bt.disabled = !!talk.disabled;
      bt.title = talk.title || 'Falar';
      var s = hud.dataset.state || 'idle';
      est.textContent = (talk.dataset.on === '1' && talk.dataset.mudo === '1') ? 'Microfone mudo' : (talk.dataset.on === '1' && s === 'idle' ? 'Pode falar' : (ESTADOS[s] || ''));
    }
    ['pointerdown','pointerup','pointercancel'].forEach(function(ev){
      bt.addEventListener(ev, function(e){ try{ talk.dispatchEvent(new PointerEvent(ev, { bubbles:true, pointerId:e.pointerId, pointerType:e.pointerType })); }catch(x){} });
    });
    bt.addEventListener('click', function(){ talk.click(); });
    new MutationObserver(espelhar).observe(talk, { attributes:true, attributeFilter:['data-on','data-mudo','disabled','title'] });
    new MutationObserver(espelhar).observe(hud, { attributes:true, attributeFilter:['data-state'] });
    espelhar();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
  setTimeout(montar, 1500);
})();
