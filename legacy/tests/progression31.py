from playwright.sync_api import sync_playwright
from pathlib import Path as P
import os
d=P(__file__).resolve().parents[1]
js=(d/'tech.js').read_text(encoding='utf-8').replace("return {page:{id:'showTechTree'","return load;return {page:{id:'showTechTree'")
stub="""
const N=()=>{},H=x=>x,G=x=>x,R=()=>{},Yj=x=>x,$c=()=>null,Qc=()=>null;

const data={hall:{utra:'work',udep:'TWN1',uupt:'keep'},keep:{udep:'TWN2',uupt:'cast'},cast:{udep:'TWN3',uupt:'high'},high:{udep:'TWN4'},work:{ubui:'hall,red1'},red1:{uupt:'drag',uabi:'axy1'},blk1:{uupt:'drag',uabi:'axy2'},end1:{uupt:'drag'},drag:{ureq:'R004'},axy1:{areq:'R001',Cha1:'blk1'},axy2:{areq:'R004',Cha1:'end1'},axy3:{areq:'R002',Cha1:'fake'},fake:{},R001:{greq:'TWN2'},R002:{greq:'TWN3,R001'},R003:{greq:'R002'},R004:{greq:'R003,TWN4'}};
const PY={object:async({id})=>({fields:Object.entries(data[id]).map(([id,value])=>({id,value}))})};
const items=Object.keys(data).map(id=>({id,name:'Example',baseId:id.startsWith('axy')?'magic':['red1','blk1','end1'].includes(id)?'red1':null,kind:id.startsWith('R')?'upgrade':id.startsWith('axy')?'ability':'unit',path:[id==='work'?'Units':'Buildings']}));
const lists={of:k=>items.filter(x=>x.kind===k),find:(k,id)=>items.find(x=>x.kind===k&&x.id===id),caughtUp:async()=>{}};
const g={k:'dwarf',name:'Dwarf',items:items.filter(i=>i.kind==='unit'&&!['fake'].includes(i.id))};
"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for compact in ['0','1']:
  for change,expected in [
    ("data.red1.uabi='axy1,axy2'",'chain'),
    ("data.red1.uabi='axy2'",'infer'),
    ("data.red1.uabi='axy2';data.R003.greq='TWN3'",'optional'),
    ("data.red1.uabi='axy2';data.axy3.Cha1='blk1'",'ambiguous'),
    ("data.red1.uabi='axy1,axy2';data.axy1.arqa='2'",'parallel'),
    ("data.red1.uabi='axy1,axy2';data.R003.greq='TWN3'",'parallel'),
    ("data.red1.uabi='axy1,axy2';data.axy1.arqa='2';data.R002.grqc='1,2'",'chain'),
    ("data.red1.uabi='axy2';items.find(x=>x.id==='blk1').baseId='other'",'unrelated'),
    ("data.red1.uabi='axy2';data.axy1.Cha1='fake'",'no-evidence'),
    ("data.red1.uabi='axy1,axy2';data.blk1.uabi='axy3';data.fake={uabi:'axy2'}", 'long'),
    ]:
   p=b.new_page(viewport={'width':1550,'height':1000})
   p.route('https://test.local/**',lambda r:r.fulfill(body='<section class="mwPage" style="height:940px"><div></div></section>',content_type='text/html'))
   p.goto('https://test.local/')
   p.add_style_tag(content=(d/'tech.css').read_text(encoding='utf-8'))
   p.evaluate("localStorage.setItem('mw.tech.poster','"+compact+"')")
   p.evaluate("async()=>{"+stub+change+";"+js+"""await MWTech.subject({map:{id:'test'}},lists)(g,'test',document.querySelector('.mwPage'),()=>true)}""")
   p.wait_for_timeout(175)
   paths=p.locator('path[data-from]').evaluate_all('ns=>ns.map(n=>[n.dataset.from,n.dataset.to])')
   print(expected,paths)
   assert (['red1','end1'] in paths)==(expected not in ('chain','infer','long'))
   assert (['red1','blk1'] in paths)==(expected in ('chain','infer','parallel','long'))
   if expected=='long':assert ['blk1','fake'] in paths and ['fake','end1'] in paths
   else:assert ['blk1','end1'] in paths
   assert bool(p.locator('path[data-inferred]').count())==(expected=='infer')
   p.close()
