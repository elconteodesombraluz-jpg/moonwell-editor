// Moonwell 0.3.1 · virtual folders and technology poster
const MWTech=(()=>{
 const pref=(key,defaultValue)=>{try{return localStorage.getItem('mw.tech.'+key)??defaultValue}catch{return defaultValue}};
 const save=(key,value)=>{try{localStorage.setItem('mw.tech.'+key,value)}catch{}};
 const mode=H(pref('groups','0')==='1'),misc='Unsorted';
 const label=x=>(x.suffix||'').trim().replace(/^\((.*)\)$/,'$1').trim().replace(/\s+/g,' ');
 const norm=s=>s.toLowerCase(),sort=(x,y)=>x.localeCompare(y,'en',{numeric:true,sensitivity:'base'});
 const building=x=>x.path?.at(-1)==='Buildings';
 function groups(entries){
  let buckets=new Map,rest=[],all=[];
  for(const entry of entries){
   let name=label(entry),k=norm(name);
   if(!name){rest.push(entry);continue}
   if(!buckets.has(k))buckets.set(k,{name,k,items:[]});
   buckets.get(k).items.push(entry)
  }
  for(const g of buckets.values())if(g.items.length>1)all.push(g);else rest.push(...g.items);
  all.sort((a,b)=>sort(a.name,b.name));
  if(rest.length)all.push({name:misc,k:'',items:rest});
  return all
 }
 function rows(entries,kind){
  if(kind!=='unit'||!G(mode)||!entries)return entries;
  return groups(entries).flatMap(g=>g.items.sort((a,b)=>sort(a.name,b.name)).map(x=>({...x,mwFolder:g.name,mwKey:'mw:suffix:'+encodeURIComponent(g.k)})))
 }
 function keys(x){return [x.mwKey,x.mwKey+'/'+x.path.at(-1)]}
 function lines(list,term,opened){
  let result=[],folders=new Map;
  for(let x of list){
   if(term&&!vl(x,term)&&!norm(x.mwFolder).includes(term))continue;
   if(!folders.has(x.mwKey))folders.set(x.mwKey,[]);
   folders.get(x.mwKey).push(x)
  }
  function folder(key,name,count,depth){
   let open=!!term||opened(key);
   result.push({type:'group',key,name,count,depth,open});return open
  }
  for(let [key,items] of folders){
   if(!folder(key,items[0].mwFolder,items.length,0))continue;
   let types=new Map;
   for(let x of items){let type=x.path.at(-1);if(!types.has(type))types.set(type,[]);types.get(type).push(x)}
   for(let [type,section] of types){
    if(folder(key+'/'+type,type,section.length,1))
     for(let entry of section)result.push({type:'entry',key:'e:'+entry.id,entry,depth:2})
   }
  }
  return result
 }
 function el(tag,cls='',text=''){
  let n=document.createElement(tag);n.className=cls;n.textContent=text;return n
 }
 function btn(title,fn,cls=''){
  let b=el('button',cls,title);b.type='button';b.onclick=fn;return b
 }
 function switcher(container,props){
  const button=btn('',()=>{let on=!G(mode);R(mode,on);save('groups',on?'1':'0')},'mwToggle');
  button.title='Switch between Warcraft III folders and editor suffixes';
  container.prepend(button);
  t(()=>{button.hidden=props.kind!=='unit';button.textContent=G(mode)?'Group by · Editor suffix ▾':'Group by · Warcraft III ▾';button.setAttribute('aria-pressed',String(G(mode)))})
 }
 const createHost=N('<div style="display:contents"></div>');
 function mount(anchor,node){const host=createHost();host.append(node);A(anchor,host)}
 function subject(shell,lists){
  const stamp=()=>shell.map?.id+'-'+shell.map?.state.parts.objects?.version;
  const revision=H(0),cache=new Map,position=new Map;
  let compact=pref('poster','1')==='1',cacheKey='',view=null,choice=null,zoom=Number(pref('zoom','100'))||100,search='',focus='';
  const profileKey=()=> 'mw.tech.races.v3.'+norm(shell.map?.info?.path||String(shell.map?.id));
  const family=['orc','black armor upgrade','chaos'];
  function normalize(p){
   const keys=[p.k,...p.steps.map(s=>s.k)];
   if(keys.length!==3||!family.every(k=>keys.includes(k)))return p;
   const gate=k=>p.steps.find(s=>s.k===k)?.gate;
   return {k:'orc',name:norm(p.name.trim())===p.k?'Orc':p.name,steps:[
    {k:family[1],gate:gate(family[1])||'R016'},{k:family[2],gate:gate(family[2])||'Roch'}
   ]}
  }
  // Only Save View writes the on-disk profile. Drafts never outlive a map session.
  let session=null;
  function draft(){
   const path=profileKey(),id=shell.map?.id;
   if(session?.path===path&&session.id===id)return session;
   const dest=path.replace('races.v3.','races.v4.');
   let source=null,base=[],legacy=false,broken=false;
   try{
    source=localStorage.getItem(dest);
    const raw=source??localStorage.getItem(path)??'[]';
    const rows=JSON.parse(raw);
    if(!Array.isArray(rows)||!rows.every(p=>p&&typeof p.k==='string'&&typeof p.name==='string'&&Array.isArray(p.steps)&&p.steps.every(s=>s&&typeof s.k==='string')))throw Error();
    base=rows.map(normalize);legacy=source===null&&base.some(p=>p.steps.length);
   }catch{broken=true}
   session={path,id,dest,source,base,data:base,h:{undo:[],redo:[],legacy},broken};
   return session
  }
  function records(){return draft().data}
  function historyFor(){return draft().h}
  function write(data,h){
   const current=draft();current.h={...h,legacy:false};current.data=data
  }
  function dirty(){const s=draft();return JSON.stringify(s.data)!==JSON.stringify(s.base)}
  function persist(){
   const s=draft();
   try{
    if(s.broken||localStorage.getItem(s.dest)!==s.source){notify('Profile changed elsewhere or unreadable. View not saved.');return}
    const saved=JSON.stringify(s.data);
    localStorage.setItem(s.dest,saved);save('race',document.querySelector('.mwTools select')?.value??'');
    s.source=saved;s.base=s.data;s.h.legacy=false;
    notify('View saved locally · Map unchanged');R(revision,G(revision)+1)
   }catch{notify('Could not save locally. The view is temporary.')}
  }
  function remember(data,from,to){
   const before=records(),h=historyFor(before);
   if(JSON.stringify(data)===JSON.stringify(before))return;
   write(data,{undo:[...h.undo,{before,after:data,from,to}].slice(-30),redo:[]})
  }
  function notify(message){
   document.getElementById('mwHistoryNotice')?.remove();
   const notice=el('div','mwHistoryNotice',message);notice.id='mwHistoryNotice';notice.setAttribute('role','status');
   document.body.append(notice);setTimeout(()=>notice.remove(),3300)
  }
  function split(data,key){
   const row=data.find(p=>p.k===key);
   if(!row?.steps.length)return null;
   const raw=groups(lists.shown('unit')||[]).find(x=>x.k===key);
   return data.flatMap(p=>p!==row?[p]:p.name&&p.name!==raw?.name?[{...p,steps:[]}]:[])
  }
  let historyAction=null;
  // Register before the shell's capture listener. Preserve normal text editing.
  window.addEventListener('keydown',e=>{
   if(!historyAction||shell.page?.id!=='showTechTree'||!e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
   const k=e.key.toLowerCase();
   if(k!=='z'&&k!=='y')return;
   if(document.querySelector('dialog[open]')||e.target.closest?.('[data-area=shelf],.xterm,.monaco-editor'))return;
   if(e.target.matches?.('input,textarea')||e.target.isContentEditable){
    e.stopImmediatePropagation();return
   }
   e.preventDefault();e.stopImmediatePropagation();
   if(!e.repeat)historyAction(k==='y'||e.shiftKey?'redo':'undo')
  },true);
  function grouped(entries){
   const src=groups(entries),profiles=records(),used=new Set();
   for(const g of src){
    const p=profiles.find(p=>p.k===g.k);if(!p)continue;
    const steps=p.steps.map(s=>({group:src.find(x=>x.k===s.k),gate:s.gate})).filter(s=>s.group&&s.group!==g);
    if(steps.length){
     const phases=[{group:{...g},gate:''},...steps];
     g.phases=phases;g.items=phases.flatMap(s=>s.group.items);
     for(const s of steps)used.add(s.group.k)
    }
    g.name=p.name||g.name
   }
   return src.filter(g=>!used.has(g.k))
  }
  async function manage(sel,input,bar){
   const dialogMap=shell.map?.id,path=profileKey(),key=sel.value,raw=groups(lists.shown('unit')||[]);
   const base=raw.find(x=>x.k===key);if(!base||!key)return;
   const profiles=records(),own=profiles.find(x=>x.k===key),others=profiles.filter(x=>x.k!==key);
   const busy=new Set(others.flatMap(p=>[p.k,...p.steps.map(s=>s.k)]));
   const possible=raw.filter(x=>x.k&&x.k!==key&&!busy.has(x.k));
   let steps=(own?.steps||[]).map(s=>({...s}));
   const dlg=el('dialog','mwEditor');
   dlg.innerHTML='<form><h2>Manage race</h2><label>Tech Tree display name<input maxlength="60" required></label><p class="mwBase"></p><div class="mwSteps"></div><div class="mwAdd"></div><p>Each branch can be linked to a research upgrade. Choose Apply to preview the tree, then Save view to keep it. Editor suffixes stay unchanged.</p><div role="alert"></div><footer></footer></form>';
   const $=q=>dlg.querySelector(q),name=$('input'),panel=$('.mwSteps'),actions=$('.mwAdd'),error=$('[role=alert]');
   name.value=own?.name||base.name;
   $('.mwBase').textContent='Base group · '+base.name+' ('+base.items.length+')';
   document.body.append(dlg);dlg.onclose=()=>dlg.remove();dlg.showModal();name.select();
   dlg.addEventListener('keydown',e=>e.stopPropagation());
   const set=(k)=>{choice=k;focus='';search=input.value='';position.clear();dlg.close();R(revision,G(revision)+1)};
   function commit(value){
    if(dialogMap!==shell.map?.id||path!==profileKey()||!bar.isConnected){dlg.close();return}
    try{
     const updated=value.map(normalize),dest=updated.find(p=>p.k===key||p.steps.some(s=>s.k===key))?.k??key;
     remember(updated,key,dest);set(dest);
     if(dest!==key)notify('Branch order · Orc → Black Armor → Chaos')
    }catch{error.textContent='Could not save settings.'}
   }
   $('footer').append(btn('Reset',()=>{steps=[];name.value=base.name;draw()}),btn('Cancel',()=>dlg.close()),Object.assign(el('button','mwApply','Apply'),{type:'submit'}));
   $('form').onsubmit=e=>{
    e.preventDefault();const title=name.value.trim();
    if(!title||grouped(lists.shown('unit')||[]).some(g=>g.k!==key&&norm(g.name)===norm(title)&&!steps.some(s=>s.k===g.k))){error.textContent='Enter a unique name.';return}
    if(new Set(steps.map(s=>s.k)).size!==steps.length||steps.some(s=>!possible.some(x=>x.k===s.k))){error.textContent='Choose distinct available groups.';return}
    commit(steps.length||title!==base.name?[...others,{k:key,name:title,steps}]:others)
   };
   await lists.caughtUp('upgrade');if(!dlg.open)return;
   const upgrades=(lists.of('upgrade')||[]).slice().sort((x,y)=>sort(x.name,y.name));
   function draw(){
    error.textContent='';panel.replaceChildren();actions.replaceChildren();
    function pick(choices,current,title,change){
     const sel=el('select');sel.setAttribute('aria-label',title);
     if(!choices.some(o=>o[0]===current))choices.unshift([current,current+' (absent)']);
     for(let [k,label] of choices)sel.add(new Option(label,k));sel.value=current;
     sel.onchange=()=>{change(sel.value);draw()};return sel
    }
    steps.forEach((s,i)=>{
     let row=el('div','mwStep'),suffix=pick(possible.filter(x=>x.k===s.k||!steps.some(z=>z.k===x.k)).map(x=>[x.k,x.name+' ('+x.items.length+')']),s.k,'Suffix '+(i+1),v=>s.k=v);
     let tech=pick([['','No linked research'],...upgrades.map(x=>[x.id,(x.name||x.id)+' · '+x.id])],s.gate,'Research '+(i+1),v=>s.gate=v);
     const up=btn('↑',()=>{if(i){[steps[i-1],steps[i]]=[s,steps[i-1]];draw()}});
     up.disabled=!i;up.title='Move branch up';
     row.append(el('span','',String(i+1)),suffix,tech,up,btn('Remove',()=>{steps.splice(i,1);draw()}));panel.append(row)
    });
    if(steps.length===2&&family.every(k=>key===k||steps.some(s=>s.k===k)))$('.mwBase').textContent='Branch order · Orc → Black Armor → Chaos';
    else $('.mwBase').textContent='Base group · '+base.name+' ('+base.items.length+')';
    let avail=possible.find(x=>!steps.some(s=>s.k===x.k));
    if(avail)actions.append(btn('+ Merge group',()=>{steps.push({k:avail.k,gate:''});draw()}));
    if(family.includes(key)&&family.filter(k=>k!==key).every(k=>possible.some(x=>x.k===k))&&['R016','Roch'].every(id=>upgrades.some(x=>x.id===id)))
     actions.append(btn('Orc → Black Armor → Chaos',()=>{steps=family.filter(k=>k!==key).map(k=>({k,gate:k==='orc'?'':k==='chaos'?'Roch':'R016'}));if(norm(name.value.trim())===key)name.value='Orc';draw()},'mwPreset'))
   }
   draw()
  }
  function top(anchor){
   let bar=el('div','mwTools');
   bar.innerHTML='<strong>Race</strong><select aria-label="Race or suffix"></select><input placeholder="Name or ID…" aria-label="Search this race"><button title="Next result">Next</button><button title="Zoom out">−</button><button title="Reset zoom"></button><button title="Zoom in">+</button><button title="Refresh relationships">↻</button><button title="Switch between compact icons and full names"></button>';
   let [sel,input,next,minus,reset,plus,refresh,poster]=bar.querySelectorAll('select,input,button');
   poster.textContent=compact?'Detailed view':'Poster view';
   poster.onclick=()=>{compact=!compact;save('poster',compact?'1':'0');poster.textContent=compact?'Detailed view':'Poster view';position.clear();R(revision,G(revision)+1)};
   input.value=search;reset.textContent=zoom+' %';
   function resize(z){zoom=Math.max(60,Math.min(220,z));save('zoom',zoom);reset.textContent=zoom+' %';view?.scale()}
   minus.onclick=()=>resize(zoom-10);plus.onclick=()=>resize(zoom+10);reset.onclick=()=>resize(100);
   refresh.onclick=()=>{cache.clear();R(revision,G(revision)+1)};
   sel.onchange=()=>{focus='';search=input.value='';choice=sel.value;save('race',choice);R(revision,G(revision)+1)};
   input.oninput=()=>{search=input.value;view?.find(false)};input.onkeydown=e=>{if(e.key==='Enter')view?.find(true);if(e.key==='Escape'){search=input.value='';view?.find(false)}};
   next.onclick=()=>view?.find(true);
   const organize=btn('Merge / Rename',()=>manage(sel,input,bar),'mwOrganize');bar.append(organize);
   function change(action){
    if(!bar.isConnected||!sel.value&&action==='split')return;
    const before=records(),h=historyFor(before),k=sel.value;
    let target=k,message='';
    try{
     if(action==='split'||action==='undo'&&h.legacy){
      const after=split(before,k);if(!after){notify('Nothing to undo in Tech Tree');return}
      if(action==='split')remember(after,k,k);message='Merge undone · Ctrl+Y to redo';
      if(action==='undo')write(after,{undo:[],redo:[{before:after,after:before,from:k,to:k}]});
      else message='Groups split · Ctrl+Z to undo'
     }else{
      const redo=action==='redo',change=h[action].pop();
      if(!change){notify(redo?'Nothing to redo in Tech Tree':'Nothing to undo in Tech Tree');return}
      h[redo?'undo':'redo'].push(change);target=redo?change.to:change.from;
      write(redo?change.after:change.before,h);
      message=redo?'Tech Tree · Change restored':'Tech Tree · Change undone'
     }
    }catch{notify('Cannot update local history');return}
    choice=target;search=input.value=focus='';position.clear();notify(message);R(revision,G(revision)+1)
   }
   historyAction=change;
   t(()=>()=>{if(historyAction===change)historyAction=null});
   const undo=btn('↶ Undo',()=>change('undo'),'mwUndo'),redo=btn('↷ Redo',()=>change('redo'),'mwRedo'),apart=btn('Split',()=>change('split'),'mwSplit');
   const keep=btn('Save view',persist,'mwKeep');
   const discard=btn('Discard',()=>{const s=draft();remember(s.base,sel.value,sel.value);focus=search=input.value='';position.clear();notify('Original view restored');R(revision,G(revision)+1)},'mwDiscard');
   const status=el('span','mwStatus');status.setAttribute('role','status');
   bar.append(undo,redo,apart,status,keep,discard);
   mount(anchor,bar);
   t(()=>{
    let entries=lists.shown('unit')||[];
    G(revision);let all=grouped(entries);
    sel.replaceChildren(...all.map(g=>new Option(g.name+' ('+g.items.length+')',g.k)));
    let pick=selected(all);if(pick)sel.value=pick.k;organize.disabled=!pick?.k;
    const data=records(),h=historyFor(data);
    apart.hidden=!pick?.phases;
    keep.disabled=!dirty()||draft().broken;discard.hidden=!dirty();
    status.textContent=draft().broken?'Unreadable profile':dirty()?'Unsaved':h.legacy?'v3 view':'';
    status.title='Closing the map discards unsaved view changes.';
    undo.disabled=!h.undo.length&&!(h.legacy&&pick?.phases);redo.disabled=!h.redo.length;
    undo.title=h.legacy&&pick?.phases?'Undo this v3 merge (Ctrl+Z)':'Undo in Tech Tree (Ctrl+Z)';
    redo.title='Redo in Tech Tree (Ctrl+Y or Ctrl+Shift+Z)';
   })
  }
  function selected(all){
   const wanted=choice??pref('race',null);return all.find(g=>g.k===wanted||g.phases?.some(s=>s.group.k===wanted))??all.find(g=>g.k&&g.items.some(building))??all[0]
  }
  function stage(anchor){
   const root=el('section','mwPage');mount(anchor,root);
   t(()=>{
    const key=stamp();G(revision);
    const entries=lists.shown('unit'),error=lists.problem('unit');
    let live=true;
    Ze(()=>{
     if(cacheKey!==key){cacheKey=key;cache.clear();position.clear();focus=''}
     const group=selected(grouped(entries||[]));
     view=null;
     root.replaceChildren(el('div','mwWait',error||(!group&&entries?'No units':'Loading buildings…')));
     if(group)load(group,key,root,()=>live&&key===stamp()).catch(ex=>{if(live)root.replaceChildren(el('div','mwWait',String(ex.message||ex)))})
    });
    return ()=>{live=false;view=null}
   })
  }
  async function load(g,key,root,live){
   await Promise.all(['unit','upgrade','item','ability'].map(k=>lists.caughtUp(k)));
   if(!live())return;
   const byId=new Map(g.items.map(x=>[x.id,x]));
   const find=(id,kind='unit')=>lists.find(kind,id);
   const get=(id,kind='unit')=>{
    let k=kind+':'+id;
    if(!cache.has(k))cache.set(k,PY.object({kind,id}).then(obj=>{
     let result={};
     for(let f of Yj(obj).fields){
      if(f.id==='cha1')f={...f,id:'Cha1'};
      if(!['Cha1','areq','utyp','utra','uupt','ures','ureq','ubui','useu','usei','upgr','uabi','udep','greq','arqa','urev','uhab'].includes(f.id))continue;
      let ids=f.value.split(',').map(s=>s.trim()).filter(s=>s&&s!=='_'&&s!=='-');
      result[f.id]=[...new Set([...(result[f.id]||[]),...ids])]
     }
     return result
    }));
    return cache.get(k)
   };
   const facts=new Map,queue=g.items.slice().sort((a,b)=>Number(building(b))-Number(building(a)));
   let fails=0,total=queue.length;
   async function worker(){
    while(queue.length&&live()){
     let x=queue.shift();
     try{facts.set(x.id,await get(x.id))}catch{fails++}
     if(live()&&facts.size%6===0){root.firstChild.textContent=g.name+' · '+facts.size+' / '+total;await new Promise(r=>setTimeout(r,0))}
    }
   }
   await Promise.all([worker(),worker(),worker()]);
   if(!live())return;
   let F=id=>facts.get(id)||{};
   let buildings=g.items.filter(x=>building(x)||['utra','ures','uupt','useu'].some(k=>F(x.id)[k]?.length));
      // Follow actual upgrade links. Only a worker or main may pull a hall
   // from another suffix into the poster; never alter the Objects folders.
   const phases=g.phases||[],branches=new Map,changes=[],research=new Map;
   phases.forEach((s,i)=>s.group.items.forEach(x=>branches.set(x.id,i)));
   if(phases.length||g.k){
    const ids=[...new Set(phases.map(s=>s.gate).filter(Boolean))];
    for(const id of ids)if(find(id,'upgrade'))try{research.set(id,await get(id,'upgrade'))}catch{fails++}
    if(!live())return;
    // Only draw transformations exposed by an actual ability on the source.
    const abilities=[...new Set(g.items.flatMap(x=>F(x.id).uabi||[]))].filter(id=>{
     const a=find(id,'ability');return a&&(/^Sca/i.test(a.baseId||id)||a.baseId!=null)
    });
    const data=new Map();
    async function readAbility(){
     while(abilities.length&&live()){
      const id=abilities.shift();
      try{data.set(id,await get(id,'ability'))}catch{}
     }
    }
    await Promise.all([readAbility(),readAbility(),readAbility()]);
    if(!live())return;
    for(const x of g.items)for(const id of F(x.id).uabi||[]){
     const a=data.get(id);
     for(const to of a?.Cha1||[]){
      if(!byId.has(to)||to===x.id)continue;
      if(!changes.some(c=>c.from===x.id&&c.to===to))changes.push({from:x.id,to,ability:id,requires:a.areq||[]})
     }
    }
   }
   const roman=['','I','II','III','IV'];
   const tierOf=id=>/^TWN[1-4]$/.test(id)?+id[3]:0;
   const stock=[['htow','hkee','hcas'],['ogre','ostr','ofrt'],['etol','etoa','etoe'],['unpl','unp1','unp2'],['nctl','ncta','ncte'],['nntt']];
   const base=id=>find(id)?.baseId||id;
   const stockTier=id=>Math.max(0,...stock.map(chain=>chain.indexOf(base(id))+1));
   const explicit=id=>Math.max(0,...(F(id).udep||[]).map(tierOf));
   const hall=id=>stockTier(id)||explicit(id)||F(id).utyp?.some(v=>norm(v)==='townhall');
   const built=new Set(g.items.flatMap(x=>F(x.id).ubui||[]));
   async function fetchHall(id){
    if(!find(id))return false;
    if(!facts.has(id))try{facts.set(id,await get(id))}catch{return false}
    return true
   }
   const halls=new Map,tiers=new Map;
   if(g.k){
    const roots=new Set(g.items.filter(x=>hall(x.id)).map(x=>x.id));
    for(const id of built){
     if(!live())return;
     if(!roots.has(id)&&await fetchHall(id)&&hall(id))roots.add(id)
    }
    const next=new Map,targets=new Set;
    let frontier=[...roots];
    for(let depth=0;depth<4&&frontier.length;depth++){
     let more=[];
     for(let id of frontier){
      if(!live())return;
      if(next.has(id))continue;
      let children=[];
      for(let child of F(id).uupt||[]){
       if(child===id||!await fetchHall(child))continue;
       if(hall(child)||F(child).utra?.some(u=>F(id).utra?.includes(u))||building(find(child))){
        children.push(child);targets.add(child);more.push(child)
       }
      }
      next.set(id,children);
     }
     frontier=more
    }
    let chains=[];
    for(const rootId of roots){
     if(targets.has(rootId))continue;
     let path=[],id=rootId;
     while(id&&!path.includes(id)&&path.length<4){
      path.push(id);const children=next.get(id)||[];
      id=children.length===1?children[0]:children.find(c=>explicit(c)===path.length+1)
     }
     const start=explicit(rootId)||stockTier(rootId)||1;
     const trainsBuilder=F(rootId).utra?.some(u=>byId.has(u)&&F(u).ubui?.length);
     const score=path.length*20+(byId.has(rootId)?12:0)+(built.has(rootId)?6:0)+(trainsBuilder?8:0)+(start===1?5:0);
     chains.push({path,score,start})
    }
    chains.sort((a,b)=>b.score-a.score);
    let best=chains[0];
    if(best&&(!chains[1]||best.score>chains[1].score)){
     best.path.forEach((id,i)=>{let tier=best.start+i;if(tier<=4)halls.set(tier,id)})
    }
    for(let tier=1;tier<=4;tier++){
     const matches=[...next.keys()].filter(id=>explicit(id)===tier&&byId.has(id));
     if(matches.length===1&&!Array.from(halls.values()).includes(matches[0]))halls.set(tier,matches[0])
    }
    for(const [tier,id] of halls){
     tiers.set(id,tier);
     if(!buildings.some(x=>x.id===id))buildings.push(find(id))
    }
   }
   if(!live())return;
   const resolve=id=>halls.get(tierOf(id))||id;
   const needs=f=>[...new Set((f.ureq||f.greq||[]).map(resolve))];
   const members=[...new Set([...byId.keys(),...tiers.keys()])].map(id=>find(id)).filter(Boolean);
   let known=new Set(buildings.map(x=>x.id)),edges=[],attached=new Set,rank=new Map;
   for(let x of buildings){
    let f=F(x.id);
    for(let to of f.uupt||[])if(known.has(to)&&to!==x.id)edges.push({from:x.id,to,up:true});
    for(let from of needs(f))if(known.has(from)&&from!==x.id&&!F(from).uupt?.includes(x.id))edges.push({from,to:x.id,up:false});
    for(let id of [...f.utra||[],...f.useu||[]])attached.add(id)
   }
   for(const c of changes)if(known.has(c.from)&&known.has(c.to)&&branches.get(c.to)>branches.get(c.from)&&!edges.some(e=>e.from===c.from&&e.to===c.to))edges.push({...c,morph:true});
   // Ignore back edges for layout only. All connections remain in the data.
   function level(id,seen=new Set){
    if(rank.has(id))return rank.get(id);
    if(seen.has(id))return -1;
    seen.add(id);
    let n=Math.max(branches.get(id)||0,...(F(id).ureq||[]).map(tierOf).map(t=>t-1));
    for(let e of edges)if(e.to===id)n=Math.max(n,1+level(e.from,seen));
    seen.delete(id);rank.set(id,n);return n
   }
   buildings.forEach(x=>level(x.id));
   const layoutKey='@layout:'+JSON.stringify([g.k,...phases.map(p=>p.group.k)]);
   const layout=records().find(p=>p.k===layoutKey);
   const moves={...layout?.rows},pins={...layout?.units};
   function edit(place,id,value){
    if(!live())return;
    if(place){if(value)place[id]=value;else delete place[id]}
    const data=records().filter(p=>p.k!==layoutKey);
    if(place&&(Object.keys(moves).length||Object.keys(pins).length))
     data.push({k:layoutKey,name:'',steps:[],rows:moves,units:pins});
    position.set(g.k,[scroll.scrollLeft,scroll.scrollTop]);
    remember(data,g.k,g.k);R(revision,G(revision)+1)
   }
   const direct=new Set(attached),derived=new Map,manual=new Map;
   for(const b of buildings){
    const queue=[...F(b.id).utra||[],...F(b.id).useu||[]],seen=new Set(queue),list=[];
    for(const from of queue)for(const c of changes){
     if(c.from!==from||seen.has(c.to)||known.has(c.to)||direct.has(c.to))continue;
     seen.add(c.to);queue.push(c.to);attached.add(c.to);
     const gate=c.requires.find(i=>find(i,'upgrade'))||phases[branches.get(c.to)]?.gate;
     if(gate&&!research.has(gate))try{research.set(gate,await get(gate,'upgrade'))}catch{fails++}
     if(!live())return;
     const tier=Math.max(0,...needs(research.get(gate)||{}).map(i=>tiers.get(i)||tierOf(i)));
     list.push({...c,gate,tier})
    }
    if(list.length)derived.set(b.id,list)
   }
   for(const x of g.items)if(!known.has(x.id)&&!attached.has(x.id)&&known.has(pins[x.id])){
    manual.set(x.id,pins[x.id]);attached.add(x.id)
   }

   root.innerHTML='<div class="mwBanner"><h2></h2><div class="mwLegend"><b>━━▶ Upgrade</b><span>┄┄▶ Requires</span><span class="mwGold">◆ Research</span></div><div class="mwNote"></div></div><div class="mwBody"><div class="mwScroll" tabindex="0"><div class="mwSize"><div class="mwBoard"></div></div></div><aside class="mwDetails" hidden></aside></div>';
   const $=q=>root.querySelector(q),board=$('.mwBoard'),scroll=$('.mwScroll'),size=$('.mwSize'),info=$('.mwDetails'),note=$('.mwNote');
   $('h2').textContent=g.name;
   const summary=buildings.length+' buildings · '+g.items.length+' objects'+(fails?' · '+fails+' entries unavailable':'');
   note.textContent=summary;
   const lookup=(id,kind)=>find(id,kind)||{name:({TWN1:'Town Hall I',TWN2:'Town Hall II',TWN3:'Town Hall III',TWN4:'Town Hall IV'})[id]||id,id};
   const nodes=new Map;
   let active=0,hit=-1;
   function picture(x){
    let wrap=el('span','mwPic',(x.name||x.id).slice(0,1));
    let url=$c(Qc(x)||'');
    if(url){let img=el('img');img.alt='';img.onerror=()=>img.remove();img.src=url;wrap.append(img)}
    return wrap
   }
   function link(id,kind='unit',big=false){
    let x=lookup(id,kind),b=btn('',()=>details(id,kind),'mwLink'+(big?' mwMain':'')+(kind==='upgrade'?' mwGold':''));
    b.setAttribute('aria-label',(x.name||id)+' · '+id);b.dataset.key=kind+':'+id;b.dataset.search=norm([x.name,x.id,x.suffix].join(' '));
    b.title=[x.name,x.suffix,id].filter(Boolean).join(' · ');
    b.append(picture(x),el('span','mwName',x.name||id));
    const level=kind==='unit'&&tiers.get(id);
    const stepInfo=kind==='unit'&&phases[branches.get(id)];
    if(stepInfo){b.title+=' · '+stepInfo.group.name;if(big||!compact)b.append(el('span','mwPhaseName',stepInfo.group.name))}
    if(level)b.append(el('span','mwTier','Tier '+roman[level]));
    const needed=kind==='unit'&&Math.max(0,...(F(id).ureq||[]).map(tierOf));
    if(needed&&halls.has(needed)){
     const main=lookup(halls.get(needed),'unit');
     b.title+=' · Requires '+main.name+' (tier '+roman[needed]+')';
     b.dataset.hall=main.id;
     if(!big&&!level)b.append(el('small','mwTag',roman[needed]))
    }
    b.ondblclick=()=>open(id,kind);return b
   }
   function open(id,kind){if(find(id,kind))shell.showObject?.(kind,id)}
   function highlight(id,kind){
    for(let b of board.querySelectorAll('.mwLink'))b.classList.toggle('mwActive',b.dataset.key===kind+':'+id);
    for(let b of board.querySelectorAll('.mwLink'))b.classList.toggle('mwRelated',kind==='unit'&&(b.dataset.hall===id||b.classList.contains('mwMain')&&needs(F(id)).some(i=>b.dataset.key==='unit:'+i)));
    const marked=target=>kind==='upgrade'&&phases[branches.get(target)]?.gate===id;
    for(let b of board.querySelectorAll('.mwLink'))b.classList.toggle('mwUnlocked',b.dataset.key.startsWith('unit:')&&marked(b.dataset.key.slice(5)));
    for(let line of board.querySelectorAll('path[data-from]'))line.classList.toggle('mwLit',kind==='unit'&&(line.dataset.from===id||line.dataset.to===id)||line.dataset.morph==='1'&&marked(line.dataset.to))
   }
   async function details(id,kind){
    let token=++active,x=lookup(id,kind);focus=kind+':'+id;highlight(id,kind);
    info.hidden=false;info.replaceChildren(btn('×',()=>{info.hidden=true;focus='';highlight('','');active++},'mwClose'),el('h3','',x.name||id),el('p','',id+' '+(x.suffix||'')));
    if(!find(id,kind)){info.append(el('p','',id.startsWith('TWN')?'Town hall tier requirement.':'External or unknown reference.'));return}
    info.append(btn('Open in Objects ↗',()=>open(id,kind),'mwOpen'));
    function section(name,ids,kind){
     if(!ids?.length)return;
     info.append(el('h4','',name));
     for(let i of ids)info.append(link(i,kind==='tech'?(find(i,'upgrade')?'upgrade':'unit'):kind))
    }
    try{
     let f=await get(id,kind);if(!live()||token!==active)return;
     section('Requires',kind==='ability'?f.areq:needs(f),'tech');
     if(kind==='unit'){
      section('Original producer',[...derived].filter(([b,list])=>list.some(c=>c.to===id)).map(([b])=>b),'unit');
      section('Manual link',manual.has(id)?[manual.get(id)]:[...manual].filter(([u,b])=>b===id).map(([u])=>u),'unit');
      section('Unlocked forms',derived.get(id)?.map(c=>c.to),'unit');
      section('Transformation research',[...new Set([...derived.values()].flat().filter(c=>c.to===id&&c.gate).map(c=>c.gate))],'upgrade');
      let branch=phases[branches.get(id)];
      if(branch?.gate)section('Branch research',[branch.gate],'upgrade');
      section('Transforms into',changes.filter(c=>c.from===id).map(c=>c.to),'unit');
      section('Transformed from',changes.filter(c=>c.to===id).map(c=>c.from),'unit');
      section('Transformation ability',changes.filter(c=>c.from===id).map(c=>c.ability),'ability')
     }
     if(kind==='upgrade')for(let step of phases)if(step.gate===id)section('Branch · '+step.group.name,step.group.items.map(x=>x.id),'unit');
     if(phases.length)section('Unlocks research',[...research].filter(([key,value])=>needs(value).includes(id)).map(([key])=>key),'upgrade');
     const relations=[['uupt','Upgrades to','unit','Upgrades from'],['ubui','Builds','unit','Built by'],['utra','Trains','unit','Trained by'],['ures','Researches','upgrade','Researched by'],['useu','Units sold','unit','Sold by'],['usei','Items sold','item','Sold by'],['upgr','Upgrades used','upgrade','Applies to'],['uabi','Abilities','ability','Used by'],['uhab','Hero abilities','ability','Heroes'],['udep','Équivalences','unit','Équivalences']];
     for(let [k,title,type,reverse] of relations){
      section(title,f[k],type);
      if(kind===type)section(reverse,members.filter(x=>F(x.id)[k]?.includes(id)).map(x=>x.id),'unit')
     }
     section('Required for',members.filter(x=>x.id!==id&&needs(F(x.id)).includes(id)).map(x=>x.id),'unit')
    }catch{if(token===active)info.append(el('p','','Entry unavailable'))}
   }
   if(phases.length){
    const strip=el('div','mwFlow');
    if(changes.length)$('.mwLegend').append(el('span','mwPhaseName','━━▶ Transformation'));
    phases.forEach((s,index)=>{
     if(index)strip.append(el('b','','→'));
     const cell=el('div','mwPhase');
     const go=btn(s.group.name+' · '+s.group.items.length,()=>{
      const first=Array.from(board.querySelectorAll('.mwMain,.mwExtra .mwLink')).find(b=>branches.get(b.dataset.key.slice(5))===index);
      if(first){first.scrollIntoView({block:'center',inline:'center'});first.focus({preventScroll:true})}
     });
     cell.append(go);
     if(s.gate){
      cell.append(link(s.gate,'upgrade'));
      const r=research.get(s.gate);
      if(r&&needs(r).length)cell.append(el('span','','Requires '+needs(r).map(i=>lookup(i,find(i,'upgrade')?'upgrade':'unit').name).join(' + ')))
     }
     strip.append(cell)
    });
    $('.mwBanner').after(strip)
   }
   const grid=el('div','mwGrid');board.append(grid);
   let rows=new Map;
   const linked=new Set(edges.flatMap(e=>[e.from,e.to]));
   const spare=[];
   for(let x of buildings){
    if(!linked.has(x.id)&&!rank.get(x.id)&&!phases.length){spare.push(x);continue}
    let n=rank.get(x.id);if(!rows.has(n))rows.set(n,[]);rows.get(n).push(x)
   }
   board.classList.toggle('mwCompact',compact);
   const step=compact?186:254;
   const cols=Math.max(3,Math.min(compact?9:6,Math.floor(((scroll.clientWidth||1450)-50)/step)));
   const width=cols*step+48;board.style.width=width+'px';
   function card(x){
    let f=F(x.id),node=el('article','mwCard');nodes.set(x.id,node);
    node.append(link(x.id,'unit',true));
    let external=needs(f).filter(i=>!known.has(i));
    if(external.length)node.append(el('div','mwRequires','Requires '+external.map(i=>lookup(i,find(i,'upgrade')?'upgrade':'unit').name).join(', ')));
    for(let [field,type] of [['utra','unit'],['useu','unit'],['ures','upgrade']]){
     if(!f[field]?.length)continue;
     let list=el('div','mwProducts');
     if(field==='useu')list.append(el('small','','Sale'));
     for(let id of f[field])list.append(link(id,type));node.append(list)
    }
    node.dataset.id=x.id;
    node.firstChild.title+=' · Drag vertically to change rows';
    const forms=derived.get(x.id)||[];
    if(forms.length){
     node.append(el('div','mwSub','Transformations'));
     for(const gate of new Set(forms.map(c=>c.gate))){
      const group=forms.filter(c=>c.gate===gate);
      if(gate){
       const tech=link(gate,'upgrade');tech.classList.add('mwGate');
       if(group[0].tier)tech.querySelector('.mwName').textContent+=' · Tier '+roman[group[0].tier];
       node.append(tech)
      }
      for(const c of group){
       let pair=el('div','mwPair'),a=link(c.from),b=link(c.to);
       pair.title=a.title+' → '+b.title;
       pair.append(a,el('span','','→'),b);node.append(pair)
      }
     }
    }
    const users=[...manual].filter(([id,b])=>b===x.id);
    if(users.length)node.append(el('div','mwSub','Manual links'));
    for(const [id] of users){
     const u=link(id);u.classList.add('mwAssigned');u.title+=' · Drag to another building or back to the bottom';node.append(u)
    }
    return node
   }
   for(const row of rows.values()){
    const n=Math.max(0,cols-row.length);
    if(row===rows.get(0))row.push(...spare.splice(0,n))
   }
   if(spare.length)rows.set(999,spare);
   let slots=new Map;
   for(let [rowRank,items] of [...rows].sort((a,b)=>a[0]-b[0])){
    const weight=x=>(tiers.has(x.id)?200:0)+(linked.has(x.id)?50:0)+edges.filter(e=>e.from===x.id).reduce((s,e)=>s+(e.up?3:1),0)+(F(x.id).utra||[]).filter(id=>F(id).ubui?.length).length*8;
    items.sort((a,b)=>weight(b)-weight(a)||sort(a.name,b.name));
    for(let start=0;start<items.length;start+=cols){
     let chunk=items.slice(start,start+cols),available=Array.from({length:cols},(_,i)=>i);
     for(const x of chunk){
      let parent=edges.find(e=>e.up&&e.to===x.id&&slots.has(e.from))||edges.find(e=>e.to===x.id&&slots.has(e.from));
      let want=tiers.has(x.id)?Math.floor(cols/2):parent?slots.get(parent.from):Math.floor(cols/2);
      available.sort((a,b)=>Math.abs(a-want)-Math.abs(b-want));
      slots.set(x.id,available.shift())
     }
     let row=el('div','mwRow');row.dataset.row=rowRank+':'+start/cols;row.style.gridTemplateColumns='repeat('+cols+','+(step-30)+'px)';
     for(let x of chunk){let node=card(x);node.style.gridColumn=String(slots.get(x.id)+1);node.style.gridRow='1';row.append(node)}grid.append(row)
    }
   }
   const bands=[...grid.children],original=new Map;
   for(const [id,n] of nodes)original.set(id,n.parentNode.dataset.row);
   const pending=[];
   for(const [id,target] of Object.entries(moves)){
    const n=nodes.get(id),r=bands.find(r=>r.dataset.row===target)||bands.find(r=>r.dataset.row===String(target).split(':')[0]+':0');
    if(n&&r&&r!==n.parentNode){n.remove();pending.push([n,r])}
   }
   for(const [n,r] of pending){
    const occupied=new Set([...r.children].map(c=>c.style.gridRow+'/'+c.style.gridColumn));
    const order=Array.from({length:cols},(_,i)=>i+1).sort((a,b)=>Math.abs(a-n.style.gridColumn)-Math.abs(b-n.style.gridColumn));
    let line=1,col;
    while(!(col=order.find(i=>!occupied.has(line+'/'+i))))line++;
    n.style.gridColumn=String(col);n.style.gridRow=String(line);r.append(n)
   }
   if(layout)$('.mwBanner').append(btn('Reset layout',()=>edit(null),'mwAuto'));
   let free=g.items.filter(x=>!known.has(x.id)&&!attached.has(x.id));
   if(free.length||manual.size){
    let extra=el('div','mwExtra');extra.append(el('h4','',buildings.length?'No producer · Drag a unit onto a building or return it here':'Units and heroes'));
    for(let x of free)extra.append(link(x.id));board.append(extra)
   }
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.innerHTML='<defs>'+['#87d9ff','#dd9657','#ce99ff'].map((color,i)=>'<marker id="mwArr'+i+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path fill="'+color+'" d="M0 0L10 5L0 10Z"/></marker>').join('')+'</defs>';
   board.prepend(svg);
   function draw(){
    svg.querySelectorAll('path[data-from]').forEach(p=>p.remove());
    const rect=n=>({x:n.offsetLeft,y:n.offsetTop+(n._dy||0),w:n.offsetWidth,h:n.offsetHeight});
    let boxes=[...nodes.values()].map(rect);
    edges.forEach(({from,to,up,morph},i)=>{
     let a=rect(nodes.get(from)),b=rect(nodes.get(to)),x=a.x+a.w/2,y=a.y+a.h,u=b.x+b.w/2,v=b.y;
     if(!up){x+=x<=u?22:-22;u+=x<=u?-22:22}
     let bottom=Math.max(...boxes.filter(r=>r.y===a.y).map(r=>r.y+r.h));
     let lane=(i%5-2)*5,low=bottom+28+lane,high=v-28+lane;
     let d='M'+x+' '+y+' V'+low+' H'+u+' V'+v;
     if(v<y||boxes.some(r=>r.y>y&&r.y<v)){
      let shaft=a.x+a.w/2+step/2+lane;
      if(x<width/2)shaft=a.x+a.w/2-step/2+lane;
      if(x===u&&!boxes.some(r=>r.y>y&&r.y<v&&x>=r.x&&x<=r.x+r.w))shaft=x;
      d='M'+x+' '+y+' V'+low+' H'+shaft+' V'+high+' H'+u+' V'+v
     }
     let path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',d);path.dataset.from=from;path.dataset.to=to;
     path.setAttribute('stroke',morph?'#ce99ff':up?'#87d9ff':'#dd9657');path.setAttribute('stroke-width',up?'3.5':'2.4');
     if(morph)path.dataset.morph='1';if(!up&&!morph)path.setAttribute('stroke-dasharray','7 4');
     path.setAttribute('marker-end','url(#mwArr'+(morph?2:up?0:1)+')');svg.append(path)
    })
   }
   board.ondragstart=e=>e.preventDefault();
   let busy=false;
   board.onpointerdown=e=>{
    const handle=e.target.closest('.mwMain,.mwAssigned,.mwExtra .mwLink');
    if(!handle||busy||e.button!==0||!e.isPrimary)return;
    const card=handle.matches('.mwMain')?handle.closest('.mwCard'):null,id=handle.dataset.key.slice(5);
    let x=e.clientX,y=e.clientY,target,ghost,frame,drag=false,done=false;
    const sy=scroll.scrollTop;
    busy=true;handle.setPointerCapture(e.pointerId);
    function paint(){
     const box=scroll.getBoundingClientRect();
     const inside=x>=box.left&&x<box.right&&y>=box.top&&y<box.bottom;
     target?.classList.remove('mwDrop');target=null;
     if(inside){
      if(y<box.top+65)scroll.scrollTop-=14;
      else if(y>box.bottom-65)scroll.scrollTop+=14;
      if(!card){
       if(x<box.left+50)scroll.scrollLeft-=12;
       else if(x>box.right-50)scroll.scrollLeft+=12;
       target=document.elementFromPoint(x,y)?.closest('.mwCard,.mwExtra');
       if(!board.contains(target))target=null
      }else{
       let dist=Infinity;
       for(const row of bands){
        const r=row.getBoundingClientRect(),d=Math.max(r.top-y,y-r.bottom,0);
        if(d<dist&&d<55){dist=d;target=row}
       }
      }
     }
     target?.classList.add('mwDrop');
     if(card){
      const dy=(y-e.clientY+scroll.scrollTop-sy)*100/zoom;
      if(card._dy===dy)return;
      card._dy=dy;
      card.style.transform='translateY('+card._dy+'px)';draw()
     }else{
      ghost.style.left=Math.min(innerWidth-250,x+13)+'px';ghost.style.top=Math.min(innerHeight-55,y+12)+'px'
     }
    }
    function tick(){
     if(!live()||!board.isConnected)return end();
     paint();frame=requestAnimationFrame(tick)
    }
    function move(a){
     if(a.pointerId!==e.pointerId)return;
     x=a.clientX;y=a.clientY;
     if(!drag&&(card?Math.abs(y-e.clientY):Math.hypot(x-e.clientX,y-e.clientY))>=5){
      drag=true;
      if(card)card.classList.add('mwDragging');
      else{ghost=el('div','mwGhost',handle.getAttribute('aria-label'));document.body.append(ghost)}
      tick()
     }
    }
    function escape(a){if(a.key==='Escape'){a.stopPropagation();end()}}
    function end(a){
     if(done||a&&a.pointerId!==e.pointerId)return;
     done=true;busy=false;
     window.removeEventListener('keydown',escape,true);
     handle.onpointerup=handle.onpointermove=handle.onpointercancel=handle.onlostpointercapture=null;
     if(handle.hasPointerCapture(e.pointerId))handle.releasePointerCapture(e.pointerId);
     if(!drag)return;
     cancelAnimationFrame(frame);
     const apply=a?.type==='pointerup'&&live();
     if(apply){x=a.clientX;y=a.clientY;paint()}
     const block=a=>{a.preventDefault();a.stopImmediatePropagation()};
     handle.addEventListener('click',block,true);setTimeout(()=>handle.removeEventListener('click',block,true),50);
     ghost?.remove();target?.classList.remove('mwDrop');
     if(card){
      card.style.transform='';card._dy=0;card.classList.remove('mwDragging');draw();if(focus)highlight(...focus.split(':'));
      if(apply&&target&&target!==card.parentNode)edit(moves,id,target.dataset.row===original.get(id)?null:target.dataset.row)
     }else if(apply&&target&&target.dataset.id!==manual.get(id))edit(pins,id,target.dataset.id)
    }
    window.addEventListener('keydown',escape,true);
    handle.onpointermove=move;handle.onpointerup=handle.onpointercancel=handle.onlostpointercapture=end
   };
   function scale(){let z=zoom/100;board.style.transform='scale('+z+')';size.style.width=width*z+'px';size.style.height=board.offsetHeight*z+'px'}
   function searchFor(next){
    const text=norm(search.trim()),matches=[];
    for(let b of board.querySelectorAll('.mwLink')){
     const match=text&&b.dataset.search.includes(text);b.classList.toggle('mwHit',!!match);if(match)matches.push(b)
    }
    hit=next?(hit+1)%Math.max(matches.length,1):0;
    note.textContent=text?(matches.length?hit+1+' / '+matches.length:'No matches'):summary;
    matches[hit]?.scrollIntoView({block:'center',inline:'center'})
   }
   draw();scale();view={scale,find:searchFor};
   let [left,y]=position.get(g.k)||[0,0];scroll.scrollTo(left,y);
   scroll.onscroll=()=>position.set(g.k,[scroll.scrollLeft,scroll.scrollTop]);
   if(search)searchFor(false);
   if(focus){let [kind,id]=focus.split(':');details(id,kind)}
   root.onkeydown=e=>{if(e.key==='Escape'&&!info.hidden){e.stopPropagation();info.querySelector('button').click()}};
   document.fonts.ready.then(()=>{if(live()){draw();scale();if(focus){let [kind,id]=focus.split(':');highlight(id,kind)}}})
  }
  return {page:{id:'showTechTree',name:'Tech Tree',short:'Tech Tree',icon:treeIcon,toolbar:pi(top,{}),stage:pi(stage,{})},commands:[]}
 }
 function treeIcon(anchor){let icon=el('span','mwBranch');icon.innerHTML='<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 5V9M3 13V9H15V13M9 9V13"/><path d="M7 1H11V5H7ZM1 13H5V17H1ZM7 13H11V17H7ZM13 13H17V17H13Z"/></svg>';mount(anchor,icon)}
 return {rows,keys,lines,switcher,subject}
})();
