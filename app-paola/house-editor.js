/* Organização visual da casa. Não altera cenas nem aciona dispositivos. */
(function () {
  const make = (tag, text) => { const el = document.createElement(tag); if (text) el.textContent = text; return el; };
  const normalize = entries => entries.flatMap(([kind, values]) => (Array.isArray(values) ? values : []).map((entry, index) => {
    const value = typeof entry === 'string' ? {name: entry} : entry || {};
    const name = value.nome || value.name;
    if (!name) return null;
    return {id: kind + ':' + (value.id || value.entityId || value.endpointId || name), name, kind,
      room: value.ambiente || value.room || '', floor: value.pavimento || value.floor || ''};
  }).filter(Boolean));
  function mount(container, entries, owner) {
    container.replaceChildren();
    const source = normalize(entries);
    if (!source.length) return;
    const key = owner ? 'paola.house-layout.v1:' + owner : null;
    let saved = {};
    try { saved = key ? JSON.parse(localStorage.getItem(key) || '{}') : {}; } catch {}
    if (!saved || typeof saved !== 'object' || !Array.isArray(saved.items)) saved = {};
    const state = {rooms: Array.isArray(saved.rooms) ? saved.rooms : [], floors: Array.isArray(saved.floors) ? saved.floors : [], items: source.map(item => ({...item, ...(saved.items || []).find(x => x.id === item.id)}))};
    const order = (saved.items || []).map(x => x.id);
    state.items.sort((a,b) => (order.includes(a.id) ? order.indexOf(a.id) : 1e6) - (order.includes(b.id) ? order.indexOf(b.id) : 1e6));
    // Provider names are authoritative; layout overrides never replace provider identifiers.
    for (const item of state.items) item.name = source.find(x => x.id === item.id).name;
    for (const item of state.items) {
      if (item.room && !state.rooms.some(x => x.name === item.room)) state.rooms.push({name:item.room, floor:item.floor || ''});
      // Once a room exists, its user-defined floor wins over stale provider metadata.
      item.floor = state.rooms.find(x => x.name === item.room)?.floor || '';
      if (item.floor && !state.floors.includes(item.floor)) state.floors.push(item.floor);
    }
    let editing = false, selectedRoom = '', selectedFloor = '';
    const toolbar = make('div'); toolbar.className='house-editor-toolbar';
    const toggle = make('button','Editar organização'); toggle.type='button'; toggle.id='paola-edit-organization';
    const message = make('p'); message.setAttribute('role','status');
    const body = make('div'); container.append(toolbar, message, body); toolbar.append(toggle);
    const persist = () => {
      state.items.forEach(item => { item.floor = state.rooms.find(x => x.name === item.room)?.floor || ''; });
      if (!key) { message.textContent='Entre novamente para salvar esta organização na sua conta neste navegador.'; return false; }
      try { localStorage.setItem(key, JSON.stringify(state)); message.textContent='Organização salva para sua conta neste navegador.'; return true; }
      catch { message.textContent='Não foi possível salvar. A edição continua aberta.'; return false; }
    };
    toggle.onclick=()=>{ if(editing && !persist()) return; editing=!editing; draw(); };
    function input(label, value, change) {
      const wrap=make('label',label); const field=make('input'); field.value=value; field.maxLength=60;
      field.onchange=()=>{ const text=field.value.trim(); if(text) change(text); }; wrap.append(field); return wrap;
    }
    function select(label, values, current, change) {
      const wrap=make('label',label), field=make('select');
      for(const value of ['',...values]) { const o=make('option',value||'Sem classificação');o.value=value;field.append(o); }
      field.value=current;field.onchange=()=>{change(field.value);persist();};wrap.append(field);return wrap;
    }
    function reorder(list, from, to) { const [entry]=list.splice(from,1);list.splice(to,0,entry);persist();draw(); }
    function movable(row,list,index) {
      if(!editing)return;
      const handle=make('button','↕');handle.type='button';handle.className='house-drag-handle';handle.setAttribute('aria-label','Arrastar '+(list[index].name||list[index]));row.prepend(handle);
      handle.onpointerdown=e=>{
        if(e.button!==0)return;e.preventDefault();handle.setPointerCapture(e.pointerId);
        let target=index, destination=null;
        handle.onpointermove=ev=>{
          const over=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('[data-house-row]');
          target=index;destination=null;
          if(over&&over.parentNode===row.parentNode)target=Number(over.dataset.houseRow);
          else if(list===state.rooms&&over?.dataset.houseFloor!==undefined)destination={floor:over.dataset.houseFloor};
          else if(list===state.items&&over?.dataset.houseRoom!==undefined)destination={room:over.dataset.houseRoom};
        };
        handle.onpointerup=()=>{
          handle.onpointermove=null;handle.onpointerup=null;
          if(destination){Object.assign(list[index],destination);persist();draw();}
          else if(target!==index)reorder(list,index,target);
        };
        handle.onpointercancel=()=>{handle.onpointermove=null;handle.onpointerup=null;};
      };
      for(const [delta,label] of [[-1,'Mover para antes'],[1,'Mover para depois']]) {
        const b=make('button',delta<0?'↑':'↓');b.type='button';b.setAttribute('aria-label',label);b.disabled=index+delta<0||index+delta>=list.length;b.onclick=()=>reorder(list,index,index+delta);row.append(b);
      }
    }
    function draw() {
      toggle.textContent=editing?'Concluir edição':'Editar organização';toggle.setAttribute('aria-pressed',String(editing));body.replaceChildren();
      const hint=make('p',editing?'Arraste pela alça ↕ para ordenar; solte um ambiente no pavimento ou um item no ambiente. Também pode usar as setas e os campos.':'');body.append(hint);
      for(const [title,list] of [['Pavimentos',state.floors],['Ambientes',state.rooms]]) {
        body.append(make('h3',title));const group=make('div');group.className='house-editor-group';body.append(group);
        list.forEach((entry,i)=>{
          const name=typeof entry==='string'?entry:entry.name,row=make('div');row.dataset.houseRow=i;row.className='house-editor-row';
          if(title==='Pavimentos')row.dataset.houseFloor=name;else row.dataset.houseRoom=name;
          if(editing)row.append(input('Nome',name,text=>{
            if(list.some((x,j)=>j!==i&&(x.name||x)===text)){message.textContent='Este nome já existe.';return;}
            if(title==='Pavimentos'){list[i]=text;state.rooms.forEach(x=>{if(x.floor===name)x.floor=text;});}
            else {entry.name=text;state.items.forEach(x=>{if(x.room===name)x.room=text;});}
            persist();draw();
          }));
          else {const b=make('button',name);b.type='button';b.onclick=()=>{if(title==='Pavimentos')selectedFloor=selectedFloor===name?'':name;else selectedRoom=selectedRoom===name?'':name;draw();};b.setAttribute('aria-pressed',String(title==='Pavimentos'?selectedFloor===name:selectedRoom===name));row.append(b);}
          if(editing&&title==='Ambientes')row.append(select('Pavimento',state.floors,entry.floor||'',v=>entry.floor=v));
          movable(row,list,i);group.append(row);
        });
        if(editing){const f=make('form'),field=make('input'),add=make('button','Adicionar '+(title==='Pavimentos'?'pavimento':'ambiente'));field.required=true;field.maxLength=60;field.setAttribute('aria-label',add.textContent);f.append(field,add);f.onsubmit=e=>{e.preventDefault();const n=field.value.trim();if(!n||list.some(x=>(x.name||x)===n))return;list.push(title==='Pavimentos'?n:{name:n,floor:''});persist();draw();};body.append(f);}
      }
      body.append(make('h3','Dispositivos, cenas e controles'));const grid=make('div');grid.className='house-editor-group';body.append(grid);
      state.items.forEach((item,i)=>{
        const room=state.rooms.find(x=>x.name===item.room);
        if(!editing&&((selectedRoom&&item.room!==selectedRoom)||(selectedFloor&&room?.floor!==selectedFloor)))return;
        const row=make('div');row.className='house-editor-row';row.dataset.houseRow=i;row.append(make('span',item.name));
        if(editing)row.append(select('Ambiente',state.rooms.map(x=>x.name),item.room,v=>item.room=v));
        movable(row,state.items,i);grid.append(row);
      });
    }
    draw();
  }
  window.PaolaHouseEditor={mount,normalize};
})();
