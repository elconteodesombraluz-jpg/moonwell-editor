const MWObject=(()=>{
 const refs={TALT:'Any Altar',HERO:'Any Hero',TSTR:'Any Structure',TUNT:'Any Unit',TUPG:'Any Upgrade'};
 for(let i=1;i<=9;i++)refs['TWN'+i]='Any Tier '+i+' Hall';
 const label=id=>Object.hasOwn(refs,id)?refs[id]:'';
 const equivalent=(field,id)=>/^(?:[uag]req|urq[1-9]|udep|ireq|breq)$/.test(field.id)||field.meta==='techList'?label(id):'';
 function sequence(names,properties){
  const words=s=>String(s??'').toLowerCase().match(/[a-z]+/g)||[];
  const required=[...new Set(words(properties))].filter(w=>w!=='stand');
  if(!required.length)return KD(names,'stand');
  let chosen=-1,score=Infinity;
  names.forEach((name,index)=>{
   const tokens=words(name);
   if(!tokens.includes('stand')||!required.every(w=>tokens.includes(w)))return;
   const cost=tokens.length+(tokens[0]==='stand'?0:10);
   if(cost<score){score=cost;chosen=index}
  });
  return chosen===-1?KD(names,'stand'):chosen
 }
 const norm=s=>String(s||'').trim().toLowerCase();
 function picker(lists,field,selected){
  if(!equivalent(field,'TWN1'))return lists;
  return {
   find:(...args)=>lists.find(...args),problem:k=>lists.problem(k),
   search(kinds,text,max,others=[]){
    const query=norm(text),extra=[];
    for(const [id,name] of Object.entries(refs)){
     if(selected.includes(id)||kinds.some(k=>lists.find(k,id)))continue;
     if(!norm(id+' '+name).includes(query))continue;
     extra.push({kind:'unit',entry:{id,name,suffix:'',baseId:null,icon:'',path:['Equivalents']}})
    }
    const real=lists.search(kinds,text,max,others);
    return [...real.filter(x=>x.entry.id===text.trim()),...extra,...real.filter(x=>x.entry.id!==text.trim())].slice(0,max)
   }
  }
 }
 const guide='https://docs.google.com/document/d/1z17FTnhyfVL87tJgLmwWks3Low6TuQ0tjfKHXBELWpo/edit?tab=t.0#heading=h.i8q9io5v0ghy';
 const notes={
  AOww:{'Targets Allowed':'Bladestorm filters damage by target. Changing Enemy to Ally can affect nearby allies, but the caster remains excluded.', 'Damage Per Second':'Negative damage heals eligible targets. Test against a wounded unit so the change is visible.'},
  ANcl:{'Base Order ID':'Give each Channel spell on the same caster a distinct base order. Changing its hotkey alone will not separate the orders.', 'Target Type':'Match the target mode to your trigger. A point order supplies a location, while a unit order supplies a target unit.'},
  AInv:{'Item Capacity':'The standard inventory has six slots. Test power-ups separately, even at zero capacity.'},
  AEim:{'Damage per Interval':'A negative amount can heal eligible units without triggers. Try -35 per tick on a wounded ally. Check Targets Allowed before testing, or you may heal enemies too.', 'Targets Allowed':'For a healing aura, include friendly units and exclude enemies. Keep the appropriate ground or air filters. Test with a wounded ally and an enemy inside the radius.', 'Duration - Normal':'This controls the interval between ticks. At one second, -35 damage gives a nominal 35 healing per second. At two seconds, the same amount is applied half as often.', 'Mana Drained per Second':'Negative drain can restore mana while Immolation is active. The activation cost remains separate.'}
 };
 const morph={'New Unit Type':'This is the replacement form. Check its own abilities and upgrades before tracing the next transformation.',Requirements:'These requirements gate this transformation. For chained changes, inspect each replacement form separately.'};
 for(const id of ['Sca1','Sca2','Sca3','Sca4','Sca5','Sca6','Srtt','Sbsk'])notes[id]=morph;
 const ids=o=>[o.id,o.baseId,...(o.chain||[]).map(x=>x.id).reverse()].filter(Boolean);
 // Infer the mechanics from ability-specific fields. Shared stats alone never identify a spell.
 const signatures=new Map([
  ['eim1','AEim'],['eim2','AEim'],['eim3','AEim'],
  ['oww1','AOww'],['oww2','AOww'],['ncl2','ANcl'],['ncl6','ANcl'],
  ['inv1','AInv'],['cha1','Sca1']
 ]);
 const fieldId=f=>norm(f?.id||f?.items?.find(item=>item?.id)?.id);
 function family(o,f){
  const found=new Set();
  for(const field of [f,...(o.fields||[])]){
   const key=signatures.get(fieldId(field));
   if(key)found.add(key)
  }
  if(found.size===1)return found.values().next().value;
  return ids(o).find(id=>Object.hasOwn(notes,id))
 }
 const tips=(o,f)=>notes[family(o,f)]||{};

 // A single item and a multi-level row share the same Warcraft field ID.
 const fields=new Map([
  ['atar','Targets Allowed'],['adur','Duration - Normal'],['oww1','Damage Per Second'],
  ['ncl6','Base Order ID'],['ncl2','Target Type'],
  ['inv1','Item Capacity'],['eim1','Damage per Interval'],['eim2','Mana Drained per Second'],
  ['cha1','New Unit Type'],['areq','Requirements']
 ]);
 function match(o,f){
  if(!f)return;
  const code=fieldId(f);
  const title=fields.get(code);
  const entries=Object.entries(tips(o,f));
  return entries.find(([key])=>title?key===title:!code&&norm(key)===norm(f.label))
 }
 let local=new Map();
 function parseGuide(text){
  const result=new Map(),lines=text.replace(/\r/g,'').split('\n');
  let codes=[],body=[];
  function finish(){const value=body.join('\n').trim();if(value)for(const id of codes)result.set(id,value)}
  for(const line of lines){
   if(/^\s*[-@][A-Za-z]/.test(line)){finish();codes=[];body=[]}
   else if(/^\s*Raw\s*Codes?\s*:/i.test(line)){
    codes.push(...(line.slice(line.indexOf(':')+1).match(/\b[A-Za-z0-9]{4}\b/g)||[]))
   }
   else if(/^\s*['‘’][A-Za-z0-9]{4}['’]/.test(line)){
    codes.push(...Array.from(line.matchAll(/['‘’]([A-Za-z0-9]{4})['’]/g),m=>m[1]));
   }else if(codes.length)body.push(line);
  }
  finish();return result
 }
 let catalogue;
 const clean=s=>norm(s).replace(/[^a-z0-9]+/g,' ').trim();
 function reader(o){
  if(!catalogue)catalogue=JSON.parse(document.getElementById('mwInsightData').textContent).map((page,i)=>({
   ...page,i,search:clean([page.name,...page.ids,page.group,...page.lines.map(x=>x[1])].join(' '))
  }));
  const pages=catalogue;
  const exact=ids(o).find(code=>pages.some(p=>p.ids.includes(code)));
  const code=exact||family(o);
  const hits=code?pages.filter(p=>p.ids.includes(code)):[];
  const d=document.createElement('dialog');d.className='mwGuide';d.setAttribute('aria-label','Ability Insight');
  const add=(parent,tag,text='',cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el};
  const bar=add(d,'div','','mwGuideTop');
  add(bar,'strong','Ability Insight');
  const close=add(bar,'button','Close ×');close.type='button';close.onclick=()=>d.close();
  add(d,'div',o.name+' · '+o.id,'mwGuideTarget');
  const search=add(d,'input');search.type='search';search.placeholder='Search by ability, ID or text…';search.setAttribute('aria-label','Search Ability Insight');
  const pick=add(d,'select');pick.setAttribute('aria-label','Guide entry');
  const note=add(d,'div','','mwGuideInfo'),body=add(d,'article');body.tabIndex=0;
  const footer=add(d,'footer');
  const link=add(footer,'a','Warcraft 3 Editor Ability Insight ↗');link.href=guide;link.target='_blank';link.rel='noopener noreferrer';
  footer.append(' · Fredrik “ScrewTheTrees” Grimmenhag and contributors. Community notes · Check the tested version.');
  function render(){
   const page=pages[pick.value];
   body.replaceChildren();body.scrollTop=0;
   if(!page){
    note.textContent=search.value?'No matching entry.':'No automatic match for '+o.id+'. Search the guide or choose an entry.';
    if(!search.value)for(const [k,v] of Object.entries(tips(o))){add(body,'h4',k);add(body,'p',v)}
    return
   }
   note.textContent=hits.includes(page)?(exact?(exact===o.id?'Selected ability':'Base ability'):'Related ability')+' · '+code+(hits.length>1?' · '+hits.length+' matching entries':''):'Browsing the guide · '+page.name;
   for(const [bold,value] of page.lines)if(value.trim())add(body,bold?'h4':'p',value);
  }
  function filter(){
   const raw=search.value.trim(),q=clean(raw);
   const list=q?pages.filter(p=>p.search.includes(q)):pages;
   const current=q?list.find(p=>p.ids.includes(raw))||list.find(p=>clean(p.name)===q)||list.find(p=>p.ids.some(id=>norm(id)===norm(raw)))||list.find(p=>clean(p.name).startsWith(q))||list[0]:hits[0];
   pick.replaceChildren(new Option('Choose an entry ('+list.length+')',''));
   for(const page of list)pick.add(new Option([page.name,page.ids.join(' '),page.group].filter(Boolean).join(' · '),String(page.i)));
   pick.value=current?String(current.i):'';
   render()
  }
  search.oninput=filter;pick.onchange=render;
  d.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();d.close()}};
  d.onclose=()=>d.remove();document.body.append(d);d.showModal();filter();search.focus()
 }
 function show(o,f){
  const integrated=document.getElementById('mwInsightData');
  if(!f&&integrated)return reader(o);
  const d=document.createElement('dialog');d.className='mwTips';
  const add=(parent,tag,text)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el};
  const close=add(d,'button','Close ×');close.onclick=()=>d.close();
  add(d,'h2','Ability Tips · '+o.name+' ('+o.id+')');
  const specific=match(o,f);
  const items=specific?[specific]:Object.entries(tips(o));
  for(const [key,value] of items){add(d,'h3',key);add(d,'p',value)}
  if(!items.length)add(d,'p','Check the base ability and its level data before editing a copy. Changing the name or icon does not change the underlying spell mechanics.');
  if(integrated){
   const full=add(d,'button','Open full Ability Insight guide ↗');
   full.type='button';full.style.float='none';full.onclick=()=>{d.close();reader(o)};
   d.onclose=()=>d.remove();d.onkeydown=e=>e.stopPropagation();document.body.append(d);d.showModal();return
  }
  const link=add(d,'a','Warcraft 3 Editor Ability Insight ↗');link.href=guide;link.target='_blank';link.rel='noopener noreferrer';
  add(d,'small','Original guide by Fredrik “ScrewTheTrees” Grimmenhag and community contributors. Built-in tips are independently written.');
  add(d,'small','Optional · Download the guide as Plain Text (.txt) in Google Docs. Open it here for this session only.');
  const file=add(d,'input','');file.type='file';file.accept='.txt';file.setAttribute('aria-label','Open local Ability Insight text');
  const status=add(d,'small',''),article=add(d,'article','');
  function render(){
   const exact=ids(o).find(id=>local.has(id));
   const inferred=family(o,f);
   const key=exact||(inferred&&local.has(inferred)?inferred:null);
   article.replaceChildren();
   status.textContent=key?(exact?'Local guide · ':'Related ability in local guide · ')+key:local.size?'No matching entry for this ability.':'';
   if(key)for(const line of local.get(key).split(/\n+/))if(line.trim())add(article,'p',line.trim())
  }
  file.onchange=async()=>{try{
   if(!file.files.length)return;
   const data=parseGuide(await file.files[0].text());
   if(!data.size)throw Error();
   local=data;render()
  }catch{status.textContent='Cannot read this guide. Select a plain text export with quoted ability IDs.'}};
  render();d.onclose=()=>d.remove();d.onkeydown=e=>e.stopPropagation();document.body.append(d);d.showModal()
 }
 function help(host,getObj,getField){
  const b=document.createElement('button');b.type='button';b.textContent='?';b.className='mwTipBtn';
  b.onpointerdown=e=>e.stopPropagation();
  b.onclick=e=>{e.preventDefault();e.stopPropagation();show(getObj(),getField?.())};
  G(()=>{
   const o=getObj(),f=getField?.();
   if(o?.kind!=='ability'||(getField&&!match(o,f))){b.remove();return}
   b.title=match(o,f)?.[1]||'Ability Insight · '+o.name;
   b.setAttribute('aria-label','Ability Tips · '+(f?.label||o.name));
   if(!b.parentNode)host.append(b)
  })
 }
 // A range notice comes from the stored map value. Never mask parsing errors or combined warnings.
 function soft(f){
  return ['float','int','real','unreal'].includes(f.type)&&
   /^(Below|Above) World Editor's limit of [-+0-9.,eE]+\.$/.test(f.warning||'')
 }
 function notice(f){
  if(!soft(f))return f.warning;
  const lower=f.warning.startsWith('Below');
  const limit=f.warning.split(' ').pop().slice(0,-1);
  const extra=lower&&Number(f.value)<0&&['oww1','eim1'].includes(norm(f.id))
    ?' Negative damage can heal eligible targets. Check Targets Allowed.':' Check the effect in game.';
  return 'Outside the usual World Editor range ('+(lower?'min ':'max ')+limit+'). Moonwell keeps this value.'+extra
 }
 return {label,equivalent,sequence,picker,help,soft,notice}
})();

