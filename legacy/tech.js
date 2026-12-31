// Moonwell 0.4.2 · virtual folders and technology poster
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
 const modes={unit:mode,upgrade:H(pref('groupUpgrades','0')==='1'),ability:H(pref('groupAbilities','0')==='1')};
 const filterTree=H(''),indexState=H(null);
 let context,job;
 function indexFor(key,trees){
  if(job?.key===key)return;
  const task=job={key},pending=trees.flatMap(g=>g.items.map(x=>({g,x})));
  const requests=new Map(),heroSkills=new Set(),byId=new Map(),research=new Map(),aliases=new Map();
  for(const g of trees){
   for(const name of [g.k,g.name,...(g.phases||[]).flatMap(p=>[p.group.k,p.group.name]),...g.items.map(label)]){
    if(!name)continue;
    const k=norm(name);
    if(!aliases.has(k))aliases.set(k,new Map());
    aliases.get(k).set(g.k,{name:g.name,units:[]})
   }
  }
  const homes=new Map(trees.flatMap(g=>g.items.map(u=>[u.id,g.k])));
  const seen=new Map(trees.map(g=>[g,new Set(g.items.map(x=>x.id))]));
  const ctx=context;
  let total=pending.length;
  let failed=0,done=0;
  R(filterTree,'');
  const report=ready=>R(indexState,{key,trees,homes,heroSkills,byId,research,aliases,ready,failed,done,total});
  report(false);
  async function worker(){
   while(task===job&&pending.length){
    const {g,x}=pending.pop();
    try{
     if(!requests.has(x.id))requests.set(x.id,PY.object({kind:'unit',id:x.id}).then(obj=>Yj(obj)));
     const obj=await requests.get(x.id);
     if(job!==task)return;
     // Include units trained or sold by this tree even if their suffix differs.
     if(g.items.some(u=>u.id===x.id))for(const f of obj.fields){
      if(f.id!=='utra'&&f.id!=='useu')continue;
      for(const id of f.value.split(',').map(s=>s.trim())){
       if(!id||seen.get(g).has(id))continue;
       const member=ctx.find(id);
       if(member){seen.get(g).add(id);pending.push({g,x:member});total++}
      }
     }
     for(const f of obj.fields){
      const index=['uabi','uhab'].includes(f.id)?byId:['ures','upgr','ureq'].includes(f.id)?research:null;
      if(!index)continue;
      for(const id of String(f.value||'').split(',').map(s=>s.trim())){
       if(!id||id==='_'||id==='-')continue;
       if(f.id==="uhab")heroSkills.add(id);
       if(!index.has(id))index.set(id,new Map());
       const sites=index.get(id);
       if(!sites.has(g.k))sites.set(g.k,{name:g.name,units:[]});
       const users=sites.get(g.k).units;
       if(!users.includes(x))users.push(x)
      }
     }
    }catch{failed++}
    if(++done%20===0&&task===job){report(false);await new Promise(r=>setTimeout(r,0))}
   }
  }
  Promise.all([worker(),worker(),worker()]).then(()=>{if(task===job)report(true)})
 }
 function classified(entries,state,which,upgrade){
  const result=[];
  for(const x of entries){
   if(!upgrade&&x.path?.some(part=>/^items?$/i.test(part.trim()))&&!which){
    result.push({...x,mwFolder:'Items',mwFlat:true,mwKey:'mw:ability:items',mwRank:1,mwHint:[x.name,x.suffix,x.id,'Items'].filter(Boolean).join(' ')});
    continue
   }
   const suffix=label(x)||x.name?.match(/\(([^()]+)\)\s*$/)?.[1].trim()||'';
   const direct=(upgrade?state?.research:state?.byId)?.get(x.id);
   const canonical=s=>norm(s).replace(/[ _-]/g,'');
   const races=['Human','Orc','Undead','Night Elf','Naga','Troll','Dwarf','High Elf','Dark Elf','Goblin','Demon'];
   const race=races.find(r=>x.path?.some(p=>canonical(p)===canonical(r)));
   const tree=name=>state?.aliases.get(norm(name));
   const one=sites=>sites?.size===1?[...sites][0]:null;
   const explicit=races.find(r=>canonical(r)===canonical(suffix));
   const bySuffix=one(tree(suffix))||(explicit&&(one(tree(explicit))||[norm(explicit),{name:explicit}]));
   const owners=new Map();
   for(const [k,m] of direct||[]){
    const own=m.units.filter(u=>state.homes.get(u.id)===k);
    if(own.length)owners.set(k,{name:m.name,units:own})
   }
   const primary=owners.size?owners:direct;
   const named=new Map([...primary||[]].filter(([k,m])=>suffix&&m.units.some(u=>norm(u.name||'')===norm(suffix))));
   const byRace=race&&(one(tree(race))||[norm(race),{name:race}]);
   let chosen,reason;
   if(upgrade&&suffix){chosen=[norm(suffix),{name:suffix}];reason='Editor suffix'}
   else if(bySuffix){chosen=bySuffix;reason='Faction from suffix'}
   else if(one(named)){chosen=one(named);reason='Unit named in suffix'}
   else if(race==='Naga'&&upgrade){chosen=byRace;reason='Warcraft III race'}
   else if(one(primary)){chosen=one(primary);reason='Users’ tech tree'}
   else if(/^neutral (hostile|passive)( \d+)?$/i.test(suffix)){
    const category=suffix.replace(/ \d+$/,'');chosen=[norm(category),{name:category}];reason='Editor suffix'
   }
   else if(byRace&&(!primary?.size||primary.has(byRace[0])||!x.baseId)){chosen=byRace;reason='Warcraft III race'}
   else if(!direct?.size&&suffix){chosen=['suffix:'+norm(suffix),{name:'Suffix · '+suffix}];reason='Editor suffix'}
   const links=new Map(direct);
   if(chosen&&!links.has(chosen[0]))links.set(chosen[0],chosen[1]);
   if(which&&!links.has(which))continue;
   if(which)chosen=[which,links.get(which)];
   const shared=!chosen&&links.size>1;
   const folder=chosen?.[1].name||(shared?'Shared':upgrade?'No suffix or links':'No matching tree');
   const key=chosen?'tree:'+chosen[0]:shared?'shared':'none';
   const hint=[...direct?.values()||[]].map(m=>m.name+' · '+m.units.map(u=>u.name+' ['+u.id+']').sort(sort).join(', ')).join('\n');
   const hero=!upgrade&&(x.path?.some(p=>/^hero(es)?$/i.test(p.trim()))||state?.heroSkills?.has(x.id));
   result.push({...x,mwFlat:upgrade,mwType:upgrade?null:hero?'Heroes':'Units',mwFolder:folder,mwKey:'mw:'+(upgrade?'upgrade':'ability')+':'+encodeURIComponent(key),
    mwHint:[x.name,x.suffix,x.id].filter(Boolean).join(' ')+'\n'+(reason||(shared?'Multiple trees':'No links found'))+'\n'+hint,
    mwRank:shared?1:!chosen?3:chosen[0].startsWith('suffix:')?2:0})

  }
  return result.sort((a,b)=>a.mwRank-b.mwRank||sort(a.mwFolder,b.mwFolder)||sort(a.name,b.name)||sort(a.id,b.id))
 }
 function rows(entries,kind){
  if(!Object.hasOwn(modes,kind)||!G(modes[kind])||!entries)return entries;
  if(kind==='ability'||kind==='upgrade'){
   const state=G(indexState),upgrade=kind==='upgrade';
   return classified(entries,state?.ready&&state.key===context.key()?state:null,upgrade?'':G(filterTree),upgrade)
  }
  return groups(entries).flatMap(g=>g.items.sort((a,b)=>sort(a.name,b.name)||sort(a.id,b.id)).map(x=>({...x,mwFolder:g.name,mwFlat:kind==='upgrade',mwKey:'mw:suffix:'+kind+':'+encodeURIComponent(g.k)})))
 }
 function keys(x){return x.mwFlat?[x.mwKey]:[x.mwKey,x.mwKey+'/'+(x.mwType||x.path.at(-1))]}
 function lines(list,term,opened){
  let result=[],folders=new Map;
  for(let x of list){
   if(term&&!vl(x,term)&&!norm(x.mwType||"").includes(term)&&!norm(x.mwFolder).includes(term)&&!norm(x.mwHint||"").includes(term))continue;
   if(!folders.has(x.mwKey))folders.set(x.mwKey,[]);
   folders.get(x.mwKey).push(x)
  }
  function folder(key,name,count,depth){
   let open=!!term||opened(key);
   result.push({type:'group',key,name,count,depth,open});return open
  }
  for(let [key,items] of folders){
   if(!folder(key,items[0].mwFolder,items.length,0))continue;
   if(items[0].mwFlat){
    for(const entry of items)result.push({type:'entry',key:'e:'+entry.id,entry,depth:1});
    continue
   }
   let types=new Map;
   for(let x of items){let type=x.mwType||x.path.at(-1);if(!types.has(type))types.set(type,[]);types.get(type).push(x)}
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
  const button=btn('',()=>{
   const k=props.kind,on=!G(modes[k]);
   R(modes[k],on);save(k==='unit'?'groups':k==='upgrade'?'groupUpgrades':'groupAbilities',on?'1':'0')
  },'mwToggle');
  const pick=el('select','mwTreePick'),note=el('div','mwIndexNote');
  pick.setAttribute('aria-label','Filter abilities by tech tree');
  pick.onchange=()=>R(filterTree,pick.value);
  container.prepend(button,pick,note);
  t(()=>{
   const k=props.kind,enabled=Object.hasOwn(modes,k)&&G(modes[k]),abilities=k==='ability';
   button.hidden=!Object.hasOwn(modes,k);
   button.textContent='Group by · '+(enabled?(abilities?'Tech Tree':'Editor suffix'):'Warcraft III')+' ▾';
   button.title=abilities?'Group by the tech trees of units using this ability':'Group by editor suffix';
   button.setAttribute('aria-pressed',String(enabled));
   if(!enabled||(!abilities&&k!=='upgrade')){pick.hidden=note.hidden=true;return}
   const state=G(indexState),key=context.key(),entries=context.units(),problem=context.problem();
   if(entries&&key!==job?.key){
    const trees=context.grouped(entries).filter(g=>g.k);
    Ze(()=>indexFor(key,trees))
   }
   const ready=state?.key===key&&state.ready;
   pick.hidden=!ready||!abilities;note.hidden=false;
   if(!ready){note.textContent=problem||('Reading links… '+(state?.key===key?state.done+' / '+state.total:''));return}
   const which=G(filterTree);
   if(pick._state!==state){
    pick.replaceChildren(new Option('All trees',''));
    for(const g of state.trees)pick.add(new Option(g.name,g.k));
    pick._state=state
   }
   pick.value=which;
   note.textContent=state.failed?'Incomplete results · '+state.failed+' unavailable objects':!abilities?'Grouped by suffix, users and race.':which?'Shared abilities included':'Hover over an ability to see who uses it.';
  })
 }
 const createHost=N('<div style="display:contents"></div>');
 function mount(anchor,node){const host=createHost();host.append(node);A(anchor,host)}
 function subject(shell,lists){
  const stamp=()=>shell.map?.id+'-'+shell.map?.state.parts.objects?.version;
  let neutralLinks=false,resizeTree,isolate=false,drawerOpen=false;const revision=H(0),cache=new Map,position=new Map;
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
    if(s.broken||localStorage.getItem(s.dest)!==s.source){notify('The profile changed elsewhere or could not be read. View not saved.');return}
    const saved=JSON.stringify(s.data);
    localStorage.setItem(s.dest,saved);save('race',document.querySelector('.mwTools select')?.value??'');
    s.source=saved;s.base=s.data;s.h.legacy=false;
    notify('View saved locally · Map unchanged');R(revision,G(revision)+1)
   }catch{notify('Local save failed. This view is still temporary.')}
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
   const targets=src.filter(g=>!used.has(g.k));
   for(const [id,key] of profiles.find(p=>p.k==='@treeLinks')?.links||[]){
    const g=targets.find(t=>t.k===key||t.phases?.some(s=>s.group.k===key)),unit=entries.find(x=>x.id===id);
    if(g&&unit&&!g.items.some(x=>x.id===id))g.items=[...g.items,unit]
   }
   return targets
  }
  async function manage(sel,input,bar){
   const dialogMap=shell.map?.id,path=profileKey(),key=sel.value,raw=groups(lists.shown('unit')||[]);
   const base=raw.find(x=>x.k===key);if(!base||!key)return;
   const profiles=records(),own=profiles.find(x=>x.k===key),others=profiles.filter(x=>x.k!==key);
   const busy=new Set(others.flatMap(p=>[p.k,...p.steps.map(s=>s.k)]));
   const possible=raw.filter(x=>x.k&&x.k!==key&&!busy.has(x.k));
   let steps=(own?.steps||[]).map(s=>({...s}));
   const dlg=el('dialog','mwEditor');
   dlg.innerHTML='<form><h2>Organize race</h2><label>Display name in Tech Tree<input maxlength="60" required></label><p class="mwBase"></p><div class="mwSteps"></div><div class="mwAdd"></div><p>Choose the research that unlocks each branch. Arrows follow unit abilities. If a form immediately changes again because its research is already required, the tree shows the final form. Apply previews your changes. Select Save view to keep them. Object suffixes stay unchanged.</p><div role="alert"></div><footer></footer></form>';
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
     let tech=pick([['','No technology required'],...upgrades.map(x=>[x.id,(x.name||x.id)+' · '+x.id])],s.gate,'Research '+(i+1),v=>s.gate=v);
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
   bar.innerHTML='<strong>Race</strong><select aria-label="Race or suffix"></select><input placeholder="Name or ID…" aria-label="Search this race"><button title="Next match">Next</button><button title="Zoom out">−</button><button title="Reset zoom"></button><button title="Zoom in">+</button><button title="Reload relationships">↻</button><button title="Toggle compact poster and full names"></button>';
   let [sel,input,next,minus,reset,plus,refresh,poster]=bar.querySelectorAll('select,input,button');
   poster.textContent=compact?'Detailed view':'Poster view';
   poster.onclick=()=>{compact=!compact;save('poster',compact?'1':'0');poster.textContent=compact?'Detailed view':'Poster view';position.clear();R(revision,G(revision)+1)};
   input.value=search;reset.textContent=zoom+' %';
   function resize(z){zoom=Math.max(60,Math.min(220,z));save('zoom',zoom);reset.textContent=zoom+' %';view?.scale()}
   resizeTree=resize;
   reset.title='Ctrl + wheel to zoom · Ctrl + drag to pan · Click to reset to 100%';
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
      else message='Groups separated · Ctrl+Z to undo'
     }else{
      const redo=action==='redo',change=h[action].pop();
      if(!change){notify(redo?'Nothing to redo in Tech Tree':'Nothing to undo in Tech Tree');return}
      h[redo?'undo':'redo'].push(change);target=redo?change.to:change.from;
      write(redo?change.after:change.before,h);
      message=redo?'Tech Tree · Edit redone':'Tech Tree · Edit undone'
     }
    }catch{notify('Could not update local history');return}
    view?.rememberPosition?.();choice=target;search=input.value=focus='';notify(message);R(revision,G(revision)+1)
   }
   historyAction=change;
   t(()=>()=>{if(historyAction===change)historyAction=null});
   const undo=btn('↶ Undo',()=>change('undo'),'mwUndo'),redo=btn('↷ Redo',()=>change('redo'),'mwRedo'),apart=btn('Unmerge',()=>change('split'),'mwSplit');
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
   const wanted=choice??pref('race','dwarf');return all.find(g=>g.k===wanted||g.phases?.some(s=>s.group.k===wanted))??all.find(g=>g.k&&g.items.some(building))??all[0]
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
     root.oncontextmenu=null;root.replaceChildren(el('div','mwWait',error||(!group&&entries?'No units':'Reading buildings…')));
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
     const fields=Yj(obj).fields;
     if(kind==='ability'){
      // Unit references used by summon spells, excluding morph and transport fields.
      const summons=new Set(['hwe1','uin4','osf1','efnu','raiu','ndc2','nsl1','ulsu','nbau','esvu','hwdu','ndou','nsyu','nfyu']);
      const levels=Number(fields.find(f=>f.id==='alev')?.value);
      result.spawn=fields.filter(f=>summons.has(f.id.toLowerCase())&&(!levels||!f.level||f.level<=levels))
       .map(f=>({level:Number(f.level)||1,id:f.value.trim()})).filter(t=>find(t.id)).sort((a,b)=>a.level-b.level)
     }
     for(let f of fields){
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
   const phases=g.phases||[],branches=new Map,rawChanges=[],changes=[],research=new Map,intermediate=new Set;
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
      if(!rawChanges.some(c=>c.from===x.id&&c.to===to&&c.ability===id))rawChanges.push({from:x.id,to,ability:id,requires:a.areq||[]})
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
   // Follow construction and building upgrades, without importing another named faction.
   if(g.k){
    const allowed=new Set([g.k,...phases.map(p=>p.group.k)]);
    const eligible=x=>x&&(!label(x)||allowed.has(norm(label(x))));
    const pending=new Set([...built,...buildings.flatMap(b=>F(b.id).uupt||[])]);
    async function producers(b){
     for(const id of F(b.id).utra||[]){
      if(!live())return;
      if(!eligible(find(id))||!await fetchHall(id))continue;
      for(const child of F(id).ubui||[]){built.add(child);pending.add(child)}
     }
    }
    for(const b of buildings)if(live())await producers(b);
    for(const id of pending){
     if(!live())return;
     const x=find(id);
     if(!eligible(x)||!await fetchHall(id))continue;
     if(!buildings.some(b=>b.id===id)){
      buildings.push(x);byId.set(id,x);await producers(x)
     }
     for(const child of F(id).uupt||[])pending.add(child)
    }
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
     const score=path.length*20+(g.items.some(x=>x.id===rootId)?12:0)+(built.has(rootId)?6:0)+(trainsBuilder?8:0)+(start===1?5:0);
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
   const needs=f=>[...new Set([...f.ureq||[],...f.greq||[],...f.areq||[]].map(resolve))];
   const members=[...new Set([...byId.keys(),...tiers.keys()])].map(id=>find(id)).filter(Boolean);
   let known=new Set(buildings.map(x=>x.id)),edges=[],attached=new Set,rank=new Map;
   for(let x of buildings){
    let f=F(x.id);
    for(let to of f.uupt||[])if(known.has(to)&&to!==x.id)edges.push({from:x.id,to,up:true});
    for(let from of needs(f))if(known.has(from)&&from!==x.id&&!F(from).uupt?.includes(x.id))edges.push({from,to:x.id,up:false});
    for(let id of [...f.utra||[],...f.useu||[]])attached.add(id)
   }
   // Collapse a forced second morph only when its research is already
   // mandatory. Phase order alone does not establish a dependency.
   const gates=new Set(phases.map(p=>p.gate).filter(Boolean));
   const pending=new Set([...gates,...rawChanges.flatMap(c=>c.requires)]);
   for(const id of pending){
    if(!find(id,'upgrade'))continue;
    if(!research.has(id))try{research.set(id,await get(id,'upgrade'))}catch{fails++}
    if(!live())return;
    for(const req of research.get(id)?.greq||[])if(find(req,'upgrade'))pending.add(req)
   }
   function acquired(id){
    const set=new Set(id?[id]:[]);
    for(const key of set)for(const req of research.get(key)?.greq||[])set.add(req);
    return set
   }
   const outgoing=new Map;
   for(const c of rawChanges){
    const req=c.requires.filter(id=>find(id,'upgrade'));
    c.gate=req.find(id=>req.every(r=>acquired(id).has(r)))||req.find(id=>gates.has(id))||req[0]||phases[branches.get(c.to)]?.gate;
    if(!outgoing.has(c.from))outgoing.set(c.from,[]);
    outgoing.get(c.from).push(c)
   }
   const projected=[];
   for(const c of rawChanges){
    const have=acquired(c.requires.includes(c.gate)?c.gate:null),path=[c],seen=new Set([c.from,c.to]);
    let to=c.to;
    while(!known.has(c.from)&&!known.has(to)&&!attached.has(to)){
     const options=outgoing.get(to)||[];
     if(options.length!==1)break;
     const next=options[0];
     if(seen.has(next.to)){path.length=1;to=c.to;break}
     if(known.has(next.to)||!next.requires.length||
        !next.requires.every(r=>find(r,'upgrade')&&have.has(r)))break;
     path.push(next);seen.add(next.to);to=next.to
    }
    projected.push({...c,to,path})
   }
   const endpoints=new Set(projected.map(c=>c.to));
   for(const c of projected)for(const step of c.path.slice(1))
    if(!endpoints.has(step.from))intermediate.add(step.from);
   for(const c of projected)if(!intermediate.has(c.from))changes.push(c);
   const trace=c=>c.from+c.path.map(s=>' → '+s.to+' ('+[s.ability,...s.requires].join(', ')+')').join('');
   for(const c of changes)if(known.has(c.from)&&known.has(c.to)&&branches.get(c.to)>branches.get(c.from)&&!edges.some(e=>e.from===c.from&&e.to===c.to))edges.push({...c,morph:true});
   // A prerequisite sets a minimum tier. Only an upgrade advances one row.
   const builders=new Map,producers=new Map;
   function index(map,key,id){if(!map.has(key))map.set(key,[]);map.get(key).push(id)}
   for(const u of members){
    for(const id of F(u.id).ubui||[])index(builders,id,u.id);
    for(const id of F(u.id).utra||[])index(producers,id,u.id)
   }
   const techs=new Set([...members.filter(u=>known.has(u.id)||F(u.id).ubui?.length).flatMap(u=>needs(F(u.id))),...research.keys()]);
   for(const id of techs){
    if(!find(id,'upgrade')||research.has(id))continue;
    try{const r=await get(id,'upgrade');research.set(id,r);for(const dep of needs(r))techs.add(dep)}catch{fails++}
    if(!live())return
   }
   const lower=id=>Math.max(0,tierOf(id)-1,rank.get(id)||0);
   const upper=Math.max(3,...tiers.values());
   const origins=new Map;
   for(const e of edges)if(e.up)index(origins,e.to,e.from);
   function upgradesTo(id,target,seen=new Set){
    if(id===target)return true;
    if(seen.has(id))return false;
    seen.add(id);return (origins.get(id)||[]).some(x=>upgradesTo(x,target,seen))
   }
   for(const [id,ids] of origins)origins.set(id,ids.filter(x=>!upgradesTo(x,id)));
   const objects=new Map([...members.map(x=>[x.id,F(x.id)]),...research]);
   for(const [id,tier] of tiers)rank.set(id,tier-1);
   for(let pass=0;pass<=objects.size;pass++){
    let changed=false;
    for(const [id,f] of objects){
     if(tiers.has(id))continue;
     const phase=branches.get(id)||0,gate=phases[phase]?.gate;
     let value=Math.max(0,...needs(f).map(lower),gate?lower(gate):phase);
     const parents=origins.get(id);
     if(parents?.length)value=Math.max(value,Math.min(...parents.map(lower))+1);
     const sources=known.has(id)?builders.get(id):producers.get(id);
     if(sources?.length)value=Math.max(value,Math.min(...sources.map(lower)));
     value=Math.min(value,upper);
     if(value>lower(id))changed=true;
     rank.set(id,value)
    }
    if(!changed)break
   }
   const layoutKey='@layout:'+JSON.stringify([g.k,...phases.map(p=>p.group.k)]);
   const layout=records().find(p=>p.k===layoutKey);
   const extraRows=[...new Set(layout?.extraRows||[])];
   const moves={...layout?.rows},pins={...layout?.units};
   // A local omission is scoped to the host. A unit can occur on several tiers.
   const omitted=new Map(layout?.omitted||[]);
   const token=(host,id)=>JSON.stringify([host,id]);
   const omittedHere=(host,id)=>omitted.has(token(host,id));
   function relocate(id,host,dest){
    if(host===dest||known.has(id))return;
    if(host){
     if(pins[id]===host)delete pins[id];
     omitted.set(token(host,id),dest===false?'hidden':dest?'moved':'parked')
    }else if(dest===false){
     let changed=false;
     for(const [key,v] of omitted)if(JSON.parse(key)[1]===id&&v==='parked'){
      omitted.set(key,'hidden');changed=true
     }
     if(!changed)omitted.set(token('',id),'hidden')
    }
    if(dest&&dest!==false){
     for(const [k,v] of omitted)if(JSON.parse(k)[1]===id&&v==='parked')omitted.set(k,'moved');
     omitted.delete(token(dest,id));
     if(!nativeAt(dest,id))pins[id]=dest;
     else delete pins[id]
    }else drawerOpen=true;
    commitLayout()
   }
   const columns={...layout?.columns},muted=new Set(layout?.muted||[]);
   const arrows=(layout?.arrows||[]).map(({from,to})=>({from,to,custom:true}));
   const signature=e=>JSON.stringify([e.from,e.to,e.custom?'custom':e.source?'pair':e.up?'up':e.morph?'morph':'req']);
   const parked={...layout?.parked},hidden=new Set(layout?.hidden||[]);
   const pairs=(layout?.pairs||[]).map(p=>p.slice());
   const owner=id=>Object.keys(parked).find(k=>parked[k].includes(id));
   const absent=id=>hidden.has(id)||!!owner(id);
   const paired=id=>pairs.filter(p=>p.includes(id)).map(p=>p[0]===id?p[1]:p[0]);
   const originalEdges=edges;
   // Follow ownership, never prerequisites, associations or visual arrows.
   const removed={...layout?.removed};
   function subtree(id){
    const ids=new Set([id]);
    const links=originalEdges.filter(e=>e.up||e.morph);
    for(let n=-1;n!==ids.size;){
     n=ids.size;
     for(const e of links)if(ids.has(e.from)&&!hidden.has(e.to)&&links.every(p=>p.to!==e.to||ids.has(p.from)))ids.add(e.to)
    }
    return [...ids]
   }
   function hideTree(id){
    const ids=removed[id]=subtree(id);
    for(const child of ids)hidden.add(child);
    for(const [k,list] of Object.entries(parked)){
     const left=list.filter(x=>!hidden.has(x));delete parked[k];
     if(left.length)parked[left[0]]=left
    }
   }
   if(!layout?.removed)for(const id of [...hidden])hideTree(id);
   function branch(id){
    const result=new Set([id]);
    if(nodes.get(id)?.parentNode!==bands.find(r=>!r.hidden&&r.children.length)&&originalEdges.some(e=>e.to===id))return [...result];
    // Upgrades and forms belong to their parent. Shared dependencies stay in place.
    for(let more=true;more;){
     more=false;
     for(const e of originalEdges){
      if(!result.has(e.from)||result.has(e.to)||absent(e.to))continue;
      const incoming=originalEdges.filter(t=>t.to===e.to);
      const parents=incoming.filter(t=>t.up||t.morph);
      if(!(parents.length?parents:incoming).every(t=>result.has(t.from)))continue;
      result.add(e.to);more=true
     }
    }
    return [...result]
   }
   function commitLayout(){
    focus='';search='';const input=document.querySelector('.mwTools input');if(input)input.value='';
    edit(true)
   }
   function park(id){
    if(absent(id))return;
    parked[id]=branch(id);drawerOpen=true;commitLayout()
   }
   function restore(id,row){
    const key=owner(id);if(!key)return;
    delete parked[key];
    if(row&&row!==original.get(key))moves[key]=row;
    else if(row)delete moves[key];
    commitLayout()
   }
   function exclude(id){
    hideTree(id);commitLayout()
   }
   const visibleBuildings=buildings.filter(b=>!absent(b.id));
   attached.clear();
   for(const b of visibleBuildings)for(const id of [...F(b.id).utra||[],...F(b.id).useu||[]])attached.add(id);
   function edit(place,id,value){
    if(!live())return;
    if(place&&place!==true){if(value)place[id]=value;else delete place[id]}
    const data=records().filter(p=>p.k!==layoutKey);
    if(place&&(extraRows.length||omitted.size||Object.keys(moves).length||Object.keys(pins).length||Object.keys(parked).length||hidden.size||pairs.length||Object.keys(columns).length||arrows.length||muted.size))
     data.push({k:layoutKey,name:'',steps:[],extraRows,rows:moves,units:pins,omitted:[...omitted],parked,hidden:[...hidden],removed,pairs,columns,origin:mid,arrows:arrows.map(({from,to})=>({from,to})),muted:[...muted]});
    position.set(g.k,[scroll.scrollLeft,scroll.scrollTop,width]);
    remember(data,g.k,g.k);R(revision,G(revision)+1)
   }
   // Include units produced here even when filed under a different suffix.
   for(const id of attached)if(!facts.has(id)&&find(id))queue.push(find(id));
   total+=queue.length;
   await Promise.all([worker(),worker(),worker()]);
   if(!live())return;
   for(const id of attached)if(find(id)&&!members.some(x=>x.id===id))members.push(find(id));
   // Read reverse prerequisites after layout so they cannot move any tier.
   const pendingTech=[...new Set(members.flatMap(u=>F(u.id).ures||[]))].filter(id=>!research.has(id)&&find(id,'upgrade'));
   async function loadTech(){
    while(live()&&pendingTech.length){
     const id=pendingTech.shift();
     try{research.set(id,await get(id,'upgrade'))}catch{fails++}
    }
   }
   await Promise.all([loadTech(),loadTech(),loadTech()]);
   if(!live())return;
   const direct=new Set(attached),derived=new Map,manual=new Map;
   for(const b of visibleBuildings){
    const queue=[...F(b.id).utra||[],...F(b.id).useu||[]],seen=new Set(queue),list=[];
    for(const from of queue)for(const c of changes){
     if(c.from!==from||seen.has(c.to)||known.has(c.to)||direct.has(c.to))continue;
     seen.add(c.to);queue.push(c.to);attached.add(c.to);
     const gate=c.gate;
     if(gate&&!research.has(gate))try{research.set(gate,await get(gate,'upgrade'))}catch{fails++}
     if(!live())return;
     const tier=Math.max(0,...needs(research.get(gate)||{}).map(i=>tiers.get(i)||tierOf(i)));
     list.push({...c,gate,tier})
    }
    if(list.length)derived.set(b.id,list)
   }
   const summons=[];
   if(g.k)for(const b of visibleBuildings){
    for(const hero of new Set([...F(b.id).utra||[],...F(b.id).useu||[],...Object.keys(pins).filter(id=>pins[id]===b.id)])){
     if(omittedHere(b.id,hero))continue;
     const f=F(hero);
     for(const ability of new Set([...(f.uhab||[]),...(f.uhab?.length?f.uabi||[]:[])])){
      if(!live())return;
      if(!find(ability,'ability'))continue;
      let spell;
      try{spell=await get(ability,'ability')}catch{fails++;continue}
      const units=spell.spawn.filter((t,i,a)=>!known.has(t.id)&&a.findIndex(v=>v.id===t.id)===i);
      if(!units.length)continue;
      summons.push({host:b.id,hero,ability,units});
      for(const {id} of units){
       attached.add(id);
       if(!members.some(x=>x.id===id))members.push(find(id))
      }
     }
    }
   }
   if(!live())return;
   const nativeAt=(b,id)=>summons.some(s=>s.host===b&&s.units.some(t=>t.id===id))||F(b).utra?.includes(id)||F(b).useu?.includes(id)||derived.get(b)?.some(c=>c.to===id||c.from===id);
   for(const [id,b] of Object.entries(pins))if(!known.has(id)&&known.has(b)&&!absent(b)&&!nativeAt(b,id)){
    manual.set(id,b);attached.add(id)
   }

   root.innerHTML='<div class="mwBanner"><h2></h2><div class="mwLegend"><b>━━▶ Upgrade</b><span>┄┄▶ Requirements</span><span class="mwGold">◆ Research</span></div><div class="mwNote"></div></div><div class="mwBody"><div class="mwScroll" tabindex="0"><div class="mwSize"><div class="mwBoard"></div></div></div><aside class="mwDetails" hidden></aside></div>';
   const $=q=>root.querySelector(q),board=$('.mwBoard'),scroll=$('.mwScroll'),size=$('.mwSize'),info=$('.mwDetails'),note=$('.mwNote');
   $('h2').textContent=g.name;
   const summary=visibleBuildings.length+' buildings · '+g.items.length+' objects'+(fails?' · '+fails+' unavailable objects':'');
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
    let x=lookup(id,kind),b=btn('',()=>{neutralLinks=false;details(id,kind)},'mwLink'+(big?' mwMain':'')+(kind==='upgrade'?' mwGold':''));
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
   // Keep the detail panel and the poster on the same object snapshot.
   let selected=null;
   function relationsFor(id,kind,f){
    const req=new Set(needs(f)),built=new Set(f.ubui||[]),used=new Set(f.upgr||[]);
    const clients=new Set(),places=new Map();
    if(kind==='ability'){
     for(const u of members)if(['uabi','uhab'].some(k=>F(u.id)[k]?.includes(id)))clients.add(u.id);
     for(const u of clients){
      const sites=[];
      for(const b of buildings){
       const data=F(b.id);
       let why=data.utra?.includes(u)?'Training':data.useu?.includes(u)?'Sale':
        derived.get(b.id)?.some(c=>c.to===u)?'Transformation':manual.get(u)===b.id?'Manual link':null;
       if(why)sites.push({b:b.id,why})
      }
      places.set(u,sites)
     }
    }
    const hosts=new Set([...places.values()].flat().map(x=>x.b));
    return {req,built,used,clients,places,hosts}
   }
   // The inspector and every occurrence on the poster share typed object keys.
   const palette={
    'Requirements':['Need','#ffdf45'],'Required by':['Unlock','#ffad54'],'Research unlocked':['Tech','#ffc08c'],
    'Builds':['Built','#61f28b'],'Built by':['Builder','#b3ed63'],
    'Upgrades used':['Used','#ff726e'],'Beneficiaries':['Benefit','#ff89cb'],
    'Ability users':['Client','#d2a0ff'],'Production site':['Host','#5adeff'],
    'Researched at':['Lab','#41e7ed'],'Research':['Science','#ffc568'],
    'Trains':['Train','#82efff'],'Trained by':['Trainer','#68afff'],
    'Upgrades to':['Next','#87d9ff'],'Upgrades from':['Prev','#a3acff'],
    'Units sold':['Sell','#f4bd97'],'Items sold':['Stock','#f2d394'],'Sold by':['Shop','#cca8ff'],
    'Abilities':['Ability','#b3a1ff'],'Hero abilities':['Hero','#e1baff'],'Equivalents':['Equivalent','#becbd8'],
    'Visual associations':['PairRole','#66e4ce'],'Manual link':['Pin','#ff94a0'],
    'Incoming arrow':['Incoming','#f9b9d1'],'Outgoing arrow':['Outgoing','#ff91bc'],
    'Original producer':['Origin','#72c4ff'],'Unlocked forms':['Forms','#c592ff'],
    'Transformation research':['GateTech','#ed9bff'],'Branch research':['PhaseTech','#d4afff'],
    'Transforms into':['MorphTo','#e2a2ff'],'Transforms from':['MorphFrom','#aa99ff'],
    'Transformation ability':['SpellMorph','#e7c2ff'],'Branch':['PhaseRole','#ce99ff']
   };
   function register(name,keys){
    const [cls,color]=palette[name]||palette.Branch;
    for(const key of keys){
     if(!selected.roles.has(key))selected.roles.set(key,new Map());
     selected.roles.get(key).set(cls,{name,color})
    }
    return color
   }
   function paintRelations(){
    for(const n of root.querySelectorAll('.mwLink[data-key]')){
     const roles=selected?.roles.get(n.dataset.key)||new Map();
     for(const c of (n.dataset.marks||'').split(' '))if(c)n.classList.remove(c);
     const classes=[...roles.keys()].map(c=>'mw'+c);
     n.dataset.marks=classes.join(' ');if(classes.length)n.classList.add(...classes);
     const list=[...roles.values()];
     if(roles.has('Benefit')&&!roles.has('Need'))list.unshift(...list.splice(list.indexOf(roles.get('Benefit')),1));
     n.dataset.roles=list.map(v=>v.name).join(' · ');
     if(n.dataset.originalTitle==null)n.dataset.originalTitle=n.title;
     n.title=n.dataset.originalTitle+(list.length?' · '+n.dataset.roles:'');
     n.setAttribute('aria-label',n.title);
     const pic=n.querySelector('.mwPic');
     if(!list.length){n.style.removeProperty('--mark');if(pic)pic.style.removeProperty('box-shadow');continue}
     n.style.setProperty('--mark',list[0].color);
     if(pic)pic.style.boxShadow=list.map(({color},i)=>'0 0 0 '+(3+i*2)+'px '+color).join(',')
    }
   }
   function locate(kind,id){
    const key=kind+':'+id;
    const matches=[...board.querySelectorAll('.mwLink')].filter(n=>n.dataset.key===key);
    const target=matches.find(n=>n.matches('.mwMain,.mwProducts .mwLink,.mwPair .mwLink,.mwAssigned'))||matches[0];
    if(!target){notify('Outside this race’s poster');return}
    target.scrollIntoView({block:'center',inline:'center'});
    target.animate([{filter:'brightness(1.7)'},{filter:'none'}],{duration:700})
   }
   function roleLegend(){
    selected.roles=new Map();
    const line=el('div','mwCodes');
    for(const [ids,name] of [[selected.clients,'Ability users'],[selected.hosts,'Production site']]){
     if(!ids.size)continue;
     const tag=el('span','',name+' · '+ids.size);
     tag.style.setProperty('--mark',register(name,[...ids].map(id=>'unit:'+id)));line.append(tag)
    }
    if(line.children.length)info.append(line)
   }
   function production(){
    if(!selected.places.size)return;
    info.append(el('h4','','Units and production sites'));
    for(const [id,sites] of selected.places){
     info.append(link(id,'unit'));
     for(const {b,why} of sites){
      const show=btn(why+' · '+lookup(b,'unit').name+' ⌖',()=>locate('unit',b),'mwLocate');
      show.title='Center the building and keep the ability selected';info.append(show)
     }
     if(!sites.length)info.append(el('small','mwNoSite',known.has(id)?'Building using this ability':'No known producer in this race'))
    }
   }
   function highlight(id,kind){
    board.classList.toggle('mwNeutral',neutralLinks);
    for(let b of board.querySelectorAll('.mwLink'))b.classList.toggle('mwActive',b.dataset.key===kind+':'+id);
    if(!id){selected=null;paintRelations()}
    const marked=target=>kind==='upgrade'&&phases[branches.get(target)]?.gate===id;
    for(let b of board.querySelectorAll('.mwLink'))b.classList.toggle('mwUnlocked',b.dataset.key.startsWith('unit:')&&marked(b.dataset.key.slice(5)));
    for(let line of board.querySelectorAll('path[data-from]'))line.classList.toggle('mwLit',!neutralLinks&&(kind==='unit'&&(line.dataset.from===id||line.dataset.to===id)||line.dataset.morph==='1'&&marked(line.dataset.to)))
    for(const p of board.querySelectorAll('path.mwLit'))p.parentNode.parentNode.append(p.parentNode);
    updateFilter()
   }
   async function details(id,kind){
    selected=null;paintRelations();let token=++active,x=lookup(id,kind);focus=kind+':'+id;highlight(id,kind);
    info.hidden=false;info.scrollTop=0;info.replaceChildren(btn('×',()=>{info.hidden=true;focus='';highlight('','');active++},'mwClose'),el('h3','',x.name||id),el('p','',id+' '+(x.suffix||'')));
    const portrait=picture(x);portrait.classList.add('mwSelectedIcon');info.querySelector('h3').before(portrait);
    if(!find(id,kind)){info.append(el('p','',id.startsWith('TWN')?'Town Hall tier requirement.':'External or unknown reference.'));return}
    info.append(btn('Open in Objects ↗',()=>open(id,kind),'mwOpen'));
    function section(name,ids,kind){
     if(!ids?.length)return;
     const items=[...new Set(ids)].map(i=>link(i,kind==='tech'?(find(i,'upgrade')?'upgrade':'unit'):kind));
     const h=el('h4','mwRoleTitle',name+' · '+items.length);
     h.style.setProperty('--mark',register(name,items.map(n=>n.dataset.key)));
     info.append(h,...items)
    }
    try{
     let f=await get(id,kind);if(!live()||token!==active)return;
     selected=relationsFor(id,kind,f);roleLegend();section('Requirements',[...selected.req],'tech');production();
     if(kind==='ability')section('Summons',f.spawn.map(t=>t.id),'unit');
     if(kind==='unit'){
      section('Summons',summons.filter(s=>s.hero===id).flatMap(s=>s.units.map(t=>t.id)),'unit');
      section('Summoned by',summons.filter(s=>s.units.some(t=>t.id===id)).map(s=>s.hero),'unit');
      section('Visual associations',paired(id),'unit');
      section('Incoming arrow',arrows.filter(a=>a.to===id).map(a=>a.from),'unit');
      section('Outgoing arrow',arrows.filter(a=>a.from===id).map(a=>a.to),'unit');
      section('Original producer',[...derived].filter(([b,list])=>list.some(c=>c.to===id)).map(([b])=>b),'unit');
      section('Manual link',manual.has(id)?[manual.get(id)]:[...manual].filter(([u,b])=>b===id).map(([u])=>u),'unit');
      section('Unlocked forms',derived.get(id)?.map(c=>c.to),'unit');
      section('Transformation research',[...new Set([...derived.values()].flat().filter(c=>c.to===id&&c.gate).map(c=>c.gate))],'upgrade');
      let branch=phases[branches.get(id)];
      if(branch?.gate)section('Branch research',[branch.gate],'upgrade');
      section('Transforms into',changes.filter(c=>c.from===id).map(c=>c.to),'unit');
      section('Transforms from',changes.filter(c=>c.to===id).map(c=>c.from),'unit');
      section('Transformation ability',changes.filter(c=>c.from===id).map(c=>c.ability),'ability')
     }
     if(kind==='upgrade')for(let step of phases)if(step.gate===id)section('Branch · '+step.group.name,step.group.items.map(x=>x.id),'unit');
     if(kind==='upgrade'||kind==='ability'){
      const morphs=changes.filter(c=>kind==='ability'?c.path.some(s=>s.ability===id):c.gate===id);
      section('Transforms from',morphs.map(c=>c.from),'unit');
      section('Transforms into',morphs.map(c=>c.to),'unit')
     }
     const paths=changes.filter(c=>c.path.length>1&&(kind==='unit'?c.path.some(s=>s.from===id||s.to===id):kind==='ability'?c.path.some(s=>s.ability===id):c.gate===id));
     if(paths.length){
      const log=el('details','');
      log.append(el('summary','','Transformation steps'));
      for(const path of paths)log.append(el('p','',trace(path)));
      info.append(log)
     }
     if(kind==='unit'||kind==='upgrade')section('Research unlocked',[...research].filter(([key,value])=>needs(value).includes(id)).map(([key])=>key),'upgrade');
     const relations=[['uupt','Upgrades to','unit','Upgrades from'],['ubui','Builds','unit','Built by'],['utra','Trains','unit','Trained by'],['ures','Research','upgrade','Researched at'],['useu','Units sold','unit','Sold by'],['usei','Items sold','item','Sold by'],['upgr','Upgrades used','upgrade','Beneficiaries'],['uabi','Abilities','ability','Used by'],['uhab','Hero abilities','ability','Heroes'],['udep','Equivalents','unit','Equivalents']];
     for(let [k,title,type,reverse] of relations){
      section(title,f[k],type);
      if(kind===type&&kind!=='ability')section(reverse,members.filter(x=>F(x.id)[k]?.includes(id)).map(x=>x.id),'unit')
     }
     if(kind==='unit'||kind==='upgrade')section('Required by',members.filter(x=>x.id!==id&&needs(F(x.id)).includes(id)).map(x=>x.id),'unit')
     paintRelations()
    }catch{if(token===active)info.append(el('p','','Object unavailable'))}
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
   for(const x of buildings){
    const n=!g.k&&!rank.get(x.id)&&!linked.has(x.id)?999:rank.get(x.id)||0;if(!rows.has(n))rows.set(n,[]);rows.get(n).push(x)
   }
   board.classList.toggle('mwCompact',compact);
   const gap=46,step=(compact?156:224)+gap;
   function card(x){
    let f=F(x.id),node=el('article','mwCard');nodes.set(x.id,node);
    node.append(link(x.id,'unit',true));
    let external=needs(f).filter(i=>!known.has(i));
    if(external.length)node.append(el('div','mwRequires','Requires '+external.map(i=>lookup(i,find(i,'upgrade')?'upgrade':'unit').name).join(', ')));
    for(let [field,type] of [['utra','unit'],['useu','unit'],['ures','upgrade']]){
     if(!f[field]?.length)continue;
     let list=el('div','mwProducts');
     if(field==='useu')list.append(el('small','','Sale'));
     for(let id of f[field])if(type!=='unit'||!omittedHere(x.id,id))list.append(link(id,type));
     if(list.querySelector('.mwLink'))node.append(list)
    }
    node.dataset.id=x.id;
    node.firstChild.title+=' · Drag to move · Shift + drag to swap columns';
    const forms=(derived.get(x.id)||[]).filter(c=>!omittedHere(x.id,c.from)&&!omittedHere(x.id,c.to));
    if(forms.length){
     node.append(el('div','mwSub','Transformations'));
     const renderGate=(c,step='')=>{
      if(!c.gate)return;
      const tech=link(c.gate,'upgrade'),name=tech.querySelector('.mwName');
      tech.classList.add('mwGate');
      name.textContent=step+name.textContent+(c.tier?' · Tier '+roman[c.tier]:'');
      node.append(tech)
     };
     // Join only unambiguous consecutive steps. Keep branches as independent pairs.
     const next=new Map,previous=new Set;
     for(const c of forms){
      const out=forms.filter(d=>d.from===c.to);
      if(out.length===1&&forms.filter(d=>d.to===c.to).length===1){
       next.set(c,out[0]);previous.add(out[0])
      }
     }
     const chains=[],used=new Set;
     for(const first of forms){
      if(previous.has(first)||!next.has(first))continue;
      const chain=[];
      for(let c=first;c&&!used.has(c);c=next.get(c)){chain.push(c);used.add(c)}
      chains.push(chain)
     }
     for(const chain of chains){
      const pair=el('div','mwPair mwChain');
      if(chain.length>2)pair.classList.add('mwLong');
      pair.title=chain.map(trace).join(' · ');
      pair.append(link(chain[0].from));
      chain.forEach((c,i)=>{
       const arrow=el('span','mwStep',chain.length>2?'↓':'→');
       if(c.gate){
        arrow.title=lookup(c.gate,'upgrade').name;
        arrow.append(el('small','',String(i+1)))
       }
       pair.append(arrow,link(c.to))
      });
      node.append(pair);
      chain.forEach((c,i)=>renderGate(c,(i+1)+' · '))
     }
     const rest=forms.filter(c=>!used.has(c));
     for(const gate of new Set(rest.map(c=>c.gate))){
      const group=rest.filter(c=>c.gate===gate);
      renderGate(group[0]);
      for(const c of group){
       let pair=el('div','mwPair'),a=link(c.from),b=link(c.to);
       pair.title=a.title+' → '+b.title;
       if(c.path.length>1)pair.title+=' · '+trace(c);
       pair.append(a,el('span','','→'),b);
       node.append(pair)
      }
     }
    }
    for(const {host,hero,ability,units} of summons){
     if(host!==x.id)continue;
     const shown=units.filter(t=>!omittedHere(host,t.id));
     if(!shown.length)continue;
     const spell=link(ability,'ability');spell.classList.add('mwGate');
     spell.querySelector('.mwName').textContent=lookup(hero,'unit').name+' · '+lookup(ability,'ability').name;
     node.append(spell);
     const line=el('div','mwPair mwChain mwSummons');
     if(shown.length>3)line.classList.add('mwLong');
     for(const {id,level} of shown){
      if(line.children.length)line.append(el('span','mwStep',shown.length>3?'↓':'→'));
      const unit=link(id);unit.title+=' · Level '+level;
      unit.append(el('small','mwSummonLevel','Lv. '+level));line.append(unit)
     }
     node.append(line)
    }
    const users=[...manual].filter(([id,b])=>b===x.id);
    if(users.length)node.append(el('div','mwSub','Manual links'));
    for(const [id] of users){
     const u=link(id);u.classList.add('mwAssigned');u.title+=' · Drag to a building or the bottom drawer';node.append(u)
    }
    const relatives=paired(x.id).filter(i=>!absent(i));
    if(relatives.length){
     node.append(el('div','mwAssoc','Associated with'));
     for(const i of relatives){const r=link(i);r.classList.add('mwRelative');node.append(r)}
    }
    return node
   }
   // Logical rows never depend on viewport width, text size or zoom.
   const groups7=new Map,original=new Map,slots=new Map;
   const byWeight=x=>(tiers.has(x.id)?200:0)+(linked.has(x.id)?50:0)+edges.filter(e=>e.from===x.id).reduce((s,e)=>s+(e.up?3:1),0)+(F(x.id).utra||[]).filter(id=>F(id).ubui?.length).length*8;
   const preferred=new Map;
   function addRow(k){if(!groups7.has(k))groups7.set(k,[]);return groups7.get(k)}
   for(const row of Object.values(moves)){const k=parseInt(row,10);if(k>=0&&k<=4&&!rows.has(k))rows.set(k,[])}
   for(const [rankId,items] of rows){
    items.sort((a,b)=>byWeight(b)-byWeight(a)||sort(a.name,b.name)||sort(a.id,b.id));
    items.forEach((b,i)=>{
     const home=rankId+':'+(rankId===999?Math.floor(i/8):0);original.set(b.id,home);
     if(absent(b.id))return;

     const saved=!tiers.has(b.id)&&moves[b.id],dest=extraRows.includes(saved)?saved:saved&&rows.has(+saved.split(':')[0])?(saved.startsWith('999:')?saved:saved.split(':')[0]+':0'):home;
     addRow(dest).push(b)
    })
   }
   for(const k of extraRows)addRow(k);
   const order=k=>parseFloat(k)+(Number(k.split(':')[1])||0);
   const ordered=[...groups7.keys()].sort((a,b)=>order(a)-order(b)||sort(a,b));
   const axisForPin=tiers.size>0;
   const pinned=id=>Number.isInteger(columns[id])&&columns[id]>=(axisForPin?-1:0)&&columns[id]<5000;
   const legacyCols=Math.max(3,...ordered.map(k=>groups7.get(k).length),...visibleBuildings.map(x=>pinned(x.id)?columns[x.id]+1:0));
   const axis=tiers.size>0;
   const origin=layout?.origin??Math.floor(legacyCols/2);
   const radius=Math.max(1,...ordered.map(k=>Math.ceil(groups7.get(k).filter(b=>!tiers.has(b.id)).length/2)),...visibleBuildings.map(x=>!tiers.has(x.id)&&pinned(x.id)?Math.abs(columns[x.id]-origin):0));
   const cols=axis?2*radius+1:legacyCols;
   if(axis)for(const id of Object.keys(columns)){
    if(tiers.has(id))delete columns[id];else columns[id]+=radius-origin
   }

   const mid=Math.floor(cols/2);
   function hint(id){
    const from=pairs.find(p=>p[0]===id)?.[1];
    if(!from)return null;
    if(known.has(from))return from;
    const hosts=visibleBuildings.filter(b=>F(b.id).utra?.includes(from)||F(b.id).useu?.includes(from)||pins[from]===b.id);
    const tier=Math.max(0,...(F(from).ureq||[]).map(tierOf));
    return (hosts.find(b=>tier&&tiers.get(b.id)===tier)||hosts.find(b=>rank.get(b.id)===rank.get(id))||hosts[0])?.id
   }
   for(const k of ordered){
    const items=groups7.get(k),row=el('div','mwRow');row.dataset.row=k;
    row.style.columnGap=gap+'px';
    if(!items.length){
     row.title='Drop a building here · Right-click to remove this row';
     row.oncontextmenu=e=>{
      e.preventDefault();e.stopPropagation();
      if(busy)return;
      const dlg=el('dialog','mwPopup');
      root.append(dlg);dlg.onclose=()=>dlg.remove();
      dlg.style.inset='0';dlg.style.margin='auto';dlg.style.height='fit-content';
      dlg.append(btn('Remove empty row',()=>{dlg.close();extraRows.splice(extraRows.indexOf(k),1);commitLayout()},'mwAction'),btn('Cancel',()=>dlg.close(),'mwAction'));
      dlg.showModal()
     }
    }
    const available=Array.from({length:cols},(_,i)=>i);
    const priority=b=>tiers.has(b.id)?0:pinned(b.id)?1:hint(b.id)?2:3;
    items.sort((a,b)=>priority(a)-priority(b));
    for(const x of items){
     const id=x.id,host=hint(id);
     if(axis&&!tiers.has(id)&&available.includes(mid))available.splice(available.indexOf(mid),1);
     if(host)preferred.set(id,host);
     const incoming=edges.filter(e=>e.to===id&&slots.has(e.from));
     const parent=incoming.find(e=>e.up)||incoming.find(e=>e.morph)||incoming[0];
     let want=pinned(id)?columns[id]:tiers.has(id)?mid:slots.get(host)??slots.get(parent?.from)??mid;
     available.sort((a,b)=>Math.abs(a-want)-Math.abs(b-want)||(host?b-a:a-b));
     const slot=available.shift(),n=card(x);
     if(tiers.has(id)){n.classList.add('mwAxis');n.querySelector('.mwMain').title+=' · Fixed center column'}slots.set(id,slot);
     n.style.gridRow='1';row.append(n)
    }
    grid.append(row)
   }
   const bands=[...grid.children];
   // Bounded local search. Compare logical columns, never pixel sizes.
   const levelOf=new Map;
   bands.forEach((row,i)=>{for(const n of row.children)levelOf.set(n.dataset.id,i)});
   const links=edges.filter(e=>!muted.has(signature(e))).concat(arrows);
   for(const [to,from] of preferred)if(!muted.has(signature({from:pairs.find(p=>p[0]===to)?.[1],to,source:true})))links.push({from,to,pair:true});
   const lines=links.filter(e=>slots.has(e.from)&&slots.has(e.to));
   if(slots.size<=65&&lines.length<=100&&cols<=50){
    const paths=lines.map(e=>({a:e.from,b:e.to,i:levelOf.get(e.from),j:levelOf.get(e.to),w:e.up?9:e.pair?7:4}));
    function cost(){
     let sum=0;
     for(const p of paths){
      const x=slots.get(p.a),y=slots.get(p.b);
      sum+=p.w*Math.abs(x-y);
      if(p.i===p.j){
       for(const n of bands[p.i].children){
        const c=slots.get(n.dataset.id);
        if((c-x)*(c-y)<0)sum+=28
       }
      }else{
       if(axis&&(x-mid)*(y-mid)<0)sum+=60;
       if(Math.abs(p.i-p.j)>1){
        for(const q of paths)if(q.i===q.j&&(q.i-p.i)*(q.i-p.j)<0){
         const a=slots.get(q.a),b=slots.get(q.b);
         if((x-a)*(x-b)<0||x===a||x===b)sum+=12
        }
       }
       for(const q of paths)if(q.i===p.i&&q.j===p.j&&(x-slots.get(q.a))*(y-slots.get(q.b))<0)sum+=18
      }
     }
     return sum
    }
    let best=cost();
    for(let pass=0;pass<4;pass++){
     let improved=false;
     for(const row of bands){
      const cells=new Map([...row.children].map(n=>[slots.get(n.dataset.id),n.dataset.id]));
      for(const n of row.children){
       const id=n.dataset.id,src=slots.get(id);
       if(tiers.has(id)||pinned(id))continue;
       let dst=src;
       for(let c=0;c<cols;c++){
        if(c===src||axis&&c===mid)continue;
        const other=cells.get(c);
        if(other&&(pinned(other)||tiers.has(other)))continue;
        slots.set(id,c);if(other)slots.set(other,src);
        const score=cost();
        if(score<best){best=score;dst=c}
        slots.set(id,src);if(other)slots.set(other,c)
       }
       if(dst!==src){
        const other=cells.get(dst);cells.delete(src);
        if(other){slots.set(other,src);cells.set(src,other)}
        slots.set(id,dst);cells.set(dst,id);improved=true
       }
      }
     }
     // A whole aligned branch may need to cross the axis together.
     if(axis&&!improved&&paths.length<70){
      for(let d=1;d<=mid;d++){
       const ids=[...slots.keys()].filter(id=>Math.abs(slots.get(id)-mid)===d);
       if(!ids.length||ids.some(pinned))continue;
       const flip=()=>ids.forEach(id=>slots.set(id,2*mid-slots.get(id)));
       flip();const score=cost();
       if(score<best){best=score;improved=true}else flip()
      }
     }
     if(!improved)break
    }
   }
   // Keep saved coordinates relative to the town hall. Trim only the outer
   // unused tracks, after routing preferences and manual moves have settled.
   const firstCol=slots.size?Math.min(...slots.values()):0;
   const span=slots.size?Math.max(...slots.values())-firstCol+1:1;
   const width=span*step+gap;
   board.style.width=width+'px';
   for(const row of bands)row.style.gridTemplateColumns='repeat('+span+','+(step-gap)+'px)';
   for(const [id,col] of slots)nodes.get(id).style.gridColumn=String(col-firstCol+1);
   // Use a signed offset so dragging at the left edge can insert a column.
   function place(id,row,delta,whole){
    if(tiers.has(id))return;
    const src=slots.get(id);
    let dst=Math.max(-1,Math.min(cols,src+delta));
    if(axis&&dst===mid)dst+=Math.sign(delta)||1;
    if(whole){
     if(!delta)return;
     for(const [other,col] of slots)columns[other]=col===src?dst:col===dst?src:col
    }else{
     if(row.dataset.row===original.get(id))delete moves[id];else moves[id]=row.dataset.row;
     if(delta){
      // Freeze the destination row so an empty cell stays empty after a move.
      if(row===nodes.get(id).parentNode){
       for(const [key,col] of slots)if(!tiers.has(key))columns[key]=col
      }else for(const n of row.children)if(!tiers.has(n.dataset.id))columns[n.dataset.id]=slots.get(n.dataset.id);
      const other=[...row.children].find(n=>slots.get(n.dataset.id)===dst&&n.dataset.id!==id);
      if(other){
       let free=src;
       if([...row.children].some(n=>n.dataset.id!==id&&slots.get(n.dataset.id)===src)){
        const occupied=new Set([...row.children].map(n=>slots.get(n.dataset.id)));
        free=Array.from({length:cols+2},(_,i)=>i-1).filter(c=>!(axis&&c===mid)&&!occupied.has(c)).sort((a,b)=>Math.abs(a-dst)-Math.abs(b-dst))[0]
       }
       columns[other.dataset.id]=free
      }
      columns[id]=dst
     }
    }
    if(!axis&&dst<0)for(const [other,col] of slots)columns[other]=(columns[other]??col)+1;
    commitLayout()
   }
   if(layout)$('.mwBanner').append(btn('Reflow',()=>{
    extraRows.length=0;
    for(const map of [columns,moves])for(const id of Object.keys(map))delete map[id];
    commitLayout()
   },'mwAuto'),btn('Auto layout',()=>edit(null),'mwAuto'));
   edges=edges.filter(e=>nodes.has(e.from)&&nodes.has(e.to));
   const movable='.mwProducts .mwLink[data-key^="unit:"],.mwPair .mwLink,.mwAssigned';
   for(const n of grid.querySelectorAll(movable))if(!known.has(n.dataset.key.slice(5)))n.classList.add('mwMovable');
   const pool=new Map(g.items.filter(x=>!known.has(x.id)&&!attached.has(x.id)&&!intermediate.has(x.id)).map(x=>[x.id,x]));
   const parkedUnits=new Set(),hiddenUnits=new Set();
   for(const [k,mode] of omitted){
    const [host,id]=JSON.parse(k);
    if(mode==='parked')parkedUnits.add(id);
    if(mode==='hidden')hiddenUnits.add(id);
    if(mode==='moved'&&!manual.has(id)&&!attached.has(id)&&find(id))pool.set(id,find(id))
   }
   for(const id of hiddenUnits)pool.delete(id);
   for(const id of parkedUnits)if(find(id))pool.set(id,find(id));
   const free=[...pool.values()];
   const drawer=el('div','mwDock'),extra=el('div','mwExtra'),toggle=btn('',()=>showDrawer(!drawerOpen),'mwHandle');
   const stored=buildings.filter(b=>owner(b.id)),excluded=buildings.filter(b=>hidden.has(b.id));
   const count=stored.length+free.length;
   function showDrawer(open){
    drawerOpen=open;extra.hidden=!open;
    toggle.textContent=open?'▼':'▲';toggle.setAttribute('aria-expanded',String(open));
    toggle.title=(open?'Close':'Open')+' · No producer ('+count+')';
    toggle.setAttribute('aria-label',toggle.title)
   }
   drawer.append(toggle,extra);root.append(drawer);showDrawer(drawerOpen);
   let heading=el('h4','','No producer · '+count);
   heading.append(el('span','','Drop a building here or drag it back to a row.'));
   extra.append(heading);
   for(const x of stored){
    let b=link(x.id);b.classList.add('mwStored');
    const key=owner(x.id),size=parked[key].length;
    b.title+=' · Drag to restore '+(size>1?'the branch':'the building');
    if(size>1)b.append(el('small','',key===x.id?'×'+size:'↳ '+lookup(key,'unit').name));
    extra.append(b)
   }
   for(const x of free)extra.append(link(x.id));
   if(omitted.size){
    const box=el('details','mwHidden mwUnitRestore');
    box.append(el('summary','','Removed or moved units · '+omitted.size));
    for(const [k] of omitted){
     const [host,id]=JSON.parse(k);
     box.append(btn('Restore · '+lookup(id,'unit').name+' ['+id+']'+(host?' dans '+lookup(host,'unit').name+' ['+host+']':''),()=>{
      omitted.delete(k);
      if(host&&!nativeAt(host,id))pins[id]=host;
      commitLayout()
     },'mwAuto'))
    }
    extra.append(box)
   }
   if(excluded.length){
    const box=el('details','mwHidden');box.append(el('summary','','Removed from tree · '+excluded.length));
    for(const x of excluded){
     if(!removed[x.id]&&Object.values(removed).some(ids=>ids.includes(x.id)))continue;
     const ids=removed[x.id]||[x.id];
     box.append(btn('Restore · '+x.name+' ('+x.id+')'+(ids.length>1?' ×'+ids.length:''),()=>{
      ids.forEach(id=>hidden.delete(id));delete removed[x.id];commitLayout()
     },'mwAuto'))
    }
    extra.append(box)
   }
   function checklist(){
    const profile=draft(),dlg=el('dialog','mwPopup mwReview'),entries=new Map;
    const name=id=>(find(id)?.name||find(id,'upgrade')?.name||id)+' ['+id+']';
    function describe(data){
     const result=new Map;
     for(const row of data){
      const layout=row.k.startsWith('@layout:');
      const group=layout?JSON.parse(row.k.slice(8)).filter(Boolean).join(' + '):row.k;
      const add=(type,a,b,text,id,tip='')=>result.set(JSON.stringify([row.k,type,a,b]),{group:group||misc,text,id,tip});
      if(!layout)continue;
      for(const [id,b] of Object.entries(row.units||{}))add('unit',id,b,name(id)+' linked to '+name(b),b,'Check Units Trained (utra) on '+name(b)+' and check for transformations.');
      for(const {from,to} of row.arrows||[])add('arrow',from,to,'Added arrow · '+name(from)+' → '+name(to),to,'Check whether this arrow indicates a requirement, an upgrade or a visual cue.');
     }
     return result
    }
    const before=describe(profile.base),after=describe(records());
    const storage='mw.tech.review.v1.'+profile.path;
    const states=['Review','To do','Done','Ignore'];
    const archived=t=>t==='Done'||t==='Ignore';
    const decisions=new Map();
    const warning=el('p','mwReviewError');
    try{
     for(const [key,value] of JSON.parse(localStorage.getItem(storage)||'[]')){
      if(states.includes(value?.status))decisions.set(key,value)
     }
    }catch{warning.textContent='Could not read local history. Decisions cannot be saved.'}
    for(const [k,v] of after)entries.set(k,{...v,state:before.has(k)?'Saved':'Pending'});
    for(const [k,v] of before)if(!after.has(k))entries.set('-'+k,{...v,state:'Removed since last save',tip:''});
    root.append(dlg);dlg.onclose=()=>dlg.remove();dlg.onkeydown=e=>e.stopPropagation();
    const pending=el('div','mwPending'),history=el('details','mwHistory');
    dlg.append(btn('Close',()=>dlg.close(),'mwClose'),el('h3','','Checklist · All races'),
     el('p','','Decisions are saved locally for this map. The map is unchanged.'),warning,pending,history);
    function refresh(){
     pending.replaceChildren();
     const title=el('summary');
     history.replaceChildren(title);
     function display(k,v,present){
      const record=decisions.get(k),status=record?.status||states[0];
      const box=el('div','mwReviewRow'),choice=el('select');
      const date=record?.time?' · '+new Date(record.time).toLocaleString('en-US'):'';
      box.append(el('small','',v.group+' · '+(present?v.state:'Link no longer in view')+date),el('div','',v.text));
      if(v.tip)box.append(el('p','',v.tip));
      if(present){
       for(const t of states)choice.add(new Option(t,t));
       choice.value=status;
       choice.setAttribute('aria-label',v.text);
       choice.onchange=()=>{
        const next=new Map(decisions);
        if(choice.value===states[0])next.delete(k);
        else next.set(k,{...v,status:choice.value,time:Date.now()});
        try{
         if(warning.textContent)throw Error();
         localStorage.setItem(storage,JSON.stringify([...next]))
        }catch{
         choice.value=status;
         warning.textContent='Could not save locally. Status unchanged.';
         warning.scrollIntoView();return
        }
        if(next.has(k))decisions.set(k,next.get(k));else decisions.delete(k);
        refresh()
       };
       box.append(choice)
      }else box.append(el('strong','',status+' '));
      if(v.id&&find(v.id))box.append(btn('Open in Objects ↗',()=>{dlg.close();open(v.id,'unit')},'mwAuto'));
      (archived(status)?history:pending).append(box)
     }
     for(const [k,v] of entries)if(!archived(decisions.get(k)?.status))display(k,v,true);
     for(const [k,v] of [...decisions].sort((a,b)=>b[1].time-a[1].time)){
      if(archived(v.status))display(k,entries.get(k)||v,entries.has(k))
     }
     if(!pending.children.length)pending.append(el('p','','No manual links to review.'));
     history.hidden=history.children.length===1;
     title.textContent='Completed or ignored tasks · '+(history.children.length-1)
    }
    refresh();
    dlg.showModal()
   }
   $('.mwBanner').append(btn('Checklist',checklist,'mwAuto'));
   function menu(id,x,y,choose=false){
    const obj=lookup(id,'unit'),dlg=el('dialog','mwPopup');
    root.append(dlg);dlg.onclose=()=>dlg.remove();
    dlg.addEventListener('keydown',a=>a.stopPropagation());
    dlg.onclick=a=>{if(a.target===dlg){const r=dlg.getBoundingClientRect();if(a.clientX<r.left||a.clientX>r.right||a.clientY<r.top||a.clientY>r.bottom)dlg.close()}};
    function action(text,fn){return btn(text,()=>{dlg.close();fn()},'mwAction')}
    dlg.append(el('h3','',obj.name+' · '+id));
    const key=owner(id);
    if(['create','remove','restore'].includes(choose)){
     const list=el('div','mwChoices'),input=el('input');
     input.placeholder='Name or ID…';
     const name=i=>lookup(i,'unit').name+' ('+i+')';
     const links=[...edges,...arrows,...anchors].filter(a=>a.from===id||a.to===id||a.source?.closest('.mwCard')?.dataset.id===id);
     const choices=choose==='create'?[...nodes.keys()].filter(to=>to!==id&&!links.some(a=>a.from===id&&a.to===to)).map(to=>({from:id,to,custom:true})):links.filter(a=>muted.has(signature(a))===(choose==='restore'));
     dlg.append(el('h4','',choose==='create'?'New arrow to…':choose==='remove'?'Hide from view':'Show in view'),input,list);
     function refresh(){
      list.replaceChildren();
      for(const a of choices){
       const type=a.custom?'Manual':a.source?'Association':a.up?'Upgrade':a.morph?'Transformation':'Requirements';
       const text=choose==='create'?name(a.to):type+' · '+name(a.from)+' → '+name(a.to);
       if(!norm(text).includes(norm(input.value.trim())))continue;
       const item=action(text,()=>{
        if(choose==='create')arrows.push(a);
        else if(choose==='restore')muted.delete(signature(a));
        else if(a.custom)arrows.splice(arrows.indexOf(a),1);
        else muted.add(signature(a));
        commitLayout()
       });
       item.dataset.to=a.to;item.dataset.from=a.from;list.append(item)
      }
      if(!list.children.length)list.append(el('p','','No arrows available'));
      list.scrollTop=0
     }
     input.oninput=refresh;refresh()
    }else if(choose){

     const input=el('input'),list=el('div','mwChoices');
     input.placeholder='Name or ID…';input.setAttribute('aria-label',input.placeholder);
     const builders=new Set(members.filter(t=>F(t.id).ubui?.includes(id)).map(t=>t.id));
     const skip=new Set([id,...(derived.get(id)||[]).map(c=>c.to),...paired(id),...originalEdges.flatMap(e=>e.from===id?[e.to]:e.to===id?[e.from]:[]),...F(id).utra||[],...F(id).useu||[],...F(id).ubui||[],...[...manual].filter(([u,b])=>b===id).map(([u])=>u)]);
     const candidates=[...new Map([...members,...lists.shown('unit')||[]].map(t=>[t.id,t])).values()].filter(t=>!skip.has(t.id)&&!absent(t.id)&&!F(t.id).utra?.includes(id)&&!F(t.id).useu?.includes(id));
     const score=t=>builders.has(t.id)?0:byId.has(t.id)?1:2;
     candidates.sort((a,b)=>score(a)-score(b)||sort(a.name,b.name));
     function update(){
      list.replaceChildren();let last=-1;
      for(const t of candidates){
       if(!norm([t.name,t.id,t.suffix].join(' ')).includes(norm(input.value.trim())))continue;
       if(last!==score(t)){last=score(t);list.append(el('h4','',['Suggested builder','In this tree','Other units and buildings'][last]))}
       const item=action(t.name+' '+(t.suffix||'')+' · '+t.id,()=>{pairs.push([id,t.id]);if(key)delete parked[key];commitLayout()});
       item.dataset.id=t.id;item.prepend(picture(t));list.append(item)
      }
      if(!list.children.length)list.append(el('p','','No results'));list.scrollTop=0
     }
     input.oninput=update;dlg.append(input,list);update()
    }else{
     if(slots.has(id)){
      const here=slots.get(id),row=levelOf.get(id);
      for(const side of [-1,1])dlg.append(action('Insert empty row '+(side<0?'above':'below'),()=>{
       const at=order(ordered[row]),other=ordered[row+side];
       const value=other==null?at+side*.5:(at+order(other))/2;
       extraRows.push(String(value)+':extra');commitLayout()
      }));
      for(const side of [-1,1]){
       const dir=axis?Math.sign(here-mid)||side:1;
       const start=here+(dir===side?side:0);
       const affected=[...slots].filter(([i,c])=>levelOf.get(i)===row&&!tiers.has(i)&&(c-start)*dir>=0);
       if(!affected.length)continue;
       const shift=amount=>{
        for(const [i,c] of slots)if(!tiers.has(i))columns[i]=c;
        for(const [i,c] of affected)columns[i]+=amount*dir;
        commitLayout()
       };
       const where=side<0?' on the left':' on the right';
       dlg.append(action('Insert empty column'+where,()=>shift(1)));
       const empty=here+side;
       if(empty>=0&&(!axis||empty!==mid)&&![...slots].some(([i,c])=>levelOf.get(i)===row&&c===empty))
        dlg.append(action('Remove gap'+where,()=>shift(-1)))
      }
     }
     dlg.append(action('Associate with…',()=>menu(id,x,y,true)));
     if(!key){
      for(const [text,op] of [['Create arrow','create'],['Remove arrow','remove'],['Restore arrow','restore']]){
       if(op==='restore'&&!muted.size)continue;
       dlg.append(action(text,()=>menu(id,x,y,op)))
      }
     }
     for(const other of paired(id))dlg.append(action('Unlink · '+lookup(other,'unit').name+' ('+other+')',()=>{muted.delete(signature({from:id,to:other,source:true}));muted.delete(signature({from:other,to:id,source:true}));pairs.splice(pairs.findIndex(p=>p.includes(id)&&p.includes(other)),1);commitLayout()}));
     if(key)dlg.append(action(parked[key].length>1?'Restore the branch':'Restore the building',()=>restore(id)));
     else {
      const n=branch(id).length;
      dlg.append(action('Move to No producer'+(n>1?' · '+n+' buildings':''),()=>park(id)))
     }
     const remove=action('Remove from tree',()=>exclude(id));remove.title=subtree(id).map(k=>lookup(k,'unit').name).join(' · ');remove.classList.add('mwRemove');dlg.append(remove)
    }
    dlg.append(action('Close',()=>{}));dlg.showModal();
    const r=dlg.getBoundingClientRect();
    dlg.style.left=Math.max(6,Math.min(x,innerWidth-r.width-8))+'px';
    dlg.style.top=Math.max(6,Math.min(y,innerHeight-r.height-8))+'px'
   }
   function unitMenu(n,x,y){
    const id=n.dataset.key.slice(5),host=n.closest('.mwCard')?.dataset.id;
    const dlg=el('dialog','mwPopup');
    root.append(dlg);dlg.onclose=()=>dlg.remove();dlg.onkeydown=e=>e.stopPropagation();
    const action=(title,fn)=>dlg.append(btn(title,()=>{dlg.close();fn()},'mwAction'));
    dlg.append(el('h3','',lookup(id,'unit').name+' · '+id));
    if(host)dlg.append(el('p','','In '+lookup(host,'unit').name+' ['+host+']'));
    const targets=grouped(lists.shown?.('unit')||[]).filter(t=>t.k);
    const links=records().find(p=>p.k==='@treeLinks')?.links||[];
    const change=(next,key,remove)=>{
     const data=records().filter(p=>p.k!=='@treeLinks').map(p=>{
      if(!remove||!p.k.startsWith('@layout:')||!JSON.parse(p.k.slice(8)).includes(remove))return p;
      const units={...p.units};delete units[id];
      return {...p,units,omitted:(p.omitted||[]).filter(([token])=>JSON.parse(token)[1]!==id)}
     });
     if(next.length)data.push({k:'@treeLinks',name:'',steps:[],links:next});
     remember(data,g.k,key);choice=key;drawerOpen=true;focus=search='';
     const input=document.querySelector('.mwTools input');if(input)input.value='';
     R(revision,G(revision)+1)
    };
    const options=targets.filter(t=>t.k!==g.k&&!t.items.some(u=>u.id===id));
    if(options.length){
     const select=el('select','mwTreeTarget');
     select.setAttribute('aria-label','Destination tree');
     select.append(new Option('Choose a tree…',''),...options.map(t=>new Option(t.name,t.k)));
     dlg.append(select);
     action('Link to this tree',()=>change([...links,[id,select.value]],select.value));
     const apply=dlg.lastChild;apply.disabled=true;select.onchange=()=>apply.disabled=!select.value
    }
    for(const link of links)if(link[0]===id){
     const dest=targets.find(t=>t.k===link[1]||t.phases?.some(p=>p.group.k===link[1]));
     action('Unlink from '+(dest?.name||link[1]),()=>change(links.filter(l=>l!==link),g.k,link[1]))
    }
    if(host&&n.classList.contains('mwRelative')){
     action('Detach from this building',()=>{
      const i=pairs.findIndex(p=>p.includes(id)&&p.includes(host));
      if(i>=0){pairs.splice(i,1);muted.delete(signature({from:id,to:host,source:true}));commitLayout()}
     })
    }else{
     if(host)action('Move to No producer',()=>relocate(id,host,null));
     action('Remove this unit from view',()=>relocate(id,host,false))
    }
    action('Open in Objects ↗',()=>open(id,'unit'));
    action('Close',()=>{});
    dlg.showModal();
    dlg.style.left=Math.max(6,Math.min(x,innerWidth-dlg.offsetWidth-8))+'px';
    dlg.style.top=Math.max(6,Math.min(y,innerHeight-dlg.offsetHeight-8))+'px'
   }
   root.oncontextmenu=e=>{
    const inner=e.target.closest('.mwLink:not(.mwMain):not(.mwStored)');
    if(inner){
     e.preventDefault();e.stopPropagation();
     if(!busy&&inner.dataset.key?.startsWith('unit:')&&inner.closest('.mwCard,.mwExtra')&&!known.has(inner.dataset.key.slice(5)))unitMenu(inner,e.clientX,e.clientY);
     return
    }
    if(e.target.closest('.mwPair,.mwProducts,.mwSub,.mwAssoc')){e.preventDefault();return}
    const b=e.target.closest('.mwCard,.mwStored');if(!b||busy)return;
    e.preventDefault();e.stopPropagation();menu(b.dataset.id||b.dataset.key.slice(5),e.clientX,e.clientY)
   };
   // Route an association from its actual card or a visible occurrence of the unit.
   const anchors=[];
   for(const [to,from] of pairs){
    if(!nodes.has(to)||absent(from))continue;
    const target=nodes.get(to);
    const candidates=nodes.has(from)?[nodes.get(from)]:[...grid.querySelectorAll('.mwProducts .mwLink,.mwPair .mwLink,.mwAssigned')].filter(n=>n.dataset.key==='unit:'+from&&n.closest('.mwCard')!==target);
    const distance=n=>n.closest('.mwCard').dataset.id===preferred.get(to)?-1:Math.abs(bands.indexOf(n.closest('.mwCard').parentNode)-bands.indexOf(target.parentNode));
    const source=candidates.sort((a,b)=>distance(a)-distance(b))[0];
    if(source)anchors.push({from,to,source,target})
   }
   if(anchors.length)$('.mwLegend').append(el('span','mwAssocLegend','┄┄▶ Association'));
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   const colors=['#87d9ff','#dd9657','#ce99ff','#66e4ce','#ff91bc'];svg.innerHTML='<defs>'+colors.map((color,i)=>'<marker id="mwArr'+i+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path fill="'+color+'" d="M0 0L10 5L0 10Z"/></marker>').join('')+'</defs>';
   board.prepend(svg);
   const routes=[...edges,...anchors,...arrows].filter(e=>!muted.has(signature(e))&&nodes.has(e.to)&&(e.source||nodes.has(e.from)));
   if(routes.some(e=>e.custom))$('.mwLegend').append(el('span','mwCustom','━━▶ Manual'));
   const only=btn('Isolate links',()=>{isolate=!isolate;neutralLinks=!isolate;const [kind,id]=focus.split(':');highlight(id,kind)},'mwAuto');
   function updateFilter(){
    board.classList.toggle('mwOnly',isolate&&!!board.querySelector('.mwLit'));
    only.textContent=isolate?'All links':'Isolate links';
    only.setAttribute('aria-pressed',String(isolate))
   }
   only.title='Select an object to isolate its arrows';
   $('.mwLegend').append(only);
   const tracks=new Map(),shafts=new Map(),ports=new Map();
   function reserve(pool,k,x1,x2,margin){
    if(!pool.has(k))pool.set(k,[]);
    const lanes=pool.get(k),lo=Math.min(x1,x2),hi=Math.max(x1,x2);
    let i=lanes.findIndex(lane=>lane.every(([a,b])=>hi+margin<a||lo>b+margin));
    if(i<0){i=lanes.length;lanes.push([])}
    lanes[i].push([lo,hi]);return i
   }
   for(const e of routes){
    e.a=e.source?.closest('.mwCard')||nodes.get(e.from);e.b=nodes.get(e.to);
    e.i=bands.indexOf(e.a.parentNode);e.j=bands.indexOf(e.b.parentNode);
    e.c=slots.get(e.a.dataset.id);e.d=slots.get(e.to);
    e.side=e.c<=e.d?1:-1;
    e.unit=e.source&&e.source!==e.a;
    e.direct=e.i===e.j&&![...bands[e.i].children].some(n=>{
     const x=slots.get(n.dataset.id);return (x-e.c)*(x-e.d)<0
    });
    // A same-row detour can go below instead of cutting through incoming links.
    if(!e.direct&&!e.unit&&e.i===e.j){
     const traffic=dir=>{
      let n=0;
      for(const t of routes){
       if(t===e)continue;
       for(const [a,b] of [[t.from,t.to],[t.to,t.from]]){
        if(levelOf.get(a)!==e.i||(levelOf.get(b)-e.i)*dir<=0)continue;
        const x=slots.get(a);
        if((x-e.c)*(x-e.d)<0)n+=2;
        else if(x===e.c||x===e.d)n++
       }
      }
      return n
     };
     e.below=traffic(1)<traffic(-1)
    }
    e.down=e.j>e.i||!!e.below;
    e.start=e.down?e.i+1:e.i;e.finish=e.down?e.j:e.j+1;
    if(e.i===e.j)e.finish=e.start;
    if(!e.direct){
     for(const key of [e.from+'/out',e.to+'/in']){
      if(!ports.has(key))ports.set(key,[]);
      ports.get(key).push(e)
     }
     // A free endpoint column can carry the full vertical run.
     if(!e.unit&&e.start!==e.finish&&e.c!==e.d){
      const between=bands.slice(Math.min(e.i,e.j)+1,Math.max(e.i,e.j));
      const clear=c=>!routes.some(t=>{
       const a=levelOf.get(t.from),b=levelOf.get(t.to);
       return a===b&&a>Math.min(e.i,e.j)&&a<Math.max(e.i,e.j)&&(slots.get(t.from)-c)*(slots.get(t.to)-c)<0
      })&&between.every(row=>![...row.children].some(n=>slots.get(n.dataset.id)===c));
      const free=c=>clear(c)&&!routes.some(t=>t!==e&&slots.get(t.from)===c&&slots.get(t.to)===c&&
        Math.max(Math.min(levelOf.get(t.from),levelOf.get(t.to)),Math.min(e.i,e.j))<Math.min(Math.max(levelOf.get(t.from),levelOf.get(t.to)),Math.max(e.i,e.j)));
      if(free(e.d))e.finish=e.start;
      else if(free(e.c))e.start=e.finish;
      else {e.clearSource=clear(e.c);e.clearTarget=clear(e.d)}
     }
     if(e.start!==e.finish||e.unit){
      e.channel=e.c+e.side*.5;

     }
    }
   }
   const axes=new Set();
   for(const e of [...routes].sort((a,b)=>Number(!!b.up)-Number(!!a.up))){
    if(e.unit||e.c!==e.d||e.i===e.j)continue;
    if(bands.slice(Math.min(e.i,e.j)+1,Math.max(e.i,e.j)).some(row=>[...row.children].some(n=>slots.get(n.dataset.id)===e.c)))continue;
    const a=e.from+'/out',b=e.to+'/in';
    if(axes.has(a)||axes.has(b))continue;
    axes.add(a);axes.add(b);e.straight=true
   }
   // Compare corridors through the intervening levels before allocating ports.
   for(const e of routes){
    if(e.channel==null||e.straight)continue;
    if(!e.unit&&e.start!==e.finish){
     const lo=Math.min(e.i,e.j),hi=Math.max(e.i,e.j);
     const inside=(x,a,b)=>(x-a)*(x-b)<0;
     const score=c=>{
      let value=Math.abs(c-e.c)+Math.abs(c-e.d)+.01*Math.abs(c-e.c);
      if(shafts.get(c)?.some(lane=>lane.some(([a,b])=>hi>=a&&lo<=b)))value+=12;
      for(const t of routes){
       if(t===e)continue;
       if(t.direct&&t.i>lo&&t.i<hi&&inside(c,t.c,t.d))value+=100;
       if(t.straight){
        const top=Math.min(t.i,t.j),bottom=Math.max(t.i,t.j);
        if(top<e.start&&bottom>=e.start&&inside(t.c,e.c,c))value+=100;
        if(top<e.finish&&bottom>=e.finish&&inside(t.c,c,e.d))value+=100
       }
      }
      return value
     };
     let best=score(e.channel);
     for(let c=Math.min(e.c,e.d)-.5;c<=Math.max(e.c,e.d)+.5;c++){
      const cost=score(c);
      if(cost<best){best=cost;e.channel=c}
     }
     e.side=Math.sign(e.channel-e.c)
    }
    e.rail=reserve(shafts,e.channel,e.i,e.j,0)
   }
   // A track is a horizontal segment in a gap. Each end either enters
   // from above or from below. Order segments before assigning heights.
   const gaps=new Map();
   function segment(e,key,k,x,y,topX,topY){
    if(!gaps.has(k))gaps.set(k,[]);
    const lo=Math.min(x,y),hi=Math.max(x,y);
    gaps.get(k).push({e,key,lo,hi,x,y,topX,topY})
   }
   for(const e of routes){
    if(e.direct)continue;
    e.exit=port(e,e.from+'/out');e.entry=port(e,e.to+'/in');
    // A centered evolution leaves a parallel lane for a prerequisite
    // starting at a separate port on the same building (or ending there).
    if(!e.unit&&!e.straight&&e.start!==e.finish&&e.c!==e.d){
     const dir=Math.sign(e.d-e.c);
     if(e.clearSource&&e.exit*dir>=10&&routes.some(t=>t.straight&&t.from===e.from&&t.down===e.down)){
      e.start=e.finish;e.parallel=true
     }else if(e.clearTarget&&-e.entry*dir>=10&&routes.some(t=>t.straight&&t.to===e.to&&t.down===e.down)){
      e.finish=e.start;e.parallel=true
     }
    }
    const count=shafts.get(e.channel)?.length||1;
    e.shift=((e.rail||0)-(count-1)/2)*Math.min(15,(gap-12)/count);
    const x=e.c*step+e.exit,y=e.d*step+e.entry;
    const rail=e.channel*step+e.shift;
    if(e.straight){e.last=0;continue}
    const split=e.start!==e.finish&&!e.unit;
    if(split)segment(e,'first',e.start,x,rail,e.down,!e.down);
    segment(e,'last',e.finish,e.channel==null||e.parallel?x:rail,y,e.down,e.below||(!e.down&&e.i!==e.j))
   }
   // Number of intersections if a is placed above b. Count both the
   // downward legs of a through b and the upward legs of b through a.
   function costs(a,b){
    const hits=(x,s)=>x>=s.lo-5&&x<=s.hi+5?1:0;
    return (!a.topX?hits(a.x,b):0)+(!a.topY?hits(a.y,b):0)+
           (b.topX?hits(b.x,a):0)+(b.topY?hits(b.y,a):0)
   }
   for(const [k,list] of gaps){
    const ordered=[];
    list.sort((a,b)=>a.lo-b.lo||a.hi-b.hi||signature(a.e).localeCompare(signature(b.e)));
    function insert(s,at){
     let best=at,score=0,min=0;
     for(let i=at-1;i>=0;i--){
      const t=ordered[i];score+=costs(s,t)-costs(t,s);
      if(score<min){min=score;best=i}
     }
     score=0;
     for(let i=at;i<ordered.length;i++){
      const t=ordered[i];score+=costs(t,s)-costs(s,t);
      if(score<min){min=score;best=i+1}
     }
     ordered.splice(best,0,s);return best!==at
    }
    for(const s of list)insert(s,ordered.length);
    for(let pass=0;pass<3;pass++){
     let changed=false;
     for(const s of list){
      const at=ordered.indexOf(s);ordered.splice(at,1);
      if(insert(s,at))changed=true
     }
     if(!changed)break
    }
    // Disjoint spans share a track. Keep the chosen order for overlaps.
    const lanes=[];
    for(const s of ordered){
     let i=lanes.length;
     while(i&&lanes[i-1].every(t=>s.hi+10<t.lo||s.lo>t.hi+10))i--;
     (lanes[i]??=[]).push(s);s.e[s.key]=i
    }
    tracks.set(k,lanes)
   }
   function space(k){return Math.max(70,50+(tracks.get(k)?.length||0)*13)}
   grid.style.gap='0';
   bands.forEach((r,i)=>{if(i)r.style.marginTop=space(i)+'px'});
   board.style.paddingTop=space(0)+'px';board.style.paddingBottom=space(bands.length)+'px';
   function port(e,key){
    const out=key.endsWith('/out');
    const onTop=(t,start)=>start?!t.down:!t.below&&(t.down||t.i===t.j);
    const peers=ports.get(key).filter(t=>onTop(t,out)===onTop(e,out));
    const opposite=ports.get((out?e.from:e.to)+(out?'/in':'/out'))||[];
    const shared=opposite.filter(t=>onTop(t,!out)===onTop(e,out));
    if(shared.length){
     const all=[...peers,...shared],node=out?e.from:e.to;
     const aim=t=>t.channel??(node===t.from?t.d:t.c);
     all.sort((a,b)=>aim(a)-aim(b)||signature(a).localeCompare(signature(b)));
     const center=all.findIndex(t=>t.straight),base=center<0?(all.length-1)/2:center;
     return (all.indexOf(e)-base)*Math.min(23,60/Math.max(1,base,all.length-1-base))
    }
    // The first and last bend determine the order, even when the final
    // building lies farther away than the chosen corridor.
    const facing=t=>t.channel??(out?t.d:t.c);
    peers.sort((a,b)=>facing(a)-facing(b)||(out?a.d-b.d:a.c-b.c));
    // Reserve the same centre port at both ends of a clear vertical link.
    const trunk=t=>t.straight;
    if(trunk(e))return 0;
    if(peers.some(trunk)){
     const offset=t=>facing(t)-(out?t.c:t.d);
     const side=offset(e)<0?-1:1;
     const same=peers.filter(t=>!trunk(t)&&(offset(t)<0?-1:1)===side);
     return side*(side<0?same.length-same.indexOf(e):same.indexOf(e)+1)*Math.min(23,60/same.length)
    }
    return (peers.indexOf(e)-(peers.length-1)/2)*Math.min(23,124/Math.max(1,peers.length-1))
   }
   function draw(){
    svg.querySelectorAll('g').forEach(p=>p.remove());
    const rect=n=>({x:n.offsetLeft+(n._dx||0),y:n.offsetTop+(n._dy||0),w:n.offsetWidth,h:n.offsetHeight});
    const lane=(k,i)=> (bands[k]?.offsetTop??board.offsetHeight)-space(k)/2+(i-((tracks.get(k)?.length||1)-1)/2)*13;
    const heights=new Map();
    for(const t of routes)if(t.direct&&!t.unit){
     heights.set(t.i,Math.min(heights.get(t.i)??Infinity,t.a.offsetHeight,t.b.offsetHeight))
    }
    for(const e of routes){
     const a=rect(e.a),b=rect(e.b),right=e.side===1;
     const sx=a.x+(right?a.w:0),sy=a.y+(e.unit?(e.source.getBoundingClientRect().top-e.a.getBoundingClientRect().top)*100/zoom+e.source.offsetHeight/2:(e.direct?heights.get(e.i):a.h)/2);
     let d;
     if(e.direct){
      const tx=b.x+(right?0:b.w),ty=b.y+Math.max(20,Math.min(b.h-20,sy-b.y));
      const startY=e.unit?sy:ty;
      d='M'+sx+' '+startY+(startY===ty?'':' H'+((sx+tx)/2)+' V'+ty)+' H'+tx
     }else{
      const x=a.x+a.w/2+e.exit,u=b.x+b.w/2+e.entry;
      const v=b.y+(!e.below&&(e.down||e.i===e.j)?0:b.h),y=a.y+(e.down?a.h:0);
      const h=lane(e.finish,e.last);
      const rail=a.x+a.w/2+(e.channel-e.c)*step+e.shift;
      d=e.unit?'M'+sx+' '+sy+' H'+rail:'M'+x+' '+y;
      if(e.first!=null)d+=' V'+lane(e.start,e.first)+' H'+rail;
      if(e.straight&&Math.abs(x-u)<1)d='M'+x+' '+y+' V'+v;else d+=' V'+h+' H'+u+' V'+v
     }
     const type=e.custom?4:e.source?3:e.morph?2:e.up?0:1;
     const group=document.createElementNS(svg.namespaceURI,'g'),path=document.createElementNS(svg.namespaceURI,'path');
     path.setAttribute('d',d);
     const border=path.cloneNode();border.setAttribute('stroke','#0d141e');border.setAttribute('stroke-width','8');border.classList.add('mwUnder');
     path.dataset.from=e.from;path.dataset.to=e.to;
     if(e.source)path.dataset.association='1';if(e.morph)path.dataset.morph='1';if(e.custom)path.dataset.custom='1';
     path.style.setProperty('--line',colors[type]);path.setAttribute('stroke',colors[type]);path.setAttribute('stroke-width',e.up?'3.2':'2.6');
     if(type===1||type===3)path.setAttribute('stroke-dasharray',type===1?'7 4':'3 4');
     path.setAttribute('marker-end','url(#mwArr'+type+')');group.append(border,path);svg.append(group)
    }
    if(focus)highlight(...focus.split(':').reverse())
   }
   board.ondragstart=drawer.ondragstart=e=>e.preventDefault();
   let busy=false;
   board.onpointerdown=drawer.onpointerdown=e=>{
    const handle=e.target.closest('.mwMain,.mwMovable,.mwExtra .mwLink');
    if(!handle||busy||e.button!==0||!e.isPrimary)return;
    const card=handle.matches('.mwMain')?handle.closest('.mwCard'):null,id=handle.dataset.key.slice(5);
    if(card&&tiers.has(id))return;
    const returning=handle.matches(".mwStored");
    let x=e.clientX,y=e.clientY,target,ghost,frame,drag=false,done=false;
    const sy=scroll.scrollTop,sx=scroll.scrollLeft;
    busy=true;handle.setPointerCapture(e.pointerId);
    function paint(){
     const box=scroll.getBoundingClientRect();
     const inside=x>=box.left&&x<box.right&&y>=box.top&&y<box.bottom;
     target?.classList.remove('mwDrop');target=null;
     const dock=drawer.getBoundingClientRect();
     if(!returning&&((y>=dock.top&&y<=dock.bottom&&x>=dock.left&&x<=dock.right)||toggle.contains(document.elementFromPoint(x,y)))){
      target=drawer
     }else if(inside){
      if(y<box.top+65)scroll.scrollTop-=14;
      else if(y>box.bottom-65)scroll.scrollTop+=14;
      if(card||!returning){
       if(x<box.left+50)scroll.scrollLeft-=12;
       else if(x>box.right-50)scroll.scrollLeft+=12;
      }
      if(!card&&!returning){
       target=document.elementFromPoint(x,y)?.closest('.mwCard,.mwExtra');
       if(!board.contains(target))target=null
      }else{
       let dist=Infinity;
       for(const row of bands){
        if(row.hidden)continue;
        const r=row.getBoundingClientRect(),d=Math.max(r.top-y,y-r.bottom,0);
        if(d<dist&&d<55){dist=d;target=row}
       }
      }
     }
     if(inside&&returning&&!target)target=scroll;
     target?.classList.add('mwDrop');
     if(card){
      const dy=(y-e.clientY+scroll.scrollTop-sy)*100/zoom;
      const dx=(x-e.clientX+scroll.scrollLeft-sx)*100/zoom;
      if(card._dy===dy&&card._dx===dx)return;
      card._dx=dx;
      card._dy=dy;
      card.style.transform='translate('+dx+'px,'+dy+'px)';draw()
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
     if(!drag&&(Math.hypot(x-e.clientX,y-e.clientY))>=5){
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
      const delta=Math.round((card._dx||0)/step);card.style.transform='';card._dy=0;card._dx=0;card.classList.remove('mwDragging');draw();if(focus)highlight(...focus.split(':').reverse());
      if(apply&&target===drawer)park(id);
      else if(apply&&target&&(target!==card.parentNode||delta))place(id,target,delta,e.shiftKey)
     }else if(returning){if(apply&&target)restore(id,target.dataset.row)}
     else if(apply&&target){
      const host=handle.closest('.mwCard')?.dataset.id;
      if(host||target!==drawer)relocate(id,host,target===drawer?null:target.dataset.id)
     }
    }
    window.addEventListener('keydown',escape,true);
    handle.onpointermove=move;handle.onpointerup=handle.onpointercancel=handle.onlostpointercapture=end
   };
   scroll.addEventListener('wheel',e=>{
    if(!e.ctrlKey)return;
    e.preventDefault();e.stopPropagation();
    if(busy||pan||!e.deltaY)return;
    const before=board.getBoundingClientRect(),old=zoom;
    resizeTree(zoom-10*Math.sign(e.deltaY));
    const after=board.getBoundingClientRect();
    scroll.scrollBy(after.left-e.clientX+(e.clientX-before.left)*zoom/old,after.top-e.clientY+(e.clientY-before.top)*zoom/old)
   },{passive:false,capture:true});
   let pan=null;
   scroll.addEventListener('pointerdown',e=>{
    if(!e.ctrlKey||e.button!==0||!e.isPrimary||busy)return;
    e.preventDefault();e.stopPropagation();
    pan={id:e.pointerId,x:e.clientX+scroll.scrollLeft,y:e.clientY+scroll.scrollTop};
    scroll.setPointerCapture(e.pointerId);scroll.classList.add('mwPanning')
   },true);
   scroll.onpointermove=e=>{
    if(pan?.id===e.pointerId)scroll.scrollTo(pan.x-e.clientX,pan.y-e.clientY)
   };
   scroll.onpointerup=scroll.onpointercancel=scroll.onlostpointercapture=e=>{
    if(pan?.id===e.pointerId){pan=null;scroll.classList.remove('mwPanning')}
   };
   // Render a detached copy at the logical board size, independent of the viewport.
   async function poster(){
    if(!live()||busy)return;
    const dlg=el('dialog','mwPopup mwPrint'),status=el('p','','Preparing poster…');
    const close=btn('Close',()=>dlg.close(),'mwAuto');
    let url;
    dlg.append(status,close);root.append(dlg);dlg.showModal();
    dlg.onclose=()=>{if(url)URL.revokeObjectURL(url);dlg.remove()};
    const paper=el('section','mwPage mwPaper');
    try{
     await document.fonts.ready;
     if(!live()||!dlg.open)return;
     const w=Math.max(1100,board.offsetWidth+64);
     paper.style.width=w+'px';paper.style.fontSize=getComputedStyle(root).fontSize;
     const head=$('.mwBanner').cloneNode(true);
     head.querySelectorAll('button').forEach(n=>n.remove());
     head.querySelector('.mwNote').textContent=summary;
     paper.append(head);
     if($('.mwFlow'))paper.append($('.mwFlow').cloneNode(true));
     const copy=board.cloneNode(true);
     copy.classList.remove('mwOnly');copy.style.transform='none';

     paper.append(copy);
     paper.querySelectorAll('.mwLink,path').forEach(n=>{
      n.classList.remove('mwLit','mwHit','mwActive','mwUnlocked',...(n.dataset.marks||'').split(' ').filter(Boolean));
      delete n.dataset.roles;n.style.removeProperty('--mark');
      n.querySelector('.mwPic')?.style.removeProperty('box-shadow')
     });
     // Keep the live page and its marker references intact.
     copy.querySelectorAll('marker').forEach(m=>m.id='print'+m.id);
     copy.querySelectorAll('[marker-end]').forEach(p=>p.setAttribute('marker-end',p.getAttribute('marker-end').replace('#mwArr','#printmwArr')));
     document.body.append(paper);
     const h=paper.offsetHeight;
     // Preserve the measured row positions even when system font metrics vary.
     const rows=[...copy.querySelectorAll('.mwRow')].map(n=>[n,n.getBoundingClientRect().height]);
     for(const [n,height] of rows)n.style.height=height+'px';
     const factor=Math.min(2,12000/Math.max(w,h),Math.sqrt(24000000/(w*h)));
     const W=Math.floor(w*factor),Hgt=Math.floor(h*factor);
     if(!W||!Hgt)throw Error('Image dimensions are too large');
     const cache=new Map();
     let missing=0;
     async function embed(src){
      if(src.startsWith('data:'))return src;
      const r=await fetch(src);
      if(!r.ok)throw Error('Icon unavailable');
      const blob=await r.blob();
      return new Promise((ok,fail)=>{
       const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(blob)
      })
     }
     await Promise.all([...paper.querySelectorAll('img')].map(async img=>{
      const src=img.src;
      if(!cache.has(src))cache.set(src,embed(src));
      try{img.src=await cache.get(src);await img.decode()}catch{missing++;img.remove()}
     }));
     if(!dlg.open||!live())return;
     const style=el('style');
     const css=[...document.querySelectorAll('head style')].find(s=>s.textContent.includes('.mwBoard{'));
     if(!css)throw Error('Tech Tree styles not found');
     const reset=getComputedStyle(board).boxSizing==='border-box'?'*,*:before,*:after{box-sizing:border-box;border:0 solid;margin:0;padding:0}button{font:inherit}':'';
     style.textContent=reset+css.textContent+
      '.mwPaper{position:relative!important;left:0!important;top:0!important;margin:0!important;visibility:visible!important}';
     paper.remove();paper.prepend(style);
     const source='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+Hgt+'" viewBox="0 0 '+w+' '+h+'"><foreignObject width="100%" height="100%">'+new XMLSerializer().serializeToString(paper)+'</foreignObject></svg>';
     const image=new Image();
     image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(source);
     await image.decode();
     const canvas=el('canvas');canvas.width=W;canvas.height=Hgt;
     const ctx=canvas.getContext('2d');ctx.fillStyle='#0b1017';ctx.fillRect(0,0,W,Hgt);ctx.drawImage(image,0,0);
     const blob=await new Promise(ok=>canvas.toBlob(ok,'image/png'));
     canvas.width=canvas.height=1;
     if(!blob)throw Error('Not enough memory');
     if(!dlg.open||!live())return;
     const link=el('a','mwAuto','Save PNG'),preview=el('img');
     url=URL.createObjectURL(blob);preview.src=link.href=url;
     link.download='TechTree-'+g.name.replace(/[^\p{L}\p{N} _-]/gu,'_')+(compact?'-poster':'-detail')+'.png';
     status.textContent=W+' × '+Hgt+' px'+(missing?' · '+missing+' unavailable icon(s)':'');
     dlg.prepend(preview);close.before(link);link.focus()
    }catch(err){status.textContent='Export failed · '+err.message}
    finally{paper.remove()}
   }
   $('.mwBanner').append(btn('Export PNG',poster,'mwAuto'));
   function scale(){let z=zoom/100;board.style.transform='scale('+z+')';size.style.width=width*z+'px';size.style.height=board.offsetHeight*z+'px'}
   function searchFor(next){
    const text=norm(search.trim()),matches=[];
    for(let b of root.querySelectorAll('.mwBoard .mwLink,.mwExtra .mwLink')){
     const match=text&&b.dataset.search.includes(text);b.classList.toggle('mwHit',!!match);if(match)matches.push(b)
    }
    hit=next?(hit+1)%Math.max(matches.length,1):0;
    note.textContent=text?(matches.length?hit+1+' / '+matches.length:'No results'):summary;
    if(matches[hit]?.closest('.mwExtra'))showDrawer(true);
    matches[hit]?.scrollIntoView({block:'center',inline:'center'})
   }
   draw();scale();const rememberPosition=()=>{
    if(live()&&scroll.isConnected)position.set(g.k,[scroll.scrollLeft,scroll.scrollTop,width])
   };
   view={scale,find:searchFor,rememberPosition};
   let [left,y,oldWidth=width]=position.get(g.k)||[Math.max(0,(width*zoom/100-scroll.clientWidth)/2),0];scroll.scrollTo(left+(width-oldWidth)*zoom/200,y);
   scroll.onscroll=rememberPosition;
   if(search)searchFor(false);
   if(focus){let [kind,id]=focus.split(':');details(id,kind)}
   root.onkeydown=e=>{if(e.target.closest('.mwPopup'))return;if(e.key==='Escape'&&!info.hidden){e.stopPropagation();info.querySelector('button').click()}};
   document.fonts.ready.then(()=>{if(live()){draw();scale();if(focus){let [kind,id]=focus.split(':');highlight(id,kind)}}})
  }
  context={grouped,find:id=>lists.find('unit',id),units:()=>lists.shown('unit'),problem:()=>lists.problem('unit'),key:()=>JSON.stringify([stamp(),profileKey(),G(revision),lists.of('unit')?.length,lists.shown('unit')?.length])};
  return {page:{id:'showTechTree',name:'Tech Tree',short:'Tech Tree',icon:treeIcon,toolbar:pi(top,{}),stage:pi(stage,{})},commands:[]}
 }
 function treeIcon(anchor){let icon=el('span','mwBranch');icon.innerHTML='<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 5V9M3 13V9H15V13M9 9V13"/><path d="M7 1H11V5H7ZM1 13H5V17H1ZM7 13H11V17H7ZM13 13H17V17H13Z"/></svg>';mount(anchor,icon)}
 return {rows,keys,lines,switcher,subject}
})();
