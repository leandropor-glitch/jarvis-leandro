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
