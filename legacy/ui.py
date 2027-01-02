from pathlib import Path
import shutil
def patch(here,stock,app):
 asset='assets/index-UoxJClKY.js'
 web=app/'wwwroot'
 js=(stock/'wwwroot'/asset).read_text(encoding='utf-8')
 html=(stock/'wwwroot/index.html').read_text(encoding='utf-8')
 def sub(f,r):
  nonlocal js
  if js.count(f)!=1:raise RuntimeError(f)
  js=js.replace(f,r)
 start=js.index('gi=class{#e;#t={first:')
 end=js.index(';function _i(e)',start)
 js=js[:start]+"""gi=class{active=0;queue=[];async read(path,use,{signal,turn}={}){
if(this.active>=12)await new Promise(ok=>this.queue[turn==='later'?'push':'unshift'](ok));else this.active++;
try{const r=await fetch('https://game.moonwelleditor'+path,{signal});return r.ok?use(new Uint8Array(await r.arrayBuffer())):null}
finally{if(this.queue.length)this.queue.shift()();else this.active--}
}}"""+js[end:]
 for scene,mode in [('a','n'),('i','e.mode')]:
  call='let '+scene+'=await c7.scene({mode:'+mode+'});'
  sub(call,'window.chrome?.webview?.postMessage("MW7|Requested mode: "+'+mode+');'+call+'window.chrome?.webview?.postMessage("MW7|Effective mode: "+'+scene+'.mode);')
 import json
 sub('run:r().importing.folder}]);function a(', 'run:r().importing.folder},{id:"mwCheckImports",name:"Check All Imports",icon:R.files,off:!n.shell.map,run:()=>MWCheckImports(r().table,n.shell)}]);function a(')
 sub('let t=B(()=>pi(n.shell,i(),r()));v(e,','let t=B(()=>r()==="mwCheckImports"?"Check all imported MDX and MDL models":pi(n.shell,i(),r()));v(e,')
 folder=here/'sanity'
 shutil.copy(folder/'LICENSE-mdx-m3-viewer.txt',app)
 worker=(folder/'sanity36.js').read_text(encoding='utf-8')
 extension='const MWCheckWorker='+json.dumps(worker)+';\n'+(folder/'panel.js').read_text(encoding='utf-8')+'\n'
 extension+=(folder/'imports.js').read_text(encoding='utf-8')+'\n'
 html=html.replace('</head>','<style>'+(folder/'panel.css').read_text(encoding='utf-8')+'</style></head>')
 sub('A(ce,e=>{s()&&e(le)}),J(C);var ue=', 'A(ce,e=>{s()&&e(le)}),J(C);if(n.mwAnim!==undefined)MWCheckModel(C,()=>{const path=i()||N(u),mode=N(d),exact=o()&&path===N(u);return {path,read:signal=>Gt(path,{mode,tileset:null,exact},bytes=>bytes.slice().buffer,{signal})}});var ue=')
 html=html.replace('</head>','<style>'+(here/'objects.css').read_text(encoding='utf-8')+'</style></head>')
 sub('J(s);var m=I(s,2),h=F(m);V(h,17,()=>t.object.chain', 'J(s);MWObject.help(s,()=>t.object);var m=I(s,2),h=F(m);V(h,17,()=>t.object.chain')
 sub('A(c,e=>{N(a)&&t.panel.editable&&!r()&&e(l)}),M(e,o)', 'A(c,e=>{N(a)&&t.panel.editable&&!r()&&e(l)}),M(e,o),MWObject.help(s.parentNode,()=>t.panel.object,()=>t.item)')
 sub('J(c),J(s);var h=I(s);V(h,17,()=>N(_)', 'J(c),J(s);MWObject.help(c,()=>t.panel.object,()=>N(r));var h=I(s);V(h,17,()=>N(_)')
 extension+=(here/'objects.js').read_text(encoding='utf-8')
 sub('function sce(e){',extension+'\nfunction sce(e){')
 sub('bl(e,{get lists(){return t.panel.lists},get label(){return t.field.label}', 'bl(e,{get lists(){return MWObject.picker(t.panel.lists,t.field,N(i))},get label(){return t.field.label}')
 sub('n.name:zc(n):t}},oj=', 'n.name:zc(n):MWObject.equivalent(e,t)?MWObject.label(t)+" ("+t+")":t}},oj=')
 sub('var t=hl(),n=W(t,!0);z(()=>k(n,a()))','var t=hl(),n=W(t,!0);z(()=>k(n,MWObject.label(a())?u():a()))')
 sub('for(let{listOf:r,value:i,label:a}of e.fields)','for(let field of e.fields){let {listOf:r,value:i,label:a}=field;')
 sub('=field;{let[e]=Uc(r);','=field;let[e]=Uc(r);')
 sub('name:i?.entry.name??``,suffix:i?.entry.suffix??``,fields:[]','name:i?.entry.name??MWObject.equivalent(field,o),virtual:!i&&!!MWObject.equivalent(field,o),suffix:i?.entry.suffix??``,fields:[]')
 sub('D(`click`,c,()=>t.editor.open(r(),i()))','z(()=>{c.disabled=!!N(n).virtual}),D(`click`,c,()=>!N(n).virtual&&t.editor.open(r(),i()))')
 sub('...cM(n.trim(),t,e),texture:', '...cM(n.trim(),t,e),mwAnim:e.find(f=>f.id==="uani")?.value||"",texture:')
 sub('l.show({path:e,mode:N(d),texture:N(f)})','l.show({path:e,mode:N(d),texture:N(f),mwAnim:n.mwAnim})')
 sub('i=KD(r,`stand`),a=Gk(i)','i=MWObject.sequence(r,e.mwAnim),a=Gk(i)')
 tech=(here/'tech.js').read_text(encoding='utf-8')
 # Scope the 0.4.2 bundle bindings to this extension.
 adapter='const MWTech=((H,G,R,t,Ze,A,N,pi,PY,Qc,$c,vl,Yj)=>{\n'+tech+'\nreturn MWTech})(L,N,K,G,at,M,c,di,RY,Wc,Gc,ul,Xj);\n'
 sub('function sce(e){',adapter+'function sce(e){')
 sub('RX(e,t),Z1(e)','RX(e,t),MWTech.subject(e,t),Z1(e)')
 sub('function ol(e,t){','function ol(e,t){if(t.mwFolder)return MWTech.keys(t);')
 sub('function sl(e,t,n,r){','function sl(e,t,n,r){if(e[0]?.mwFolder)return MWTech.lines(e,n.trim().toLowerCase(),r);')
 sub('B(()=>N(i).shown(n().kind))','B(()=>MWTech.rows(N(i).shown(n().kind),n().kind))')
 sub('J(u),J(l);var f=I(l,2),m=e=>{var t=X(),i=U(t);zt(i,()=>N(a)', 'J(u),J(l);MWTech.switcher(l,{get kind(){return n().kind}});var f=I(l,2),m=e=>{var t=X(),i=U(t);zt(i,()=>N(a)')
 sub('Y(o,`aria-selected`,N(r).entry.id===t.selected)', 'Y(o,`title`,N(r).entry.mwHint||null),Y(o,`aria-selected`,N(r).entry.id===t.selected)')
 sub('await RY.set({kind:e,id:t,values:n})','await MWTech.setFields(e,t,n,()=>RY.set({kind:e,id:t,values:n}))')
 for name in ['win7.js','reading.js']:shutil.copy(here/name,web)
 html=html.replace('<head>','<head><script src="./win7.js?v=040"></script>').replace(asset,asset+'?v=042-372').replace('</head>','<script defer src="./reading.js?v=042-372"></script><style>'+(here/'tech.css').read_text(encoding='utf-8')+'</style></head>')
 (web/asset).write_bytes(js.encode())
 (web/'index.html').write_bytes(html.encode())
if __name__=='__main__':patch(Path('port'),Path('MoonwellEditor'),Path('MW040'))
