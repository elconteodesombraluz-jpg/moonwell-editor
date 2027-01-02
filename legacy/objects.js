// Object Editor only. Never register synthetic objects or change stored values.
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
  AEim:{'Mana Drained per Second':'Balance sustained drain separately from the activation cost. Test how long the spell stays active at low mana.'}
 };
 const morph={'New Unit Type':'This is the replacement form. Check its own abilities and upgrades before tracing the next transformation.',Requirements:'These requirements gate this transformation. For chained changes, inspect each replacement form separately.'};
 for(const id of ['Sca1','Sca2','Sca3','Sca4','Sca5','Sca6','Srtt','Sbsk'])notes[id]=morph;
 const ids=o=>[o.id,o.baseId,...(o.chain||[]).map(x=>x.id).reverse()].filter(Boolean);
 const tips=o=>ids(o).map(id=>Object.hasOwn(notes,id)?notes[id]:null).find(Boolean)||{};
 const match=(o,f)=>Object.entries(tips(o)).find(([key])=>norm(key)===norm(f?.label));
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
 function show(o,f){
  const d=document.createElement('dialog');d.className='mwTips';
  const add=(parent,tag,text)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el};
  const close=add(d,'button','Close ×');close.onclick=()=>d.close();
  add(d,'h2','Ability Tips · '+o.name+' ('+o.id+')');
  const specific=match(o,f);
  const items=specific?[specific]:Object.entries(tips(o));
  for(const [key,value] of items){add(d,'h3',key);add(d,'p',value)}
  if(!items.length)add(d,'p','Check the base ability and its level data before editing a copy. Changing the name or icon does not change the underlying spell mechanics.');
  const link=add(d,'a','Warcraft 3 Editor Ability Insight ↗');link.href=guide;link.target='_blank';link.rel='noopener noreferrer';
  add(d,'small','Original guide by Fredrik “ScrewTheTrees” Grimmenhag, maintained by Flame of Change with community contributors. Built-in tips are independently written.');
  add(d,'small','Optional · Download the guide as Plain Text (.txt) in Google Docs. Open it here for this session only.');
  const file=add(d,'input','');file.type='file';file.accept='.txt';file.setAttribute('aria-label','Open local Ability Insight text');
  const status=add(d,'small',''),article=add(d,'article','');
  function render(){
   const key=ids(o).find(id=>local.has(id));
   article.replaceChildren();
   status.textContent=key?'Local guide · '+key:local.size?'No matching entry for this ability.':'';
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
   b.title=match(o,f)?.[1]||'Ability Tips · '+o.name;
   b.setAttribute('aria-label','Ability Tips · '+(f?.label||o.name));
   if(!b.parentNode)host.append(b)
  })
 }
 return {label,equivalent,sequence,picker,help}
})();
