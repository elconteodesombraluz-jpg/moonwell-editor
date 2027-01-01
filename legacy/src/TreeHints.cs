using System.Text;
using System.Text.RegularExpressions;
using War3Net.IO.Mpq;

namespace MoonwellEditor.App;

// Read only the saved map's constants and literal GUI startup lists. Never execute JASS.
internal static class TreeHints
{
    static string Read(Stream s, int max)
    {
        if (s.Length > max) return "";
        using var reader = new StreamReader(s, Encoding.UTF8);
        return reader.ReadToEnd();
    }
    internal static object From(string path)
    {
        var tiers = new Dictionary<string,string[]>();
        var races = new List<object>();
        try
        {
            using var archive = Directory.Exists(path) ? null : MpqArchive.Open(path);
            string FileText(string name, int max)
            {
                try
                {
                    using Stream file = archive == null ? File.OpenRead(Path.Combine(path,name)) : archive.OpenFile(name);
                    return Read(file,max);
                }
                catch (Exception ex) when (ex is not OutOfMemoryException) { return ""; }
            }
            string section="";
            foreach (var raw in FileText("war3mapMisc.txt", 1048576).Split('\n'))
            {
                string line=raw.Trim();
                if (line.StartsWith("[")) section=line.Trim('[',']').ToUpperInvariant();
                else if (Regex.IsMatch(section,@"^TWN[1-9]$") && Regex.IsMatch(line,@"(?i)^DependencyOr\s*="))
                    tiers[section]=line.Split('=')[1].Split(',').Select(x=>x.Trim()).Where(x=>x.Length==4).Distinct().ToArray();
            }
            var script=FileText("war3map.j", 16777216);
            if(script.Length==0) script=FileText(@"scripts\war3map.j",16777216);
            var start=new Regex(@"^function\s+Trig_(?:Race|Faction)_([A-Za-z0-9_]+?)_(?:Func\d+[A-Z]+|Actions)\s",RegexOptions.IgnoreCase);
            var action=new Regex(@"^call\s+(?:CreateNUnitsAtLoc(?:FacingLocBJ)?\(\s*\d+,\s*'(.{4})'|SetPlayerUnitAvailableBJ\(\s*'(.{4})',\s*true|SetPlayerTechMaxAllowedSwap\(\s*'(.{4})',\s*[1-9])");
            string? name=null;
            var units=new HashSet<string>();
            var created=new HashSet<string>();
            using var lines=new StringReader(script);
            while(lines.ReadLine() is string line && races.Count<128)
            {
                line=line.Trim();
                if(line.StartsWith("function ")){
                    var m=start.Match(line);
                    name=m.Success?m.Groups[1].Value.Replace('_',' '):null;
                    units.Clear();created.Clear();
                }
                if(name==null) continue;
                if(line=="endfunction"){
                    if(created.Count>=2 && units.Count>=5)
                        races.Add(new {name,created=created.ToArray(),allow=units.ToArray()});
                    name=null;continue;
                }
                var match=action.Match(line);
                if(!match.Success) continue;
                if(match.Groups[1].Success) created.Add(match.Groups[1].Value);
                units.Add(match.Groups.Cast<Group>().Skip(1).First(g=>g.Success).Value);
            }
        }
        catch(Exception ex) when(ex is not OutOfMemoryException){Console.WriteLine("Tech Tree: "+ex.GetType().Name);}
        return new {tiers,races};
    }
}
