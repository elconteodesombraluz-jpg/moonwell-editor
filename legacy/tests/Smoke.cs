using System;
using System.IO;
using System.Linq;
using System.Text;
using MoonwellEditor.App;
using MoonwellEditor.Files;
using MoonwellEditor.Files.Game;

if (args.Length != 1) throw new ArgumentException("Supply the Moonwell core checkout directory.");
var fixtures = Path.Combine(args[0], "src", "MoonwellEditor.Terrain", "NewMaps");
var folder = Directory.CreateTempSubdirectory("moonwell-lobby-").FullName;
var map = Path.Combine(folder, "Example.w3x");
var second = Path.Combine(folder, "Second.w3x");
var lua = Path.Combine(folder, "Lua.w3x");
static void Check(bool valid, string test)
{
    if (!valid) throw new Exception(test);
}
static void Refused(Action action)
{
    try { action(); } catch (InvalidDataException) { return; }
    throw new Exception("Expected a refusal");
}
try
{
    File.Copy(Path.Combine(fixtures, "blank-jass.w3x"), map);
    File.Copy(Path.Combine(fixtures, "blank-lua.w3x"), lua);
    var original = File.ReadAllBytes(map);
    var cover = BlpWriter.Write(new Rgba(256, 256, new byte[256 * 256 * 4]));
    Check(Textures.Decode(cover)?.Width == 256, "cover decode");
    var target = Lobby.Output(map);
    Lobby.Generate(map, cover);
    Check(original.SequenceEqual(File.ReadAllBytes(map)), "source changed");
    void Verify(string path)
    {
        var copy = MapArchive.Open(Lobby.Output(path));
        Check(copy.Read("war3mapMap.blp")!.SequenceEqual(cover), "cover");
        Check(copy.Read("MWLobbyMinimap.blp")!.SequenceEqual(MapArchive.Open(path).Read("war3mapMap.blp")!), "minimap");
        Check(copy.Read("war3map.mmp") == null, "markers");
        var script = copy.Read("war3map.j")!;
        Check(Encoding.Latin1.GetString(script).Split("BlzChangeMinimapTerrainTex").Length == 2, "call count");
        Refused(() => Lobby.Script(script));
    }
    Verify(map);
    var replacement = BlpWriter.Write(new Rgba(256, 256, Enumerable.Repeat((byte)255, 256 * 256 * 4).ToArray()));
    MapArchive.Open(map).Write([("war3mapMap.blp", replacement), ("extra.txt", new byte[]{9}), ("war3map.mmp", new byte[8])]);
    Check(Lobby.Saved(map, map), "save");
    Verify(map);
    Check(MapArchive.Open(target).Read("extra.txt")![0] == 9, "extra entry");
    File.Copy(map, second);
    Check(Lobby.Saved(map, second), "save as");
    Verify(second);
    Lobby.Disable(second);
    Check(!Lobby.Saved(second, second), "disable");
    File.AppendAllText(target, "external change");
    var external = File.ReadAllBytes(target);
    Refused(() => Lobby.Saved(map, map));
    Check(external.SequenceEqual(File.ReadAllBytes(target)), "overwrite");
    Refused(() => Lobby.Generate(lua, cover));
    Check(!File.Exists(Lobby.Output(lua)), "Lua output");
    Console.WriteLine("PASS - export, refresh, JASS, Save As, disable, conflict, Lua refusal");
}
finally
{
    Directory.Delete(folder, true);
}
