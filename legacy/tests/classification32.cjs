global.window={addEventListener(){}};
const assert=require('node:assert/strict');
const fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/../tech.js','utf8').replace('return {rows,keys,lines,switcher,subject,','return {inspect:()=>({context,indexFor,state:G(indexState)}),rows,keys,lines,switcher,subject,');
const N=()=>{},H=x=>({x}),G=v=>v.x,R=(v,x)=>v.x=x,pi=()=>{},Yj=x=>x;
let units=Array.from({length:650},(_,i)=>({id:String(i),name:'Unit '+i,suffix:'A',path:['Units']}));
let reads=0,ability='foo';
const PY={object:async({id})=>{reads++;return {fields:[{id:'uabi',value:id==='0'?ability:'other'}]}}};
const MW=new Function('N','H','G','R','pi','PY','Yj',src+';return MWTech')(N,H,G,R,pi,PY,Yj);
const objects={version:0};
MW.subject({map:{id:42,state:{parts:{objects}}}},{of:()=>units,shown:()=>units});
async function refresh(){
 const {context,indexFor}=MW.inspect(),key=context.key();
 if(MW.inspect().state?.key!==key)indexFor(key,context.grouped(units));
 while(!MW.inspect().state.ready)await new Promise(ok=>setTimeout(ok,1));
 return MW.inspect().state
}
async function edit(kind,field){
 await MW.setFields(kind,'0',[{field}],async()=>{objects.version++;units=units.map(u=>({...u}))});
 return refresh()
}
(async()=>{
 const first=await refresh();assert.equal(reads,650);
 for(const [kind,field] of [['upgrade','gar1'],['upgrade','gnam'],['unit','ugol'],['ability','aart'],['unit','umvs'],['unit','uhpm']]){
  assert.equal(await edit(kind,field),first);assert.equal(reads,650)
 }
 ability='bar';const second=await edit('unit','uabi');assert.equal(reads,651);assert(second.byId.has('bar'));assert(!second.byId.has('foo'));
 units[0].suffix='B';units[1].suffix='B';const third=await edit('unit','unsf');assert.equal(reads,651);assert(third.byId.get('bar').has('b'));
 objects.version++;await refresh();assert.equal(reads,1301);
 console.log('OK: 650 initial, 0 unrelated, 1 link, 0 suffix, 650 external revision');
})().catch(err=>{console.error(err);process.exitCode=1});
