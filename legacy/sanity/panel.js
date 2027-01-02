function MWCheckModel(host,source){
 const el=(tag,text='',cls='')=>{const x=document.createElement(tag);x.textContent=text;x.className=cls;return x};
 const button=(label,action)=>{const b=el('button',label);b.type='button';b.onclick=action;return b};
 const launch=button('Sanity Checker',open);
 launch.className='mwCheckLaunch';launch.title='Check this MDX or MDL model without modifying it';
 if(host)host.append(launch);else open();
 function open(){
  const labels={error:'Errors',severe:'Severe',warning:'Warnings',unused:'Unused'};
  const d=el('dialog','','mwCheckDialog'),title=el('header'),path=el('div','','mwCheckPath'),meta=el('div','','mwCheckMeta');
  const filters=el('section'),actions=el('footer'),search=el('input'),status=el('div','','mwCheckStatus'),list=el('article');
  const local=el('input');local.type='file';local.accept='.mdx,.mdl';local.hidden=true;
  const enabled=new Set(Object.keys(labels));
  let worker,controller,deadline,serial=0,report,current;
  d.setAttribute('aria-label','Sanity Checker');
  title.append(el('strong','Sanity Checker'),button('Close ×',()=>d.close()));
  path.tabIndex=0;list.tabIndex=0;status.setAttribute('role','status');
  search.placeholder='Find an object, track or message…';search.type='search';search.setAttribute('aria-label','Filter results');
  search.oninput=render;
  const output=button('Text report',()=>{
   const area=el('textarea');
   area.readOnly=true;area.setAttribute('aria-label','Full report');
   area.value=['Moonwell · Sanity Checker · mdx-m3-viewer 5.12.0',path.textContent,meta.textContent,
    ...Object.keys(labels).map(k=>labels[k]+' · '+report.counts[k]),'',
    ...report.issues.map(([k,a,b])=>'['+labels[k]+'] '+a+' · '+b)].join('\n');
   list.replaceChildren(area);area.focus();area.select();
   status.textContent='Full report selected · Press Ctrl+C to copy';
   output.textContent='Results';output.onclick=()=>render()
  });
  const toText=output.onclick;
  actions.append(button('Viewer model',()=>start()),button('Local file…',()=>local.click()),local,output);
  local.onchange=()=>{const f=local.files[0];if(f)start(f);local.value=''};
  d.append(title,path,meta,filters,search,status,list,actions,el('small','mdx-m3-viewer 5.12.0 · Chananya Freiman · Local read-only check. External texture files are excluded.'));
  function render(){
   if(!report)return;
   output.textContent='Text report';output.onclick=toText;
   const q=search.value.trim().toLowerCase();
   const matches=report.issues.filter(([k,a,b])=>enabled.has(k)&&(!q||(a+' '+b).toLowerCase().includes(q)));
   list.replaceChildren();list.scrollTop=0;
   status.textContent=report.issues.length?matches.length+' / '+report.issues.length+' issues':'No issues reported by this checker version.';
   if(!matches.length&&report.issues.length)list.append(el('p','No matches for these filters.'));
   const groups=new Map();
   for(const issue of matches){
    const key=JSON.stringify(issue);
    if(!groups.has(key))groups.set(key,[...issue,0]);
    groups.get(key)[3]++
   }
   const rows=[...groups.values()];
   if(rows.length<matches.length)status.textContent+=' · '+rows.length+' distinct messages';
   let i=0;
   function more(){
    const stop=Math.min(i+150,rows.length);
    for(;i<stop;i++){
     const [kind,where,msg,n]=rows[i],line=el('div','',kind);
     line.append(el('b',labels[kind]),el('strong',where+(n>1?'  × '+n:'')),el('p',msg));list.append(line)
    }
    if(i<rows.length){
     const next=button('Show more',()=>{next.remove();more()});list.append(next)
    }
   }
   more()
  }
  function stop(){clearTimeout(deadline);controller?.abort();worker?.terminate();worker=null}
  function finish(data){
   stop();
   if(data.failure){status.textContent='Check failed';list.append(el('p',data.failure,'error'));return}
   report=data;
   const order={error:0,severe:1,warning:2,unused:3};report.issues.sort((a,b)=>order[a[0]]-order[b[0]]);
   meta.textContent=[data.format+' '+data.version,data.geosets+' geosets',data.bones+' bones',data.sequences+' sequences',data.textures+' textures'].join(' · ');
   for(const [k,label] of Object.entries(labels)){
    const b=button(label+'  '+data.counts[k],()=>{
     if(enabled.has(k))enabled.delete(k);else enabled.add(k);
     b.setAttribute('aria-pressed',String(enabled.has(k)));render()
    });
    b.className=k;b.setAttribute('aria-pressed','true');filters.append(b)
   }
   output.disabled=search.disabled=false;render()
  }
  async function start(file){
   stop();const seq=++serial;
   controller=new AbortController();
   report=null;list.replaceChildren();filters.replaceChildren();meta.textContent='';
   search.value='';search.disabled=output.disabled=true;output.textContent='Text report';
   Object.keys(labels).forEach(k=>enabled.add(k));
   current=source();path.textContent=file?file.name:current.path;
   status.textContent='Reading model…';
   const done=data=>{if(seq===serial&&d.open){serial++;finish(data)}};
   deadline=setTimeout(()=>done({failure:'Check timed out after 30 seconds.'}),30000);
   try{
    const limit=32*1024*1024;
    if(file?.size>limit)throw Error('File exceeds 32 MiB.');
    const data=file?await file.arrayBuffer():await current.read(controller.signal);
    if(seq!==serial||!d.open)return;
    if(!data?.byteLength)throw Error('Empty or missing file. Try Local file…');
    if(data.byteLength>limit)throw Error('File exceeds 32 MiB.');
    status.textContent='Checking…';
    const url=URL.createObjectURL(new Blob([MWCheckWorker],{type:'text/javascript'}));
    try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
    worker.onerror=e=>{e.preventDefault();done({failure:e.message||'Checker unavailable.'})};
    worker.onmessage=e=>done(e.data);worker.postMessage(data,[data])
   }catch(e){done({failure:String(e.message||e)})}
  }
  d.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();d.close()}};
  d.onclose=()=>{serial++;stop();d.remove()};
  document.body.append(d);d.showModal();start()
 }
}
