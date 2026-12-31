"""Check all 24 tower permutations at five source positions in both views."""
import itertools, re, sys
from playwright.sync_api import sync_playwright
from pathlib import Path as P
d=P(__file__).resolve().parents[1]
js=(d/'tech.js').read_text(encoding='utf-8').replace("return {page:{id:'showTechTree'","return load;return {page:{id:'showTechTree'")
import json
data={'htow':dict(utra='work',uupt='hkee'),'hkee':dict(utra='work',uupt='hcas'),'hcas':dict(utra='work',ureq='halt'),'hars':dict(ureq='hkee'),'hsto':dict(uupt='h021,hgtw,hatw,cool'),'cool':dict(uupt='iced'),'work':dict(ubui='hbla,hshy,hars,hsto,hbar,hfar,hlum,hvlt,halt,htow')}
for x in 'h021 hgtw hatw iced hbla hshy hbar hfar hlum hvlt halt h027 hors'.split():data[x]={}
stub="""
const N=()=>{},H=x=>x,G=x=>x,R=()=>{},Yj=x=>x,$c=()=>null,Qc=()=>null;
const data="""+json.dumps(data)+""";
const PY={object:async({id})=>({fields:Object.entries(data[id]).map(([id,value])=>({id,value}))})};
const items=Object.keys(data).map(id=>({id,name:id,kind:['barr','iron'].includes(id)?'upgrade':id==='spell'?'ability':'unit',path:[id!=='work'?'Buildings':'Units']}));
const lists={find:(k,id)=>items.find(x=>x.kind===k&&x.id===id),caughtUp:async()=>{}};
const g={k:'dwarf',name:'Dwarf',items:items.filter(i=>i.kind==='unit'&&i.id!=='tank')};
"""
towers=['h021','hgtw','hatw','cool']
def seg(line):
 points=[]
 for c,v in re.findall(r'([MVH ]+)(-?[0-9.]+)',line):
  if c=='M':x=float(v)
  elif c==' ':y=float(v);points.append((x,y))
  elif c.strip()=='V':y=float(v);points.append((x,y))
  else:x=float(v);points.append((x,y))
 return list(zip(points,points[1:]))
def crosses(a,b):
 return any(x1==x2 and y3==y4 and min(y1,y2)<=y3<=max(y1,y2) and min(x3,x4)<=x1<=max(x3,x4) for (x1,y1),(x2,y2) in a for (x3,y3),(x4,y4) in b)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None)
 for compact in ['0','1']:
  p=b.new_page(viewport={'width':1918,'height':1000})
  p.route('https://test.local/**',lambda r:r.fulfill(body='<section class="mwPage" style="height:940px"><div></div></section>',content_type='text/html'))
  p.goto('https://test.local/')
  p.add_style_tag(content=(d/'tech.css').read_text(encoding='utf-8'))
  p.evaluate("localStorage.setItem('mw.tech.poster','"+compact+"');localStorage.setItem('mw.tech.zoom','60')")
  p.evaluate("()=>{"+stub+js+"""window.run=async row=>{localStorage.setItem('mw.tech.races.v4.test',JSON.stringify([row]));document.body.innerHTML='<section class="mwPage" style="height:940px"><div></div></section>';await MWTech.subject({map:{id:'test'}},lists)(g,'test',document.querySelector('.mwPage'),()=>true);return [...document.querySelectorAll('path[data-from=hsto]')].map(e=>[e.dataset.to,e.getAttribute('d'),parseInt(document.querySelector('[data-id="'+e.dataset.to+'"]').style.gridColumn)])}}""")
  hits=0;count=0
  for source in [2,1,3,4,0]:
   for perm in itertools.permutations(towers):
    columns={name:i+1 for i,name in enumerate(perm)}
    columns.update(hsto=source,iced=columns['cool'],hars=7)
    row=dict(k='@layout:["dwarf"]',name='',steps=[],rows={},columns=columns,origin=5,hidden=[],pairs=[],muted=['["halt","hcas","req"]'])
    result=p.evaluate('r=>window.run(r)',row)
    assert len(result)==4 and tuple(x[0] for x in sorted(result,key=lambda t:t[2]))==perm,result
    if not count:print(result)
    hits+=sum(crosses(seg(a[1]),seg(b[1])) for a,b in itertools.permutations(result,2));count+=1
  print(compact,count,hits)
  assert count==120 and hits==0
  p.close()
