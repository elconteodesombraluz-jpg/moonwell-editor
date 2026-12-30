using System.Text.Json;
namespace MoonwellEditor.App;
internal static class Classic {
 public static string Prepare(string source) {
    var dir=Path.Combine(AppContext.BaseDirectory,"Profil_Classic_TEST7");
    Directory.CreateDirectory(dir);
    var file=Path.Combine(dir,"settings.json");
    if(!File.Exists(file)){
      var values=new Dictionary<string,JsonElement>();
      var original=Path.Combine(source,"settings.json");
      if(File.Exists(original)){
        try {
          using var doc=JsonDocument.Parse(File.ReadAllText(original),new JsonDocumentOptions{AllowTrailingCommas=true,CommentHandling=JsonCommentHandling.Skip});
          if(doc.RootElement.ValueKind==JsonValueKind.Object)
            foreach(var pair in doc.RootElement.EnumerateObject()) values[pair.Name]=pair.Value.Clone();
        }catch(JsonException){ Report.Log("Cannot read source profile. Using Classic defaults."); }
      }
      var old=values.TryGetValue("game.graphicsMode",out var prior)&&prior.ValueKind==JsonValueKind.String?prior.GetString():"de (defaut)";
      Report.Log("Source profile mode: "+old);
      values["game.graphicsMode"]=JsonSerializer.SerializeToElement("sd");
      var data=JsonSerializer.SerializeToUtf8Bytes(values,new JsonSerializerOptions{WriteIndented=true});
      using var output=new FileStream(file,FileMode.CreateNew,FileAccess.Write);
      output.Write(data);
    }
    Environment.SetEnvironmentVariable("MOONWELL_EDITOR_HOME",dir);
    using var settings=new MoonwellEditor.Settings.SettingsFolder(dir);
    Report.Log("TEST7 profile mode: "+settings.GraphicsMode);
    return dir;
 }
}
