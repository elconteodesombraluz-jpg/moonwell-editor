(()=>{
if(window.top!==window||location.origin!=='https://app.moonwelleditor.localhost')return;
const key='mw-lecture-v1',base={text:14,zoom:0,contrast:true,wide:true,mark:true};
let st={...base};
try{const a=JSON.parse(localStorage.getItem(key));for(const k in base)if(typeof a?.[k]===typeof base[k])st[k]=a[k]}catch{}
const root=document.documentElement;
const init=()=>{
const style=document.createElement('style');document.head.append(style);
const host=document.createElement('div');host.id="mwLecture";host.lang="fr";document.body.append(host);
const ui=host.attachShadow({mode:'open'});
ui.innerHTML=`<style>
:host{color-scheme:dark;font:18px/1.35 "Segoe UI",Arial,sans-serif}
dialog{background:#121923;color:#f2f6ff;border:1px solid #7998b9;box-shadow:0 12px 50px #000b;border-radius:12px;width:min(440px,85vw);max-height:85vh;overflow:auto;padding:20px;box-sizing:border-box}
dialog::backdrop{background:#02081470}
h2{font-size:23px;margin:0 0 16px}
label{display:flex;align-items:center;gap:12px;margin:12px 0;cursor:pointer}
select,button{font:inherit;color:white;border:1px solid #8195ac;background:#223044;padding:6px 10px;border-radius:6px}
select{margin-left:auto;max-width:55%}button{cursor:pointer}input{width:21px;height:21px;accent-color:#7dded1;margin:0}
button:hover,select:hover{background:#354a62} :focus-visible{outline:3px solid #ffdb70;outline-offset:3px}
p{font-size:16px;color:#cfdfec;margin:16px 0}
nav{display:flex;gap:10px;justify-content:space-between;margin-top:18px}
#close{background:#92eddb;color:#12242c;font-weight:bold}
#lens{position:fixed;left:4vw;right:4vw;z-index:2147483645;background:#0a1019;color:white;font:600 25px/1.4 "Segoe UI",Arial,sans-serif;border:2px solid #ffda7c;border-radius:9px;padding:12px 18px;pointer-events:none;overflow-wrap:anywhere;max-height:32vh;overflow:hidden;white-space:pre-line}
</style>
<dialog aria-labelledby="titre"><h2 id="titre">Reading options</h2>
<label>Text<select id="text"><option value="12">Original</option><option value="13">+ 8 %</option><option value="14">+ 17 %</option><option value="15">+ 25 %</option><option value="16">+ 33 %</option></select></label>
<label>Interface zoom<select id="zoom"><option value="0">Default</option>${[110,120,125,130,140,150,160].map(n=>'<option value="'+n+'">'+n+' %</option>').join('')}</select></label>
<label><input id="contrast" type="checkbox">High contrast</label>
<label><input id="wide" type="checkbox">Wider object list</label>
<label><input id="mark" type="checkbox">Highlight hovered rows</label>
<p>Hold Alt over a row or object to magnify it. Press F9 to reopen this panel. Choose Default to follow the editor zoom.</p>
<p id="alert" role="status" hidden></p>
<nav><button id="reset">Restore defaults</button><button id="close">Done</button></nav>
</dialog><div id="lens" hidden></div>`;
const $=id=>ui.getElementById(id),dialog=ui.querySelector('dialog'),lens=$('lens');
function apply(){
 const n=[12,13,14,15,16].includes(st.text)?st.text:14;
 const zoom=[110,120,125,130,140,150,160].includes(st.zoom)?st.zoom:0;
 st.zoom=zoom;for(const k in st){if(typeof st[k]==='boolean')$(k).checked=st[k];else $(k).value=st[k]}
 style.textContent=`
 ${n>12?`body{font-size:${n}px;line-height:${Math.max(n+2,16)}px}
 body #app{--text-mono-fontSize:${n-0.5}px;--text-small-fontSize:${n-1}px;--text-title-fontSize:${n+1}px;--text-mono-lineHeight:${n+2}px;--text-title-lineHeight:${n+4}px}
 #app [data-area=stage] [style*="--names"] [role=group].grid{min-height:${n*2}px}
 #app [data-area=stage] [style*="--names"] [role=group].grid>:nth-child(2){overflow-wrap:anywhere}
 #app [role=treeitem] .truncate{min-width:0}
 #app [role=treeitem] .font-mono{flex-shrink:0}
 #app footer, #app header{font-size:min(${n}px,13px)}
 @media(max-width:1150px){#app header,#app footer,#app [data-area=toolbar]{font-size:12px}}
 ` : ''}
 ${st.contrast?`
 :root:not([data-scheme="light"]) #app{color:#f0f4fc;--text-soft:#f0f4fc;--text-normal:#ffffff;--text-muted:#d8e2f0;--text-faint:#baccdf;--line-faint:#414959;--background-selection:#254e69;--background-raised:#2a3848;--accent-text:#97edf6}
 :root:not([data-scheme="light"]) #app .text-changed{color:#ffdc81!important}
 :root:not([data-scheme="light"]) #app .text-warning{color:#ffb5a2!important}
 :root:not([data-scheme="light"]) #app [role=group][data-changed=true]>:first-child{background-color:#ffce60}
 :root[data-scheme=light] #app{color:#121828;--text-soft:#121828;--text-normal:#080b10;--text-muted:#27364a;--text-faint:#3d4a5d;--line-faint:#8b919a}
 #app [aria-selected=true][role=treeitem]{box-shadow:inset 4px 0 #53def8}
 #app :focus-visible{outline:2px solid #35b5d8!important;outline-offset:-2px}
 `:''}
 ${st.mark?`#app [data-area] :is([role=treeitem],[role=group].grid):hover{box-shadow:inset 0 0 0 2px #52cde4;background-image:linear-gradient(#41c6ef1c,#41c6ef1c)}`:''}
 #mwLobbyButton,#mwReadButton{flex:none;color:#b6f3ff;background:#172d3a;border:1px solid #59869b;border-radius:4px;padding:1px 8px;cursor:pointer;font:600 14px/19px "Segoe UI",sans-serif}
 #mwLobbyButton:hover,#mwReadButton:hover{background:#315265}
 `;
 try{window.chrome.webview.postMessage('MW7|LectureZoom='+zoom)}catch{}
 try{localStorage.setItem(key,JSON.stringify(st))}catch{$('alert').hidden=false;$('alert').textContent='Temporary settings only.'}
 layout();
}
const wide=document.createElement('style');document.head.append(wide);
let last='';
function layout(){
 const main=document.querySelector('#app main');
 let rule='';
 if(st.wide&&main?.querySelector('[aria-label="Filter objects"]')&&innerWidth>=1050){
 const cols=main.style.gridTemplateColumns;
 const m=cols.match(/^minmax\(150px,\s*([\d.]+)px\)/);
 if(m){
 const w=Math.min(Math.round(innerWidth*.29),Math.max(+m[1],Math.round(Math.min(390,innerWidth*.24))));
 if(w>+m[1])rule='#app main{grid-template-columns:'+cols.replace(m[0],'minmax(150px, '+w+'px)')+'!important}';
 }
 }
 if(rule!==last){last=rule;wide.textContent=rule}
 const foot=document.querySelector('#app footer');
 if(foot&&!document.getElementById('mwLobbyButton')){
 const btn=document.createElement('button');btn.type='button';btn.id='mwLobbyButton';btn.textContent='Lobby · F7';btn.title='Lobby preview';btn.onclick=openLobby;foot.prepend(btn)
 }
 if(foot&&!document.getElementById('mwReadButton')){
 const b=document.createElement('button');b.type='button';b.id='mwReadButton';b.textContent='Aa · F9';b.title='Reading options';b.setAttribute('aria-label','Reading options');b.onclick=toggle;foot.prepend(b)
 }
}
function openLobby(){
 if(document.querySelector('dialog[open]'))return;
 lens.hidden=true;window.chrome.webview.postMessage("MWLobbyOpen")
}
window.mwLobbySaved=msg=>{
 document.getElementById('mwLobbyToast')?.remove();
 const t=document.createElement('div');t.id='mwLobbyToast';t.textContent=msg;
 t.style.cssText='position:fixed;bottom:48px;left:18px;padding:12px 18px;font:600 18px "Segoe UI",sans-serif;color:white;background:#154c45;border:1px solid #85ead9;border-radius:6px;pointer-events:none;z-index:2147483646';
 document.body.append(t);setTimeout(()=>t.remove(),4500)
};
function toggle(){lens.hidden=true;if(dialog.open)dialog.close();else if(!document.querySelector('dialog[open]'))dialog.showModal()}
for(const k in base)$(k).onchange=()=>{st[k]=typeof base[k]==='boolean'?$(k).checked:Number($(k).value);apply()};
$('reset').onclick=()=>{st={text:12,zoom:0,contrast:false,wide:false,mark:false};apply()};
$('close').onclick=()=>dialog.close();
let target,y=0;
function show(){
 const row=target?.closest?.('[role=treeitem],[role=group].grid,[data-area] .truncate');
 if(!row||dialog.open){lens.hidden=true;return}
 const text=[...row.children].map(c=>c.matches('input,textarea')?c.value:c.innerText?.trim()||c.querySelector('input,textarea')?.value).filter(Boolean).join('   •   ')||row.innerText;
 if(!text)return;
 lens.textContent=text.slice(0,800);lens.style.top=y>innerHeight/2?'4vh':'auto';lens.style.bottom=y>innerHeight/2?'auto':'4vh';lens.hidden=false;
}
window.addEventListener('keydown',e=>{
 if(e.key==='F7'&&!e.altKey&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)openLobby();return}
 if(e.key==='F9'&&!e.altKey&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toggle();return}
 if(e.key==='Alt'&&!e.repeat)show();
 if(dialog.open){if(e.key==='Escape'){dialog.close();e.preventDefault()}e.stopImmediatePropagation()}
},true);
window.addEventListener('pointermove',e=>{target=e.target;y=e.clientY;if(e.altKey)show();else lens.hidden=true},{passive:true});
window.addEventListener('keyup',e=>{if(e.key==='Alt')lens.hidden=true},true);
window.addEventListener('blur',()=>lens.hidden=true);
window.addEventListener('resize',layout);
let queued=false;const refresh=()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;layout()})}};
new MutationObserver(refresh).observe(document.getElementById('app'),{childList:true,subtree:true});
apply();
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
