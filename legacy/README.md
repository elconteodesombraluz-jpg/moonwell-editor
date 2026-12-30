# Moonwell Editor 0.3.1 · Mekanical Edition

An unofficial English build for Warcraft III mapmakers. It combines Classic rendering on Windows 7 SP1 x64 with custom race folders, an interactive tech tree, lobby artwork export and reading controls. Based on [Moonwell Editor](https://github.com/wc3-dev/moonwell-editor) by mdlsvensson. Mekanical designed and tested the original modifications with assistance from ChatGPT.

This directory contains the source and build tools. The desktop host and web hooks target the **0.3.1 Windows x64 release**. Building the upstream projects alone will skip these extensions.

## Using the editor

Launch **Moonwell.cmd** from the output directory. Choose the Warcraft III folder containing the game launcher when prompted. Start with a copy of a trusted map.

| Control | What it does |
| --- | --- |
| Objects → Group by | Switch between Warcraft III folders and editor suffixes. Parentheses are stripped for display. Empty and unique suffixes go to Unsorted. |
| Tech Tree | View production, upgrades, requirements and transformations. Select an icon for details or double-click to open the object. |
| Merge / Rename | Give a tree a display name and combine branches without editing suffixes. Each branch can have a research requirement. |
| F7 | Configure a separate playable copy with custom lobby artwork. |
| F8 | Reopen captured messages and warnings. |
| F9 | Adjust text size, zoom, contrast, object list width and row highlighting. Hold Alt over an entry to magnify it. |

### Arrange a tech tree

Drag a building by its large icon or title to another row. Connections follow it. Hold the pointer near an edge to scroll. Press Escape to cancel. Drop a unit with no producer on a building to add a visual link. Drag it back to the bottom to remove the link. **Reset layout** clears manual placements for this tree.

**Save view** stores aliases, merges and layout locally for this map path. Closing the map discards unsaved view edits. Ctrl+Z and Ctrl+Y undo and redo view changes while the tree is active. Saving the map is separate. Zoom and selection preferences persist automatically.

The tree resolves town hall equivalents through tier IV where the data allows. It follows transformation abilities on units trained or sold by buildings. In a combined Orc → Black Armor → Chaos tree, this can show a transformed hero under the original altar. The optional shortcut for these three groups uses map-specific research IDs. Check the selected research when using another map. Script-only relationships may need manual links.

### Export a lobby copy

Open a saved JASS archive and press F7. Choose an image, review the centered crop and enable export. Continue editing the original. Host the sibling file ending in `_Lobby.w3x` or `_Lobby.w3m`. Each successful save updates the tracked copy while export is enabled.

The exporter changes the lobby image and inserts a JASS call in the copy to restore the gameplay minimap. It leaves loading artwork alone. It refuses incompatible archives, existing minimap overrides and untracked or externally changed output files. Test the copy in Warcraft III before hosting. Lua maps are unsupported.

## Build on a development machine

Use Python 3.10+ and the .NET 10 SDK. Prepare these inputs in separate folders outside the output directory.

1. Extract the official [Moonwell Editor 0.3.1 Windows x64 release](https://github.com/wc3-dev/moonwell-editor/releases). Use the clean folder containing MoonwellEditor.exe and wwwroot. The build verifies the original HTML and JavaScript hashes.
2. Extract the Windows x64 .NET Desktop Runtime ZIP into a folder containing dotnet.exe, host and shared. The reference build used 10.0.16.
3. Extract [Microsoft.Web.WebView2 1.0.1518.46](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.1518.46). Collect the managed Microsoft.Web.WebView2.Core, WinForms and Wpf DLLs from lib/net45 and the x64 WebView2Loader.dll from runtimes/win-x64/native. Put those four files together with the package license and notice renamed WebView2-LICENSE.txt and WebView2-NOTICE.txt.
4. From this directory run the following PowerShell commands, adjusting the input paths. Choose a new output directory.

```powershell
$compiler = Get-ChildItem "$env:ProgramFiles\dotnet\sdk\10.*\Roslyn\bincore\csc.dll" |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
python build.py $compiler.FullName C:\Build\MoonwellEditor C:\Build\Runtime C:\Build\WebView2 C:\Build\MoonwellEN
```

The host uses the local desktop runtime and a separate Classic profile. The target PC needs the Universal C Runtime, a working WebView2 installation and Warcraft III data. The reference PC used WebView2 109. The integrated terminal is disabled. Local diagnostic files may include paths and console output. Review them before sharing.

### Verification and limits

The original TEST7 build rendered a 128 × 128 map with 1,223 imported files on one Windows 7 SP1 x64 PC. The original lobby workflow was also tested by the map author. The combined English host compiled with two CS1701 assembly version warnings. Browser checks used simulated host responses to test transformations, drag and drop, undo, redo and explicit view persistence. The combined build still needs a native Windows and Warcraft III test.

The legacy browser and operating system are unsupported. Use trusted local files. Back up working maps. No Warcraft III data, personal maps, profiles or Microsoft runtimes are included in this source directory.

For an optional lobby smoke test use the 0.3.1 core sources from revision 39095323a999bd23f15ea2de1e4e9ec8c2a94445.

```powershell
dotnet run --project tests/Smoke.csproj -p:CoreRoot=C:\Build\core -- C:\Build\core
```

Original code © 2026 mdlsvensson. See [MIT license](LICENSE). Keep the upstream and third-party notices when distributing builds.
