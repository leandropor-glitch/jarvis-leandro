const roteiro = {
  ground: [
    {name:'entrada',x:1.90,z:.80,clip:'entrada'},
    {name:'sala',x:.19,z:.78,clip:'sala'},
    {name:'cozinha',x:-1.48,z:.78,clip:'cozinha'}
  ],
  upper: [
    {name:'escritório',x:1.65,z:.75,clip:'escritorio'},
    {name:'hall',x:.00,z:.78,clip:'hall'},
    {name:'suíte',x:-1.34,z:.78,clip:'suite'}
  ]
};

function interpolate(a,b,t) {return a+(b-a)*t;}
function ease(t) { return t*t*(3-2*t); }

const walk = {
  position:{x:1.9,z:.8,y:0}, target:{x:1.9,z:.8,y:0},
  elapsed:0, direction:0, gait:0, forward:0, entered:false, marker:null
};
function moveGuide(room, level, play = false) {
  walk.target = {...room, y:level==='upper' && floorSelection.value==='both'?1.67:0};
  if (walk.marker===room.clip) return;
  walk.marker=room.clip;
  $('#guide-location').textContent='Felyx · '+room.name;
  if (play && !visitPlaying && !remotePresenting) {
    audio.src='guia-'+room.clip+'.m4a';
    audio.play().catch(()=>{});
  }
}
function aimGuide(play = false) {
  const level=floorSelection.value==='upper'?'upper':'ground';
  const sector=Math.max(0,Math.min(2,Math.round(1+(yaw+.18)/.80)));
  moveGuide(roteiro[level][sector],level,play);
}
function animateActors(delta) {
  walk.elapsed += delta;
  const dx=walk.target.x-walk.position.x, dz=walk.target.z-walk.position.z;
  const distance=Math.hypot(dx,dz);
  const stride=Math.min(distance,delta*1.12);
  if(distance>.015) {
    walk.position.x+=dx/distance*stride;
    walk.position.z+=dz/distance*stride;
    walk.direction=Math.atan2(dx,dz);
  }
  walk.position.y=interpolate(walk.position.y,walk.target.y,Math.min(1,delta*4));
  walk.gait=interpolate(walk.gait,distance>.025?1:0,Math.min(1,delta*8));
  const phase=walk.elapsed%5.6;
  walk.forward=phase<1.7 ? ease(phase/1.7) : phase<3.2 ? 1 : 1-ease((phase-3.2)/2.4);
}
