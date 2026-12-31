from pathlib import Path
import shutil
def patch(here,stock,app):
 asset='assets/index-dLi10bil.js'
 web=app/'wwwroot'
 js=(stock/'wwwroot'/asset).read_text(encoding='utf-8')
 html=(stock/'wwwroot/index.html').read_text(encoding='utf-8')
 def sub(f,r):
  nonlocal js
  if js.count(f)!=1:raise RuntimeError(f)
  js=js.replace(f,r)
 start=js.index('hi=class{#e;#t={first:')
 end=js.index(';function gi(e)',start)
 js=js[:start]+"""hi=class{active=0;queue=[];async read(path,use,{signal,turn}={}){
if(this.active>=12)await new Promise(ok=>this.queue[turn==='later'?'push':'unshift'](ok));else this.active++;
try{const r=await fetch('https://game.moonwelleditor'+path,{signal});return r.ok?use(new Uint8Array(await r.arrayBuffer())):null}
finally{if(this.queue.length)this.queue.shift()();else this.active--}
}}"""+js[end:]
 sub('function Gg(e,t){for(let n of Vg)Wg(e,n,t)}','function Gg(e,t){}')
 for scene,mode in [('a','n'),('i','e.mode')]:
  call='let '+scene+'=await c7.scene({mode:'+mode+'});'
  sub(call,'window.chrome?.webview?.postMessage("MW7|Requested mode: "+'+mode+');'+call+'window.chrome?.webview?.postMessage("MW7|Effective mode: "+'+scene+'.mode);')
 tech=(here/'tech.js').read_text(encoding='utf-8')
 # Scope the 0.4.0 bundle bindings to this extension.
 adapter='const MWTech=((H,G,R,t,Ze,A,N,pi,PY,Qc,$c,vl)=>{\n'+tech+'\nreturn MWTech})(L,N,K,G,at,M,c,ui,LY,Wc,Gc,ul);\n'
 sub('function ice(e){',adapter+'function ice(e){')
 sub('LX(e,t),X1(e)','LX(e,t),MWTech.subject(e,t),X1(e)')
 sub('function ol(e,t){','function ol(e,t){if(t.mwFolder)return MWTech.keys(t);')
 sub('function sl(e,t,n,r){','function sl(e,t,n,r){if(e[0]?.mwFolder)return MWTech.lines(e,n.trim().toLowerCase(),r);')
 sub('B(()=>N(i).shown(n().kind))','B(()=>MWTech.rows(N(i).shown(n().kind),n().kind))')
 sub('J(u),J(l);var f=I(l,2),m=e=>{var t=X(),i=U(t);zt(i,()=>N(a)', 'J(u),J(l);MWTech.switcher(l,{get kind(){return n().kind}});var f=I(l,2),m=e=>{var t=X(),i=U(t);zt(i,()=>N(a)')
 for name in ['win7.js','reading.js']:shutil.copy(here/name,web)
 html=html.replace('<head>','<head><script src="./win7.js?v=040"></script>').replace(asset,asset+'?v=040-12').replace('</head>','<script defer src="./reading.js?v=040"></script><style>'+(here/'tech.css').read_text(encoding='utf-8')+'</style></head>')
 (web/asset).write_bytes(js.encode())
 (web/'index.html').write_bytes(html.encode())
