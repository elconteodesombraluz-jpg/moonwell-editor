using System.Diagnostics;
using System.Text;
namespace MoonwellEditor.App;
internal static class Report
{
    static readonly object gate=new();
    static StreamWriter? output;
    static System.Threading.Timer? timer;
    static volatile (int id,string kind)[] processes=[];
    static readonly Dictionary<int,double> previous=new();
    static long last=Environment.TickCount64, ping=Environment.TickCount64;
    static int busy,requests,errors,pending,slow,details;
    static long bytes;
    public static void Start()
    {
        try {
            var name=$"Moonwell_TEST7_{DateTime.Now:yyyyMMdd_HHmmss}.txt";
            output=new StreamWriter(new FileStream(Path.Combine(AppContext.BaseDirectory,name),FileMode.CreateNew,FileAccess.Write,FileShare.ReadWrite),new UTF8Encoding(true)){AutoFlush=true};
            Log($"Moonwell 0.4.1 TEST7 | {DateTime.Now:yyyy-MM-dd} | {Environment.OSVersion} | CLR {Environment.Version} | logical CPUs {Environment.ProcessorCount}");
            Log("Interval samples. Private memory in MiB and CPU as a percentage of total capacity. JS reports time since last signal.");
            timer=new System.Threading.Timer(_=>Sample(),null,1000,3000);
            AppDomain.CurrentDomain.UnhandledException+=(_,e)=>Log("FATAL "+e.ExceptionObject);
            TaskScheduler.UnobservedTaskException+=(_,e)=>Log("Task "+e.Exception);
        } catch(Exception e){Console.Error.WriteLine(e);}
    }
    public static void Log(string text)
    {
        lock(gate) try {
            if(output==null)return;
            var user=Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
            if(user.Length>2)text=text.Replace(user,"%USERPROFILE%",StringComparison.OrdinalIgnoreCase);
            output.WriteLine($"{DateTime.Now:HH:mm:ss.fff} {text[..Math.Min(text.Length,1800)].Replace('\r',' ').Replace('\n',' ')}");
        } catch(Exception){output=null;}
    }
    public static void SetProcesses((int id,string kind)[] list){processes=list;}
    public static bool Message(string s){
        if(!s.StartsWith("MW7|",StringComparison.Ordinal))return false;
        Interlocked.Exchange(ref ping,Environment.TickCount64);
        Log(s[4..]);return true;
    }
    public static void Begin()=>Interlocked.Increment(ref pending);
    public static void End(string path,int length,long ms){
        Interlocked.Decrement(ref pending); Interlocked.Increment(ref requests);
        if(length<0)Interlocked.Increment(ref errors);else Interlocked.Add(ref bytes,length);
        if(ms>=500)Interlocked.Increment(ref slow);
        if(path.StartsWith("/terrain/")||((length<0||ms>=500)&&Interlocked.Increment(ref details)<=8))
            Log($"Read {path} {(length<0?"absent":length+" bytes")} {ms} ms");
    }
    static void Sample(){
        if(Interlocked.Exchange(ref busy,1)!=0)return;
        try{
            long now=Environment.TickCount64,dt=Math.Max(1,now-last);last=now;
            var line=new StringBuilder($"JS {now-Interlocked.Read(ref ping)} ms | reads {Interlocked.Exchange(ref requests,0)} ({Interlocked.Exchange(ref bytes,0)/1048576.0:F1} MiB), missing {Interlocked.Exchange(ref errors,0)}, >=500ms {Interlocked.Exchange(ref slow,0)}, pending {pending} | GC {GC.GetTotalMemory(false)>>20} MiB");
            Interlocked.Exchange(ref details,0);
            foreach(var (id,kind) in processes.Prepend((Environment.ProcessId,"Moonwell"))){
                try{
                    using var p=Process.GetProcessById(id);
                    if(id!=Environment.ProcessId&&!p.ProcessName.Equals("msedgewebview2",StringComparison.OrdinalIgnoreCase))continue;
                    var cpu=p.TotalProcessorTime.TotalMilliseconds;
                    line.Append($" | {kind}#{id} {p.PrivateMemorySize64>>20}M");
                    if(previous.TryGetValue(id,out var before))line.Append($" {100*(cpu-before)/dt/Environment.ProcessorCount:F1}%");
                    previous[id]=cpu;
                }catch(Exception){}
            }
            Log(line.ToString());
        }catch(Exception e){Log(e.Message);}finally{Volatile.Write(ref busy,0);}
    }
    public static void Finish(){timer?.Dispose();Sample();Log("Normal exit");}
}
