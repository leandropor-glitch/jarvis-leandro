/* Leda 2027 (08/12/2026): bolinhas 3D flutuantes e tatuagem de Saturno viva sobre o retrato. Só visual. */
(function(){
  function orbs(){
    if(document.getElementById('ledaOrbs')) return;
    var d=document.createElement('div'); d.id='ledaOrbs'; d.setAttribute('aria-hidden','true');
    var spec=[[7,12,22,13],[14,82,14,17],[22,8,64,19],[32,70,78,21],[10,40,36,12],[18,90,88,15],[9,26,90,14,1],[12,62,48,18,1]];
    spec.forEach(function(s){var i=document.createElement('i'); if(s[4]) i.className='az';
      i.style.cssText='width:'+s[0]+'px;height:'+s[0]+'px;left:'+s[1]+'%;top:'+s[2]+'%;--d:'+s[3]+'s'; d.appendChild(i);});
    document.body.insertBefore(d, document.body.firstChild);
  }
  function saturno(){
    var face=document.querySelector('#hud .face'); if(!face || document.getElementById('ledaSaturno')) return;
    var s='<svg id="ledaSaturno" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="l27g" x1="0" y1="0" x2="1" y2="1">'
      +'<stop offset="0" stop-color="#FDE68A"/><stop offset=".55" stop-color="#F97316"/><stop offset="1" stop-color="#38BDF8"/></linearGradient></defs>'
      +'<circle cx="24" cy="24" r="9" fill="none" stroke="url(#l27g)" stroke-width="1.6"/>'
      +'<g class="anel"><ellipse cx="24" cy="24" rx="19" ry="6" fill="none" stroke="url(#l27g)" stroke-width="1.4"/></g>'
      +'<g class="lua"><circle cx="24" cy="4" r="1.8" fill="#FDBA74"/></g></svg>';
    face.insertAdjacentHTML('beforeend', s);
  }
  function iniciar(){ orbs(); saturno(); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();

/* 09/12/2026 (Leandro): cada card de Receitas com a foto do próprio assunto (antes eram 4 fotos repetidas e o rosto da Leda).
   Fotos livres do Wikimedia Commons, créditos em receitas/creditos.html. Receita criada por voz sem foto fica sem imagem. */
(function(){
  var FOTOS={'brigadeiro de panela':'brigadeiro','bolo de caneca':'bolo-caneca','bolo de cenoura com cobertura':'bolo-cenoura','pudim de leite':'pudim',
    'arroz soltinho':'arroz','feijao temperado':'feijao','escondidinho de carne seca':'escondidinho','omelete de geladeira':'omelete','sopa de legumes':'sopa',
    'pao de queijo':'pao-de-queijo','mancha de gordura na roupa':'mancha','geladeira sem cheiro':'geladeira','conta de luz mais leve':'luz','plantas felizes':'plantas',
    'casa em ordem em 15 minutos':'casa-em-ordem','antes de viajar':'viagem','mulher que voa':'mulher-que-voa','um conselho para hoje':'conselho'};
  function norm(t){ return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim(); }
  function pintar(){
    document.querySelectorAll('#receitas .rcCard').forEach(function(c){
      var h=c.querySelector('h3'), k=FOTOS[norm(h&&h.textContent)];
      if(k){ c.style.setProperty('--foto','url("receitas/'+k+'.jpg?v=20261209")'); c.dataset.foto='1'; }
      else { c.style.removeProperty('--foto'); c.dataset.foto='0'; }
    });
  }
  function ligar(){
    var sec=document.getElementById('receitas'); if(!sec) return;
    pintar(); new MutationObserver(pintar).observe(sec,{childList:true,subtree:true});
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', ligar); else ligar();
})();
