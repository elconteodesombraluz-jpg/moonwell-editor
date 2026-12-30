"""Rebuild the TEST7 desktop assembly with the English extensions."""
from pathlib import Path
import argparse, subprocess, shutil
parser = argparse.ArgumentParser()
parser.add_argument("csc", type=Path, help="Roslyn 5.0 csc.dll")
parser.add_argument("--dotnet", default=shutil.which("dotnet") or "dotnet")
parser.add_argument("stock", type=Path, help="Clean MoonwellEditor 0.3.1 x64 directory")
parser.add_argument("runtime", type=Path, help="Extracted Windows Desktop Runtime x64")
parser.add_argument("sdk", type=Path, help="Directory with WebView2 1.0.1518.46 DLLs and notices")
parser.add_argument("destination", type=Path, help="New directory")
args = parser.parse_args()
here = Path(__file__).resolve().parent
import hashlib
app = args.destination.resolve()
stock = args.stock.resolve()
if app.exists() or stock in app.parents or args.runtime.resolve() in app.parents or here in app.parents:
    raise SystemExit("Use a new folder outside the input folders.")
asset = 'assets/index-DCal6SU8.js'
for name,digest in [(asset,'ef4dcbecb3582e9793d095306e584e0cf46db5d9feb88de82c2d864cb3860df9'),('index.html','5cad2e9ef1e8a9237ba5e5c7d9a0dca7e0155e8af7633a3dd523fbd96e2b1d6a')]:
    if hashlib.sha256((stock/'wwwroot'/name).read_bytes()).hexdigest()!=digest:
        raise SystemExit('Expected the original Windows x64 release of Moonwell Editor 0.3.1')
app.mkdir(parents=True)
for path in stock.iterdir():
    if path.suffix.lower() in ('.dll','.txt','.exe') and path.name not in ('MoonwellEditor.dll','Smoke.dll','bench.dll'):
        shutil.copy(path,app)
shutil.copytree(stock/'wwwroot',app/'wwwroot')
shutil.copytree(args.runtime,app/'runtime')
for name in ['Microsoft.Web.WebView2.'+x+'.dll' for x in ('WinForms','Wpf','Core')]+['WebView2Loader.dll','WebView2-LICENSE.txt','WebView2-NOTICE.txt']:
    shutil.copy(args.sdk/name,app)
native = app/'runtimes/win-x64/native'
native.mkdir(parents=True)
shutil.copy(app/'WebView2Loader.dll',native)
deps='MoonwellEditor.deps.json'
(app/deps).write_text((stock/deps).read_text(encoding='utf-8').replace('1.0.4314.35','1.0.1518.46'),encoding='utf-8')
shutil.copy(here/'runtimeconfig.json',app/'MoonwellEditor.runtimeconfig.json')
shutil.copy(here/'Moonwell.cmd',app)

src = here / "src"
output = app
output.mkdir(exist_ok=True)
exclude = ["Native", "_cor3", "coreclr", "clrjit", "hostpolicy", "hostfxr",
           "mscord", "clrgc", "mscorrc", "msquic", "dbgshim", "clretwrc"]
refs = {p.name:p for p in (app/"runtime/shared").glob("*/*/*.dll")
        if not any(x in p.name for x in exclude)}
refs.update({p.name:p for p in app.glob("*.dll") if p.name not in
             ["MoonwellEditor.dll","WebView2Loader.dll","Microsoft.Web.WebView2.Wpf.dll"]})
opts = ["-nologo", "-t:winexe", "-unsafe", "-nullable:enable", "-optimize+",
        '-out:"'+str(output/"MoonwellEditor.dll")+'"']
opts += ['-r:"'+str(p)+'"' for p in refs.values()]
opts += ['"'+str(p)+'"' for p in sorted(src.glob("*.cs"))]
rsp = output / "compile.rsp"
rsp.write_text("\n".join(opts)+"\n", encoding="utf-8-sig")
subprocess.run([args.dotnet, str(args.csc.resolve()), "@"+str(rsp)],check=True)
rsp.unlink()
web = app / 'wwwroot'
js = (web/asset).read_text(encoding='utf-8')
html = (web/'index.html').read_text(encoding='utf-8')
start = js.index('vi=class{')
end = js.index(';function yi(e)',start)
js = js[:start]+'''vi=class{active=0;queue=[];async read(path,use,{signal,turn}={}){
if(this.active>=12)await new Promise(ok=>this.queue[turn==='later'?'push':'unshift'](ok));else this.active++;
try{const r=await fetch('https://game.moonwelleditor'+path,{signal});return r.ok?use(new Uint8Array(await r.arrayBuffer())):null}
finally{if(this.queue.length)this.queue.shift()();else this.active--}
}}'''+js[end:]
# Keep on-demand compilation in Kg, skip speculative compilation in Wg.
js = js.replace('function Wg(e,t){for(let n of Bg)Ug(e,n,t)}','function Wg(e,t){}')
for scene,mode in [('a','n'),('i','e.mode')]:
    call = 'let '+scene+'=await n7.scene({mode:'+mode+'});'
    js = js.replace(call,'window.chrome?.webview?.postMessage("MW7|Requested mode: "+'+mode+');'+call+
                    'window.chrome?.webview?.postMessage("MW7|Effective mode: "+'+scene+'.mode);')
html = html.replace('<head>','<head><script src="./win7.js?v=7"></script>').replace(asset,asset+'?v=7')

for name in ['win7.js','reading.js']:
    shutil.copy(here/name,web)
html=html.replace('</head>','<script defer src="./reading.js"></script></head>')
for f,r in [
('function gse(e){',(here/'tech.js').read_text(encoding='utf-8')+'\nfunction gse(e){'),
('PX(e,t),G1(e)','PX(e,t),MWTech.subject(e,t),G1(e)'),
('function ml(e,t){','function ml(e,t){if(t.mwFolder)return MWTech.keys(t);'),
('function hl(e,t,n,r){','function hl(e,t,n,r){if(e[0]?.mwFolder)return MWTech.lines(e,n.trim().toLowerCase(),r);'),
('W(()=>G(a).shown(n().kind))','W(()=>MWTech.rows(G(a).shown(n().kind),n().kind))'),
('var _=KY(),v=K(_),b=K(v);Dt(b),X(v);','var _=KY(),v=K(_),b=K(v);Dt(b),X(v);MWTech.switcher(v,n);')]:
 if js.count(f)!=1: raise RuntimeError(f)
 js=js.replace(f,r)

html=html.replace(asset+'?v=7',asset+'?v=tech5-en').replace('</head>','<style>'+(here/'tech.css').read_text(encoding='utf-8')+'</style></head>')
(web/asset).write_bytes(js.encode())
(web/'index.html').write_bytes(html.encode())
print('Built',app/'Moonwell.cmd')
