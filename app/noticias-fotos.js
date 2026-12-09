/* 09/12/2026 (Leandro): "várias imagens vazias" nas notícias. O feed de manchetes quase nunca traz foto, e o card ficava
   com as iniciais da fonte ("Ag"). Quando a manchete não tem foto (ou a foto falha), entra uma foto ilustrativa do tema:
   Política (Congresso, Planalto, STF, Esplanada, urna) e Tecnologia. Fotos livres do Wikimedia Commons (noticias/creditos.html). */
(function(){
  var base = (document.currentScript && document.currentScript.src || '').replace(/[^\/]*$/, '') + 'noticias/';
  var POOL = { pol:['pol-1','pol-2','pol-3','pol-4','pol-5'], tec:['tec-1','tec-2','tec-3','tec-4','tec-5','tec-6'] };
  function tema(el){ var p = el.closest('#newsTec') ? 'tec' : 'pol'; return p; }
  function trocar(root){
    (root || document).querySelectorAll('.news .slides .noimg').forEach(function(d){
      var slide = d.closest('.slide'); var k = slide ? (+slide.dataset.k || 0) : 0; var t = tema(d);
      var lista = POOL[t]; var img = document.createElement('img');
      img.alt = ''; img.className = 'fotoIlustr'; img.decoding = 'async'; img.loading = k === 0 ? 'eager' : 'lazy';
      img.src = base + lista[k % lista.length] + '.jpg?v=20261209';
      d.replaceWith(img);
    });
  }
  function ligar(){
    document.querySelectorAll('.news .slides').forEach(function(s){
      if(s.dataset.fotosIlustr) return; s.dataset.fotosIlustr = '1';
      new MutationObserver(function(){ trocar(s); }).observe(s, { childList:true, subtree:true });
      trocar(s);
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar); else ligar();
  setTimeout(ligar, 1500);
})();
