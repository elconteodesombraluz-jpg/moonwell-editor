using System;
using System.IO;
using System.Linq;
using System.Text;
class RestoreTree {
 static string Store(string p)=>Path.Combine(p,"Local Storage","leveldb");
 static void Verify(string p){
  string name=File.ReadAllText(Path.Combine(p,"CURRENT")).Trim();
  if(!name.StartsWith("MANIFEST-")||!name.Skip(9).All(char.IsDigit)||!File.Exists(Path.Combine(p,name))||
     !Directory.GetFiles(p).Any(f=>(f.EndsWith(".ldb")||f.EndsWith(".log"))&&new FileInfo(f).Length>0))
   throw new IOException("Incomplete local storage: "+p);
 }
 static int Main(string[] args){
  try{
   var root=Path.GetFullPath(args[0]);
   string old=Path.Combine(root,"Win7-Test6","WebView2");
   string dest=Path.Combine(root,"Win7-050-v38-Restored");
   string marker="source.txt";
   if(Directory.Exists(dest)){
    string rel=File.ReadAllText(Path.Combine(dest,marker));
    Verify(Store(Path.Combine(dest,"WebView2",rel)));
    Console.WriteLine("Using existing recovered profile. No data copied.");
    return 0;
   }
   var paths=new[]{Path.Combine("EBWebView","Default"),"Default"}.Where(r=>File.Exists(Path.Combine(Store(Path.Combine(old,r)),"CURRENT"))).ToArray();
   if(paths.Length!=1)throw new IOException("Expected one WebView2 Local Storage database in "+old+" - found "+paths.Length);
   string source=Store(Path.Combine(old,paths[0]));
   Verify(source);
   string tmp=dest+".tmp-"+Guid.NewGuid().ToString("N");
   string target=Store(Path.Combine(tmp,"WebView2",paths[0]));
   Directory.CreateDirectory(target);
   Console.WriteLine("Reading "+source);
   using(var guard=File.Exists(Path.Combine(source,"LOCK"))?File.Open(Path.Combine(source,"LOCK"),FileMode.Open,FileAccess.Read,FileShare.None):null){
    foreach(string f in Directory.GetFiles(source)){
     var name=Path.GetFileName(f);
     if(name=="LOCK"||name=="LOG"||name=="LOG.old")continue;
     var to=Path.Combine(target,name);
     File.Copy(f,to);
     if(!File.ReadAllBytes(f).SequenceEqual(File.ReadAllBytes(to)))throw new IOException("Verification failed: "+name);
    }
    Verify(target);
   }
   File.WriteAllText(Path.Combine(tmp,marker),paths[0]);
   Directory.Move(tmp,dest);
   Console.WriteLine("Verified storage copy in "+dest+". Check saved views in the editor.");
   return 0;
  }catch(Exception e){Console.Error.WriteLine(e.Message);return 1;}
 }
}
