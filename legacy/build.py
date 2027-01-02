"""Rebuild the Moonwell 0.5.0 Win7 host and English extensions."""
from pathlib import Path
import argparse, subprocess, shutil
parser = argparse.ArgumentParser()
parser.add_argument("csc", type=Path, help="Roslyn 4.14 csc.dll")
parser.add_argument("--dotnet", default=shutil.which("dotnet") or "dotnet")
parser.add_argument("stock", type=Path, help="Clean MoonwellEditor 0.5.0 x64 directory")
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
asset = 'assets/index-50WIg8lw.js'
for name,digest in [(asset,'349f559c1606f2224086babd989ac087a8725b11eb0b1b936fc6768cbeaf0448'),('index.html','0d05e5b3abee25195d4e5508e4341de8b037c7d0aa675cc0058bea83e3d062af')]:
    if hashlib.sha256((stock/'wwwroot'/name).read_bytes()).hexdigest()!=digest:
        raise SystemExit('Expected the original Windows x64 release of Moonwell Editor 0.5.0')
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
from ui import patch
patch(here,stock,app)


# Build the optional recovery launcher separately from the editor host.
recovery = [arg for arg in opts if arg.startswith('-r:')]
recovery += ['-nologo','-t:exe','-optimize+', '-out:"'+str(app/'RestoreTree.dll')+'"', '"'+str(here/'RestoreTree.cs')+'"']
rsp.write_text("\n".join(recovery)+"\n", encoding="utf-8-sig")
subprocess.run([args.dotnet, str(args.csc.resolve()), "@"+str(rsp)],check=True)
rsp.unlink()
for name in ['Moonwell-Restore.cmd','RestoreTree.runtimeconfig.json','START-HERE.txt']:
    shutil.copy(here/name,app)
