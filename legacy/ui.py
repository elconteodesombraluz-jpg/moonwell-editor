from pathlib import Path
import shutil,json
def patch(here,stock,app):
 asset='assets/index-50WIg8lw.js'
 web=app/'wwwroot'
 js=(stock/'wwwroot'/asset).read_text(encoding='utf-8')
 html=(stock/'wwwroot/index.html').read_text(encoding='utf-8')
 def sub(f,r):
  nonlocal js
  if js.count(f)!=1:raise RuntimeError(f)
  js=js.replace(f,r)
 start=js.index('ti=class{#e;#t={first:')
 end=js.index(';function ni(e)',start)
 js=js[:start]+"""ti=class{active=0;queue=[];async read(path,use,{signal,turn}={}){
if(this.active>=12)await new Promise(ok=>this.queue[turn==='later'?'push':'unshift'](ok));else this.active++;
try{const r=await fetch('https://game.moonwelleditor'+path,{signal});return r.ok?use(new Uint8Array(await r.arrayBuffer())):null}
finally{if(this.queue.length)this.queue.shift()();else this.active--}
}}"""+js[end:]
 for scene,mode in [('a','n'),('i','e.mode')]:
  call='let '+scene+'=await l7.scene({mode:'+mode+'});'
  sub(call,'window.chrome?.webview?.postMessage("MW7|Requested mode: "+'+mode+');'+call+'window.chrome?.webview?.postMessage("MW7|Effective mode: "+'+scene+'.mode);')
 def read(name):return (here/name).read_text(encoding="utf-8")
 ext="const MWCheckWorker="+json.dumps(read("sanity/sanity36.js"))+";\n"
 ext+="\n".join(read(name) for name in ("sanity/panel.js","sanity/imports.js","objects.js"))
 ext+="\nconst MWTech=((H,G,R,t,Ze,A,N,pi,PY,Qc,$c,vl,Yj)=>{\n"+read("tech.js")+"\nreturn MWTech})(L,N,K,G,at,M,c,di,RY,Wc,Gc,ul,Xj);\n"
 styles="".join("<style>"+read(name)+"</style>" for name in ("sanity/panel.css","tech.css","objects.css"))
 pages=json.loads(read("insight.json"))
 if len(pages)!=368:raise ValueError("Incomplete v38 guide")
 data=json.dumps(pages,ensure_ascii=False,separators=(",",":")).replace("<",r"\u003c")
 styles+='<script type="application/json" id="mwInsightData">'+data+'</script>'
 extension="""const {MWTech,MWObject,MWCheckImports,MWCheckModel}=((Zs,Gt,KD,G,L,N,K,at,M,c,di,RY,Wc,Gc,ul,Xj)=>{
"""+ext+"""
return {MWTech,MWObject,MWCheckImports,MWCheckModel}
})(fs,St,QE,V,P,q,Y,bt,L,R,Xr,UX,ac,oc,Xee,Ij);
"""
 sub('function Kfe(e){',extension+'function Kfe(e){')
 sub('run:n().importing.folder}]);function a(', 'run:n().importing.folder},{id:"mwCheckImports",name:"Check All Imports",icon:U.files,off:!t.shell.map,run:()=>MWCheckImports(n().table,t.shell)}]);function a(')
 sub('let n=x(()=>Qr(t.shell,i(),r()));De(e,','let n=x(()=>r()==="mwCheckImports"?"Check all imported MDX and MDL models":Qr(t.shell,i(),r()));De(e,')
 sub('F(ae,e=>{s()&&e(se)}),j(w);var ce=', 'F(ae,e=>{s()&&e(se)}),j(w);if(t.mwAnim!==undefined)MWCheckModel(w,()=>{const path=r()||q(u),mode=q(d),exact=o()&&path===q(u);return {path,read:signal=>St(path,{mode,tileset:null,exact},bytes=>bytes.slice().buffer,{signal})}});var ce=')
 sub('j(o);var f=Z(o,2),p=H(f);c(p,17,()=>t.object.chain','j(o);MWObject.help(o,()=>t.object);var f=Z(o,2),p=H(f);c(p,17,()=>t.object.chain')
 sub('F(c,e=>{q(a)&&t.panel.editable&&!r()&&e(l)}),L(e,o)','F(c,e=>{q(a)&&t.panel.editable&&!r()&&e(l)}),L(e,o),MWObject.help(s.parentNode,()=>t.panel.object,()=>t.item)')
 sub('j(u),j(l);var h=Z(l);c(h,17,()=>q(_)', 'j(u),j(l);MWObject.help(u,()=>t.panel.object,()=>q(r));var h=Z(l);c(h,17,()=>q(_)')
 sub('wrong:a()!==``||n.field.warning!==null', 'wrong:a()!==``||(n.field.warning!==null&&!MWObject.soft(n.field))')
 sub('t.field.warning??``].filter','MWObject.notice(t.field)??``].filter')
 sub('t.field.warning||q(n)?`border-warning`','(t.field.warning&&!MWObject.soft(t.field))||q(n)?`border-warning`')
 sub('!t.editable&&t.field.warning?`bg-warning-background`','!t.editable&&t.field.warning&&!MWObject.soft(t.field)?`bg-warning-background`')
 sub('get warning(){return t.field.warning}', 'get warning(){return MWObject.soft(t.field)?null:t.field.warning}')
 sub('get hint(){return q(d)},get problem(){return n()},onfocusin:o', 'get hint(){return MWObject.soft(t.item)?[q(d),MWObject.notice(t.item)].filter(Boolean).join(`\\n`):q(d)},get problem(){return n()},onfocusin:o')
 sub('wc(e,{get lists(){return n.panel.lists},get label(){return n.field.label}', 'wc(e,{get lists(){return MWObject.picker(n.panel.lists,n.field,q(i))},get label(){return n.field.label}')
 sub('n.name:ec(n):t}},HA=', 'n.name:ec(n):MWObject.equivalent(e,t)?MWObject.label(t)+" ("+t+")":t}},HA=')
 sub('var t=tte(),n=J(t,!0);B(()=>A(n,c()))','var t=tte(),n=J(t,!0);B(()=>A(n,MWObject.label(c())?d():c()))')
 sub('for(let{listOf:r,value:i,label:a}of e.fields){let[e]=ic(r);','for(let field of e.fields){let {listOf:r,value:i,label:a}=field;let[e]=ic(r);')
 sub('name:i?.entry.name??``,suffix:i?.entry.suffix??``,fields:[]','name:i?.entry.name??MWObject.equivalent(field,o),virtual:!i&&!!MWObject.equivalent(field,o),suffix:i?.entry.suffix??``,fields:[]')
 sub('K(`click`,l,()=>t.editor.open(r(),a()))','B(()=>{l.disabled=!!q(n).virtual}),K(`click`,l,()=>!q(n).virtual&&t.editor.open(r(),a()))')
 sub('...Qj(n.trim(),t,e),texture:', '...Qj(n.trim(),t,e),mwAnim:e.find(f=>f.id==="uani")?.value||"",texture:')
 sub('l.show({path:e,mode:q(d),texture:q(p)})','l.show({path:e,mode:q(d),texture:q(p),mwAnim:t.mwAnim})')
 sub('i=QE(r,`stand`),a=pk(i)','i=MWObject.sequence(r,e.mwAnim),a=pk(i)')
 sub('WZ(e,t),A4(e)','WZ(e,t),MWTech.subject(e,t),A4(e)')
 sub('function bc(e,t){','function bc(e,t){if(t.mwFolder)return MWTech.keys(t);')
 sub('function xc(e,t,n,r){','function xc(e,t,n,r){if(e[0]?.mwFolder)return MWTech.lines(e,n.trim().toLowerCase(),r);')
 sub('x(()=>q(a).shown(n().kind))','x(()=>MWTech.rows(q(a).shown(n().kind),n().kind))')
 sub('j(d),j(u);var p=Z(u,2),m=e=>{var t=I(),i=z(t);ne(i,()=>q(o)', 'j(d),j(u);MWTech.switcher(u,{get kind(){return n().kind}});var p=Z(u,2),m=e=>{var t=I(),i=z(t);ne(i,()=>q(o)')
 sub('i(s,`aria-selected`,q(r).entry.id===t.selected)', 'i(s,`title`,q(r).entry.mwHint||null),i(s,`aria-selected`,q(r).entry.id===t.selected)')
 sub('await UX.set({kind:e,id:t,values:n})','await MWTech.setFields(e,t,n,()=>UX.set({kind:e,id:t,values:n}))')
 for name in ['win7.js','reading.js']:shutil.copy(here/name,web)
 shutil.copy(here/'sanity/LICENSE-mdx-m3-viewer.txt',app)
 html=html.replace('<head>','<head><script src="./win7.js?v=050"></script>').replace(asset,asset+'?v=050-38').replace('</head>','<script defer src="./reading.js?v=050-38"></script>'+styles+'</head>')
 (web/asset).write_bytes(js.encode())
 (web/'index.html').write_bytes(html.encode())
