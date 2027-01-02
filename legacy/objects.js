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
 return {label,equivalent,sequence,picker}
})();
