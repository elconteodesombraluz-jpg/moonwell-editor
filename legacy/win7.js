(()=>{
const add=(o,k,v)=>{if(!(k in o))Object.defineProperty(o,k,{value:v,writable:true,configurable:true})};
for(const T of [Array,Uint8Array,Int8Array,Uint16Array,Int16Array,Uint32Array,Int32Array,Float32Array,Float64Array]){
add(T.prototype,'toSorted',function(f){return this.slice().sort(f)});
add(T.prototype,'toReversed',function(){return this.slice().reverse()});
add(T.prototype,'with',function(i,v){let a=this.slice();i=Math.trunc(i)||0;if(i<0)i+=a.length;if(i<0||i>=a.length)throw new RangeError();a[i]=v;return a});
}
add(Array.prototype,'toSpliced',function(...args){const a=this.slice();a.splice(...args);return a});
add(Map,'groupBy',(items,f)=>{const a=new Map();let i=0;for(const x of items){const k=f(x,i++);if(!a.has(k))a.set(k,[]);a.get(k).push(x)}return a});
add(Set.prototype,'intersection',function(b){return new Set([...this].filter(x=>b.has(x)))});
add(Set.prototype,'union',function(b){return new Set([...this,...b])});
add(AbortSignal,'any',signals=>{const c=new AbortController();for(const s of signals){if(s.aborted){c.abort(s.reason);break}s.addEventListener('abort',()=>c.abort(s.reason),{once:true,signal:c.signal})}return c.signal});
})();
// TEST2 - Chromium 109 lacks URLSearchParams.size. Count pairs including duplicate keys.
if (!('size' in URLSearchParams.prototype)) {
  Object.defineProperty(URLSearchParams.prototype, 'size', {
    configurable: true, enumerable: true,
    get() { let n = 0; this.forEach(() => ++n); return n; }
  });
}
// TEST7. Diagnostic messages are handled locally by PageView.
(()=>{
let quota=12,frames=0,long=0,worst=0,last=performance.now(),contexts=0,workers=0;
function send(s,critical=false){
 try{if(critical||quota-->0)window.chrome.webview.postMessage("MW7|"+String(s).slice(0,1400))}catch{}
}
send("Page TEST7 "+navigator.userAgent+" | dpr="+devicePixelRatio,true);
const desc=x=>String(x?.stack||x?.message||x||'unknown');
window.addEventListener("error",e=>send("JS error "+desc(e.error||e.message)+" "+(e.filename||e.target?.src||'').split('?')[0]+":"+e.lineno),true);
window.addEventListener("unhandledrejection",e=>send("Promise "+desc(e.reason)));
for(const name of ["warn","error"]){
 const orig=console[name];
 console[name]=function(...args){
 if(quota>0)try{send("Console "+name+" "+args.slice(0,3).map(desc).join(" "))}catch{}
 return Reflect.apply(orig,this,args);
 };
}
const seen=new WeakSet(),proto=HTMLCanvasElement.prototype,original=proto.getContext;
proto.getContext=function(type,...args){
 if(type==="webgl2"&&!this.mwListen){
    this.mwListen=true;this.addEventListener("webglcontextcreationerror",e=>send("CREATION WEBGL "+e.statusMessage,true));
 }
 const gl=Reflect.apply(original,this,[type,...args]);
 if(type!=="webgl2"&&type!=="webgl")return gl;
 try{
 if(!gl){send(type+" unavailable");return gl;}
 if(seen.has(gl))return gl;
 seen.add(gl);
 const id=++contexts;
 const get=gl.getExtension;
 const disabled=new Set();
 gl.getExtension=function(name){
    if(/^(webgl_compressed_texture_s3tc(_srgb)?|ext_texture_compression_rgtc)$/i.test(name)){
      if(!disabled.has(name))send("Local decoding "+name,true);
      disabled.add(name);return null;
    }
    return get.call(this,name);
 };
 let count=0;
 const index=new WeakMap();
 const link=gl.linkProgram;
 gl.linkProgram=function(p){
   const seq=++count;index.set(p,seq);
   if(seq<=90)send("Shader #"+seq+" linking",true);
   return link.call(this,p);
 };
 const use=gl.useProgram,active=new WeakSet();
 gl.useProgram=function(p){
   if(p&&!active.has(p)){ active.add(p); if(count<=90)send("Shader #"+index.get(p)+" active",true); }
   return use.call(this,p);
 };
 const marked=new Set();
 for(const kind of ["drawArraysInstanced","drawElementsInstanced","drawElements","drawArrays","blitFramebuffer","texImage3D","texImage2D"]){
   const fn=gl[kind];if(!fn)continue;
   gl[kind]=function(...args){
     gl[kind]=fn;
     send("First call "+kind,true);
     return Reflect.apply(fn,this,args);
   }
 }
 try{new PerformanceObserver(list=>{for(const x of list.getEntries())if(!marked.has(x.name)&&marked.size<25){marked.add(x.name);send("Step "+x.name+" "+Math.round(x.duration)+" ms",true)}}).observe({entryTypes:["measure"]})}catch{}

 this.addEventListener("webglcontextlost",e=>send("WEBGL LOST #"+id+" "+e.statusMessage,true));
 this.addEventListener("webglcontextrestored",()=>{
  send("WEBGL RESTORED #"+id,true);
  try{const info=gl.getExtension("WEBGL_debug_renderer_info");send("Renderer after restore "+gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER),true)}catch{}
 });
 const ext=gl.getExtension("WEBGL_debug_renderer_info");
 const renderer=String(gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER));
 if(type==="webgl2" && /Direct3D|D3D11|SwiftShader|llvmpipe/i.test(renderer)){
   const store=gl.renderbufferStorageMultisample;
   let logged=false;
   gl.renderbufferStorageMultisample=function(target,samples,format,width,height){
    if(!logged){send("MSAA fallback #"+id+" "+width+"x"+height+" samples="+samples+" -> 0",true);logged=true}
    return store.call(this,target,0,format,width,height);
   };
 }
 send(type+" #"+id+" "+(this.width+"x"+this.height)+" | "+gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)+" | MAX_TEXTURE_SIZE="+gl.getParameter(gl.MAX_TEXTURE_SIZE));
 }catch(e){send("Info GL "+desc(e))}
 return gl;
};
if(window.Worker)window.Worker=new Proxy(window.Worker,{construct(T,args,newTarget){
 const w=Reflect.construct(T,args,newTarget),id=++workers;
 w.addEventListener("error",e=>send("Worker #"+id+" "+e.message+" line "+e.lineno));
 w.addEventListener("messageerror",()=>send("Worker messageerror #"+id));
 return w;
}});
try{new PerformanceObserver(l=>{for(const t of l.getEntries()){long++;worst=Math.max(worst,t.duration)}}).observe({entryTypes:["longtask"]})}catch{}
function frame(){frames++;requestAnimationFrame(frame)}
requestAnimationFrame(frame);
setInterval(()=>{
 const now=performance.now(),dt=now-last,m=performance.memory;
 send("Page "+document.visibilityState+" | rAF/s "+(frames*1000/dt).toFixed(1)+" | interval "+Math.round(dt)+" ms | long tasks "+long+" max "+Math.round(worst)+" ms | contexts created "+contexts+" workers created "+workers+(m?" | JS "+Math.round(m.usedJSHeapSize/1048576)+"/"+Math.round(m.jsHeapSizeLimit/1048576)+" MiB":""),true);
 quota=12;long=worst=frames=0;last=now;
},3000);
})();
// Capture transient status and warning text without moving focus while editing.
(()=>{
 const selector='.text-warning,.bg-warning-background,[role="alert"],footer [role="status"],[aria-live="assertive"]';
 const history=[],seen=new Set();
 let panel,content,button,hide,queued=false;
 const clean=s=>(s||'').replace(/\s+/g,' ').trim().slice(0,1200);
 function refresh(){
   if(content)content.textContent=history.slice().reverse().join('\n\n');
   if(button){button.textContent='⚠ '+history.length+' · F8';button.hidden=false;clearTimeout(hide);hide=setTimeout(()=>{button.hidden=true},15000)}
 }
 function record(el){
   if(!el||el.closest('#mw5warnings'))return;
   const msg=clean(el.getAttribute('title')||el.textContent);
   if(!msg||seen.has(msg)||history.length>=80)return;
   seen.add(msg);
   const item=new Date().toLocaleTimeString()+'   '+msg;
   history.push(item);
   try{window.chrome.webview.postMessage('MW7|MESSAGE UI '+item)}catch{}
   if(!button&&document.body)mount();
   refresh();
 }
 function scan(){
   queued=false;
   for(const el of document.querySelectorAll(selector))record(el);
 }
 function mount(){
   const holder=document.createElement('div');holder.id='mw5warnings';
   const root=holder.attachShadow({mode:'open'});
   root.innerHTML=`<style>
   button{font: bold 18px Arial; background:#ffdf75;color:#191700;border:2px solid #201e18;border-radius:6px;cursor:pointer;padding:6px 12px}
   #show{position:fixed;bottom:32px;right:16px;z-index:2147483600}
   section{position:fixed;z-index:2147483601;inset:10% 8%;padding:22px;border:3px solid #ffdb66;border-radius:8px;background:#151617;color:white;overflow:auto;box-shadow:0 6px 30px #000;user-select:text}
   header{display:flex;justify-content:space-between;font:bold 24px Arial;color:#ffdf75}
   pre{font:22px/1.5 Arial;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text}
   </style><button id="show" title="Moonwell messages · F8"></button><section hidden><header>Moonwell messages<button id="close">Close</button></header><pre></pre></section>`;
   panel=root.querySelector('section');content=root.querySelector('pre');button=root.querySelector('#show');
   button.onclick=()=>{panel.hidden=false};root.querySelector('#close').onclick=()=>{panel.hidden=true};
   document.body.appendChild(holder);
 }
 window.addEventListener('keydown',e=>{
   if(!panel||!(e.key==='F8'||(e.key==='Escape'&&!panel.hidden)))return;
   if(e.altKey||e.ctrlKey||e.shiftKey||e.metaKey)return;
   e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)panel.hidden=!panel.hidden;
 },true);
 new MutationObserver(list=>{
   for(const m of list){
     if(m.type==='childList')for(const el of m.removedNodes){
       if(el.nodeType===1&&el.matches(selector))record(el);
       else if(el.nodeType===3&&m.target.nodeType===1&&m.target.matches(selector)&&clean(el.textContent)){
         const saved=document.createElement('span');saved.textContent=el.textContent;record(saved);
       }
     }
   }
   if(!queued){queued=true;setTimeout(scan,100)}
 }).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','role','title']});
 document.addEventListener('DOMContentLoaded',scan);
})();
