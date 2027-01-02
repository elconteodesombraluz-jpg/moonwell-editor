// One file at a time. Store counts only and reopen the exact path for details.
async function MWCheckImports(table,shell){
 const map=shell.map?.id,mode=Zs.graphicsMode;
 const el=(tag,text='',cls='')=>{const x=document.createElement(tag);x.textContent=text;x.className=cls;return x};
 const btn=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b};
 const d=el('dialog','','mwCheckDialog mwBatch'),header=el('header'),info=el('div','Reading imports…','mwCheckPath'),bar=el('progress'),summary=el('div','','mwCheckMeta'),tools=el('section'),search=el('input'),sort=el('select'),filter=el('select'),area=el('article'),foot=el('footer');
 const keys=['error','severe','warning','unused'],labels=['Errors','Severe','Warnings','Unused'];
 let files=[],results=[],index=0,worker,abort,paused=false,closed=false,running=false,selected=0,textMode=false,version;
 const stop=btn('Pause',()=>{if(paused){paused=false;run()}else{paused=true;abort?.()}}),copy=btn('Text report',()=>{textMode=!textMode;render()});
 stop.disabled=copy.disabled=true;
 d.setAttribute('aria-label','Check All Imports');
 header.append(el('strong','Check All Imports · Models'),btn('Close ×',()=>d.close()));
 search.placeholder='Filter by path…';search.setAttribute('aria-label','Filter by path');
 sort.setAttribute('aria-label','Sort models');filter.setAttribute('aria-label','Filter results');
 for(const s of ['Severity','Path',...labels])sort.add(new Option(s,s));
 for(const s of ['All','Unchecked','With issues','No issues',...labels])filter.add(new Option(s,s));
 tools.append(search,sort,filter);foot.append(stop,copy);
 d.append(header,info,bar,summary,tools,area,foot,el('small','MDX and MDL · Read only · Click a path for details. Includes files hidden by filters.'));
 d.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();d.close()}};
 d.onclose=()=>{closed=true;abort?.();worker?.terminate()};
 d.addEventListener('close',()=>d.remove());
 document.body.append(d);d.showModal();
 function current(){return shell.map?.id===map&&shell.map?.state?.parts?.imports?.version===version}
 function source(path){
  return {path,read:signal=>{
   if(!current())throw Error('Map or imports changed. Run the check again.');
   return Gt(path,{mode,tileset:null,exact:true},bytes=>bytes.slice().buffer,{signal})
  }}
 }
 function scan(file){
  return new Promise(resolve=>{
   const ctrl=new AbortController(),limit=32*1024*1024;
   let finished=false;
   const deadline=setTimeout(()=>end({failure:'Timed out after 30 seconds'}),30000);
   function end(data){
    if(finished)return;
    finished=true;clearTimeout(deadline);abort=null;ctrl.abort();
    if(!data||data.failure){worker?.terminate();worker=null}
    resolve(data)
   }
   abort=()=>end(null);
   (async()=>{
    if(file.size>limit)throw Error('Over 32 MiB');
    const data=await source(file.path).read(ctrl.signal);
    if(finished)return;
    if(!data?.byteLength)throw Error('Empty or missing file');
    if(data.byteLength>limit)throw Error('Over 32 MiB');
    if(!worker){
     const url=URL.createObjectURL(new Blob([MWCheckWorker],{type:'text/javascript'}));
     try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
    }
    worker.onerror=e=>{e.preventDefault();end({failure:e.message||'Checker unavailable'})};
    worker.onmessage=e=>end(e.data);
    worker.postMessage(data,[data])
   })().catch(e=>end({failure:String(e.message||e)}))
  })
 }
 function render(){
  const failed=results.filter(a=>a.failure).length,clean=results.filter(a=>a.level===5).length;
  summary.textContent=(index-failed)+' checked · '+failed+' unchecked · '+clean+' without issues · '+(index-failed-clean)+' with issues';
  copy.disabled=running||!results.length;
  copy.textContent=textMode?'Results':'Text report';
  const y=area.scrollTop;area.replaceChildren();
  if(textMode){
   const out=el('textarea');out.readOnly=true;
   out.value=['Check All Imports · '+index+' / '+files.length,summary.textContent,['Path',...labels,'Diagnostic'].join('\t'),...results.map(r=>[r.path,...r.values,r.failure||''].join('\t'))].join('\n');
   area.append(out);out.focus();out.select();return
  }
  const q=search.value.trim().toLowerCase(),f=filter.selectedIndex,k=sort.selectedIndex;
  const rows=results.filter(r=>r.path.toLowerCase().includes(q)&&(!f||(f===1?!!r.failure:f===2?r.level>0&&r.level<5:f===3?r.level===5:r.values[f-4]>0)));
  const name=(a,b)=>a.path.localeCompare(b.path,'fr',{numeric:true});
  rows.sort((a,b)=>{
   if(k===1)return name(a,b);
   if(k>=2)return (b.values[k-2]||0)-(a.values[k-2]||0)||name(a,b);
   if(a.level!==b.level)return a.level-b.level;
   for(let j=0;j<4;j++)if(a.values[j]!==b.values[j])return b.values[j]-a.values[j];
   return name(a,b)
  });
  const t=el('table'),h=t.createTHead().insertRow(),body=t.createTBody();
  for(const label of ['Model',...labels])h.append(el('th',label));
  for(const r of rows){
   const tr=body.insertRow(),cell=tr.insertCell();
   const b=btn(r.path,()=>{selected=r.path;MWCheckModel(null,()=>source(r.path))});
   if(selected===r.path)b.className='mwVisited';
   cell.append(b);
   if(r.failure){const msg=tr.insertCell();msg.colSpan=4;msg.className='mwFailed';msg.textContent=r.failure}
   else r.values.forEach((v,i)=>{const td=tr.insertCell();td.textContent=v||'–';td.className=v?keys[i]:'mwZero'})
  }
  area.append(t);if(!rows.length)area.append(el('p',index?'No matches for this filter.':'No results yet.'));
  area.scrollTop=y
 }
 search.oninput=sort.onchange=filter.onchange=()=>{area.scrollTop=0;textMode=false;render()};
 async function run(){
  if(running||closed)return;
  running=true;textMode=false;stop.disabled=false;stop.textContent='Pause';render();
  let last=performance.now();
  while(!paused&&!closed&&index<files.length&&current()){
   const file=files[index];
   info.textContent=(index+1)+' / '+files.length+' · '+file.path;
   const r=await scan(file);
   if(!r||closed||!current())break;
   const values=r.failure?['','','','']:keys.map(k=>r.counts[k]);
   results.push({path:file.path,failure:r.failure,values,level:r.failure?0:values.some(Boolean)?1+values.findIndex(Boolean):5});
   bar.value=++index;
   if(index===1||performance.now()-last>700){render();last=performance.now()}
  }
  worker?.terminate();worker=null;running=false;
  if(closed)return;
  info.textContent=(!current()?'Imports changed · Run the check again':paused?'Paused':'Done')+' · '+index+' / '+files.length+' models';
  stop.disabled=!paused||!current();stop.textContent=paused?'Resume':'Done';render()
 }
 try{
  await table.caughtUp();
  if(closed)return;
  if(shell.map?.id!==map||!table.files||table.problem)throw Error(table.problem||'Import list unavailable');
  version=shell.map?.state?.parts?.imports?.version;
  files=table.files.filter(f=>/\.md[lx]$/i.test(f.path)).map(({path,size})=>({path,size}));
  bar.max=files.length||1;bar.value=0;
  if(!files.length){info.textContent='No imported MDX or MDL models.';return}
  await run()
 }catch(e){info.textContent='Check interrupted · '+String(e.message||e);worker?.terminate()}
}
