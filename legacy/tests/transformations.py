"""Check chained transformations with and without a mandatory prerequisite."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
js = (root / 'tech.js').read_text(encoding='utf-8').replace(
    "return {page:{id:'showTechTree'", "return load;return {page:{id:'showTechTree'")
stub = """
const N=()=>{}, H=x=>x, G=x=>x, R=()=>{}, Yj=x=>x, $c=()=>null, Qc=()=>null;
const PY={object:async({id})=>({fields:Object.entries(data[id]).map(([id,value])=>({id,value}))})};
const items=Object.keys(data).map(id=>({id,name:id,kind:id.startsWith('R')?'upgrade':
    id.startsWith('Sca')?'ability':'unit',path:[id==='htow'?'Buildings':'Units']}));
const lists={find:(k,id)=>items.find(x=>x.kind===k&&x.id===id),caughtUp:async()=>{}};
const g={k:'orc',name:'Orc',items:items.filter(i=>i.kind==='unit')};
g.phases=['','R001','R002'].map((gate,j)=>({gate,group:{name:gate,k:'p'+j,
    items:g.items.filter(x=>(['temp','last'].includes(x.id)?2:x.id==='next'?1:0)===j)}}));
"""
data = dict(htow=dict(utra='work'), work=dict(ubui='htow',uabi='Sca1'),
            next=dict(uabi='Sca2'), temp=dict(uabi='Sca3'), last={},
            Sca1=dict(Cha1='next',areq='R001'), Sca2=dict(Cha1='temp',areq='R002'),
            Sca3=dict(Cha1='last',areq='R001'), R001={}, R002={})

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None)
    for compact in ('0','1'):
        for mandatory in (True,False):
            data['R002'] = dict(greq='R001') if mandatory else {}
            page = browser.new_page()
            page.route('https://test.local/**',lambda r:r.fulfill(
                body='<section class="mwPage" style="height:940px"><div></div></section>',content_type='text/html'))
            page.goto('https://test.local/')
            page.add_style_tag(content=(root/'tech.css').read_text(encoding='utf-8'))
            page.evaluate("v=>localStorage.setItem('mw.tech.poster',v)",compact)
            page.evaluate("async data=>{"+stub+js+"""
                await MWTech.subject({map:{id:'test'}},lists)(g,'test',document.querySelector('.mwPage'),()=>true)
            }""", data)
            chain = page.locator('.mwCard[data-id=htow] .mwChain')
            expected = ['unit:work','unit:next'] + ([] if mandatory else ['unit:temp']) + ['unit:last']
            assert chain.locator('.mwLink').evaluate_all('ns=>ns.map(n=>n.dataset.key)') == expected
            assert chain.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            assert page.locator('.mwGate').count() == len(expected)-1
            page.close()
