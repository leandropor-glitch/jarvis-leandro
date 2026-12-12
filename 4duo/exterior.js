const positions = [
  {label:'Frente',action:'Passo à frente',lunge:1.45,lift:.04,lean:.1},
  {label:'Frente direita',action:'Passada à direita',lunge:1.11,lift:.08,lean:.25},
  {label:'Lateral direita',action:'Investida lateral',lunge:1.68,lift:.03,lean:.28},
  {label:'Fundos direito',action:'Cabeça baixa',lunge:1.20,lift:-.19,lean:.12},
  {label:'Fundos',action:'Eleva o corpo',lunge:1.33,lift:.20,lean:-.14},
  {label:'Fundos esquerdo',action:'Passada à esquerda',lunge:1.15,lift:.09,lean:-.25},
  {label:'Lateral esquerda',action:'Avanço longo',lunge:1.77,lift:.05,lean:-.28},
  {label:'Frente esquerda',action:'Encurta a passada',lunge:.95,lift:-.08,lean:-.15}
];

function drawExterior() {
  const faces=[];
  const scale=Number(zoom.value)/100*.86;
  const orbit=yaw+.18;
  const c=Math.cos(orbit),s=Math.sin(orbit);
  const point=([x,y,z])=>project([(x*c+z*s)*scale,y*scale,(z*c-x*s)*scale+.15]);
  function add(vertices,color,edge='#10191035') {
    const points=vertices.map(point);
    faces.push({points,color,edge,depth:points.reduce((sum,p)=>sum+p[2],0)/points.length});
  }
  function flat(x,y,z,w,d,color,edge) {
    add([[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]],color,edge);
  }
  function block(x,y,z,w,h,d,[top,side,front]) {
    add([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],front);
    add([[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]],front);
    add([[x,y,z],[x,y,z+d],[x,y+h,z+d],[x,y+h,z]],side);
    add([[x+w,y,z],[x+w,y,z+d],[x+w,y+h,z+d],[x+w,y+h,z]],side);
    flat(x,y+h,z,w,d,top);
  }
  function facade(x,y,z,w,h,color,edge='#f1e5c660') {
    add([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],color,edge);
  }
  function lateral(x,y,z,d,h,color,edge='#f1e5c660') {
    add([[x,y,z],[x,y,z+d],[x,y+h,z+d],[x,y+h,z]],color,edge);
  }

  flat(-3.80,0,-2.92,7.6,5.84,'#536342','#a0af78');
  flat(-3.73,.014,-2.84,3.10,5.60,'#626d49');
  flat(1.85,.018,-2.84,1.86,5.59,'#b5a489');
  flat(-2.07,.022,-2.35,4.27,3.93,'#8b806c');
  flat(-3.60,.022,.59,3.21,2.05,'#bba68b');
  flat(-3.42,.025,.77,2.74,1.61,'#e8d7b0');
  flat(-3.31,.035,.87,2.52,1.39,'#3a979a','#7fe7db');
  for(let i=0;i<8;i++) {
    const z=.92+i*.16;
    const dx=Math.sin(walk.elapsed*2+i*1.4)*.14;
    flat(-3.19+dx,.045,z,2.16,.027,i%2?'#b1f2d489':'#61d4bd87');
  }
  flat(-3.29,.057,1.89,.51,.30,'#6cc9bd','#daf5d7');
  const ground=faces.splice(0);
  const loungers=['#e7dcc1','#9a8c68','#b5a787'];
  block(-.51,.036,.76,.33,.105,.82,loungers);
  block(-.51,.12,.76,.33,.18,.27,loungers);
  block(-.51,.036,1.73,.33,.105,.74,loungers);
  block(-.51,.12,1.73,.33,.18,.26,loungers);
  for(const [x,z] of [[-3.23,-2.36],[-3.18,-1.63],[-3.25,-.94],[-3.29,-.30], [3.25,-2.36],[3.26,2.29],[.42,2.37]]) {
    block(x,.025,z,.34,.25,.30,['#829051','#4a633c','#596e40']);
  }

  block(-2.10,.035,-2.10,3.96,.87,2.43,['#c5beaa','#938a77','#b0a28c']);
  block(-1.74,.905,-1.96,2.87,.79,1.98,['#a39983','#817968','#c3b49a']);
  block(-1.91,1.69,-2.10,3.20,.14,2.23,['#4c5142','#393e32','#626452']);
  block(1.84,.035,-1.74,1.65,.85,1.64,['#b0a18a','#827c6a','#9d927e']);
  block(1.72,.89,-1.85,1.88,.14,1.87,['#4f5246','#393d34','#606454']);

  for(const z of [.342,-2.111]) {
    facade(-1.98,.18,z,1.53,.55,'#577470');
    facade(-.24,.18,z,1.55,.55,'#5b7671');
    for(const x of [-1.50,-.99,.24,.75]) facade(x,.18,z,.039,.55,'#d6ddca');
    for(let i=0;i<6;i++) facade(1.41+i*.055,.14,z,.032,.64,'#875e3c');
  }
  for(const z of [.031,-1.969]) {
    facade(-1.58,1.08,z,1.05,.43,'#657c77');
    facade(-.37,1.08,z,1.34,.43,'#476965');
    facade(.29,1.08,z,.05,.43,'#c1d0bc');
  }
  for(const x of [-2.11,1.872]) {
    lateral(x,.18,-1.84,1.74,.52,'#67847b');
    lateral(x,.18,-.96,.05,.52,'#ced5bc');
  }
  for(const x of [-1.751,1.141]) lateral(x,1.08,-1.69,1.36,.43,'#627b70');

  facade(1.97,.08,-.089,1.40,.61,'#30392f');
  for(let i=0;i<6;i++) facade(2.01,.15+i*.079,-.083,1.32,.016,'#556050');
  block(2.22,.043,.46,.78,.19,1.13,['#d6ccac','#948d74','#bcb295']);
  block(2.33,.222,.72,.56,.17,.60,['#676e5e','#323c36','#4d5a4d']);
  for(const [x,z] of [[2.17,.65],[2.92,.65],[2.17,1.33],[2.92,1.33]]) block(x,.04,z,.12,.13,.19,['#363a31','#20271e','#181e17']);
  for(const x of [2.28,2.79]) facade(x,.10,1.598,.14,.045,'#f7e3a5');

  const stone=['#b7af95','#777569','#a39a85'];
  if(walls.checked) {
    block(-3.80,.03,-2.92,7.60,.49,.145,stone);
    block(-3.80,.03,-2.92,.145,.49,5.84,stone);
    block(3.655,.03,-2.92,.145,.49,5.84,stone);
    block(-3.80,.03,2.775,5.52,.49,.145,stone);
    block(3.51,.03,2.775,.29,.49,.145,stone);
    for(let i=0;i<12;i++) block(1.72+i*.15,.025,2.80,.065,.42,.07,['#767867','#464b3e','#545849']);
  }
  faces.sort((a,b)=>b.depth-a.depth);
  for(const {points,color,edge} of [...ground,...faces]) {
    path(points);ctx.fillStyle=color;ctx.fill();
    ctx.strokeStyle=edge;ctx.lineWidth=.65;ctx.stroke();
  }
}
