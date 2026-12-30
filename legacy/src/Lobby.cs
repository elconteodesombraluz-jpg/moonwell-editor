using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using MoonwellEditor.Files;

namespace MoonwellEditor.App;

internal static class Lobby
{
    internal record Options(byte[] Cover, string Last, bool Active);

    private const string Picture = "war3mapMap.blp";

    private const string Markers = "war3map.mmp";

    private const string Minimap = "MWLobbyMinimap.blp";

    private static readonly object Gate = new object();

    private static string Key(string p)
    {
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Path.GetFullPath(p).ToUpperInvariant())));
    }

    private static string Config(string p)
    {
        return Path.Combine(AppContext.BaseDirectory, "LobbyProfiles", Key(p) + ".json");
    }

    internal static string Output(string p)
    {
        return Path.Combine(Path.GetDirectoryName(Path.GetFullPath(p))!, Path.GetFileNameWithoutExtension(p) + "_Lobby" + Path.GetExtension(p));
    }

    private static string Hash(string path)
    {
        using FileStream source = File.OpenRead(path);
        return Convert.ToHexString(SHA256.HashData(source));
    }

    private static void Check(bool allowed, string issue)
    {
        if (!allowed)
        {
            throw new InvalidDataException(issue);
        }
    }

    private static void Write(string path, Options opt)
    {
        string text = Config(path);
        Directory.CreateDirectory(Path.GetDirectoryName(text)!);
        string text2 = text + "." + Guid.NewGuid().ToString("N");
        try
        {
            File.WriteAllBytes(text2, JsonSerializer.SerializeToUtf8Bytes(opt));
            File.Move(text2, text, overwrite: true);
        }
        finally
        {
            File.Delete(text2);
        }
    }

    internal static Options? Read(string p)
    {
        if (!File.Exists(Config(p)))
        {
            return null;
        }
        return JsonSerializer.Deserialize<Options>(File.ReadAllBytes(Config(p))) ?? throw new InvalidDataException("Invalid lobby profile.");
    }

    internal static void Disable(string p)
    {
        lock (Gate)
        {
            Options? options = Read(p);
            if (options != null)
            {
                Write(p, options with
                {
                    Active = false
                });
            }
        }
    }

    internal static byte[] Script(byte[] data)
    {
        string text = Encoding.Latin1.GetString(data);
        Check(!Regex.IsMatch(text, "(?m)^[^/\\r\\n]*\\bBlzChangeMinimapTerrainTex\\b"), "This map already changes the minimap. Review its JASS first.");
        MatchCollection mains = Regex.Matches(text, "(?m)^[ \\t]*function[ \\t]+main[ \\t]+takes[ \\t]+nothing[ \\t]+returns[ \\t]+nothing\\b");
        Check(mains.Count == 1, "Expected one JASS main function.");
        int index = mains[0].Index;
        Match match = Regex.Match(text[index..], "(?m)^[ \\t]*endfunction\\b");
        Check(match.Success, "Incomplete main function.");
        MatchCollection calls = Regex.Matches(text.Substring(index, match.Index), "(?m)^[ \\t]*call[ \\t]+InitBlizzard[ \\t]*\\([ \\t]*\\)[ \\t]*(?://[^\\r\\n]*)?(?:\\r\\n|\\n)");
        Check(calls.Count == 1, "Expected one standalone InitBlizzard call in main.");
        Match init = calls[0];
        string newline = (init.Value.EndsWith("\r\n") ? "\r\n" : "\n");
        return Encoding.Latin1.GetBytes(text.Insert(index + init.Index + init.Length, "    call BlzChangeMinimapTerrainTex(\"MWLobbyMinimap.blp\")" + newline));
    }

    internal static bool Saved(string oldPath, string path)
    {
        lock (Gate)
        {
            Options? options = Read(path);
            if (options == null && !path.Equals(oldPath, StringComparison.OrdinalIgnoreCase))
            {
                Options? options2 = Read(oldPath);
                if (options2 != null && options2.Active)
                {
                    options = options2 with
                    {
                        Last = ""
                    };
                }
            }
            if (options == null || !options.Active)
            {
                return false;
            }
            Generate(path, options.Cover);
            return true;
        }
    }

    internal static void Generate(string path, byte[] cover)
    {
        lock (Gate)
        {
            Check(File.Exists(path) && Path.GetExtension(path).ToLowerInvariant() is ".w3x" or ".w3m",
                "Open a saved .w3x or .w3m archive first.");
            Check(!Path.GetFileNameWithoutExtension(path).EndsWith("_Lobby", StringComparison.OrdinalIgnoreCase),
                "Open the working map instead of the exported copy.");
            Check(cover.Length >= 160 && cover.AsSpan().StartsWith("BLP1"u8) &&
                BitConverter.ToInt32(cover, 12) == 256 && BitConverter.ToInt32(cover, 16) == 256,
                "Expected a 256 × 256 BLP1 cover.");

            var target = Output(path);
            var prior = Read(path);
            bool exists = File.Exists(target);
            const string conflict = "The lobby copy is untracked or has changed. Move it aside before exporting.";
            if (exists) Check(prior != null && Hash(target) == prior.Last, conflict);
            var temp = Path.Combine(Path.GetDirectoryName(target)!, ".mw-" + Guid.NewGuid().ToString("N") + Path.GetExtension(target));
            try
            {
                using var source = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read);
                using (var output = new FileStream(temp, FileMode.CreateNew, FileAccess.Write))
                    source.CopyTo(output);

                var archive = MapArchive.Open(temp);
                string[] names = ["war3map.j", @"scripts\war3map.j", "war3map.lua", @"scripts\war3map.lua",
                    Picture, Markers, Minimap, "war3mapMap.tga", "war3mapMap.dds", "(signature)"];
                var data = archive.ReadAll(names);
                byte[]? Get(string name) => data.GetValueOrDefault(name);
                Check(Get(names[2]) == null && Get(names[3]) == null && (Get(names[0]) == null) != (Get(names[1]) == null),
                    "Expected exactly one JASS script and no Lua script.");
                Check(Get(Minimap) == null, Minimap + " already exists.");
                Check(!names.Skip(7).Any(n => Get(n) != null), "Signature or competing TGA/DDS minimap detected.");
                var script = Get(names[0]) != null ? names[0] : names[1];
                var map = Get(Picture) ?? throw new InvalidDataException("Regenerate and save the BLP minimap first.");
                Check(map.Length >= 156 && map.AsSpan().StartsWith("BLP"u8), "Invalid minimap header.");
                var edits = new List<(string, byte[]?)>
                {
                    (Picture, cover), (Minimap, map), (script, Script(Get(script)!))
                };
                if (Get(Markers) != null) edits.Add((Markers, null));
                string[] touched = [Picture, script, Minimap, Markers];
                foreach (var name in touched)
                    if (archive.WriteProblem(name) is string issue) throw new InvalidDataException(issue);
                archive.Write(edits);

                // Reopen the new archive before publishing it. A null edit means deletion.
                var verified = MapArchive.Open(temp).ReadAll(touched);
                foreach (var (name, bytes) in edits)
                {
                    var found = verified.GetValueOrDefault(name);
                    Check(bytes == null ? found == null : found != null && bytes.AsSpan().SequenceEqual(found),
                        "Verification failed for " + name);
                }
                var next = new Options(cover, Hash(temp), true);
                if (exists)
                {
                    Check(File.Exists(target) && Hash(target) == prior!.Last, conflict);
                    File.Replace(temp, target, null);
                }
                else File.Move(temp, target);
                Write(path, next);
            }
            finally
            {
                if (File.Exists(temp)) File.Delete(temp);
            }
        }
    }
}
