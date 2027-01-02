# Moonwell Editor 0.5.0 · Mekanical Edition

An unofficial English build for Warcraft III mapmakers. It combines Classic rendering on Windows 7 SP1 x64 with custom race folders, an interactive tech tree, lobby artwork export and reading controls. Based on [Moonwell Editor](https://github.com/wc3-dev/moonwell-editor) by mdlsvensson. Mekanical designed and tested the original modifications with assistance from ChatGPT.

This directory contains the source and build tools. The desktop host and web hooks target the **0.5.0 Windows x64 release**. Building the upstream projects alone will skip these extensions.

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

### Object folders

In Abilities, select **Group by · Tech Tree**. Expand a faction to see **Heroes** and **Units**. The first includes abilities in the native hero category or referenced by a hero skill list. Other abilities appear under Units. **All trees** keeps item abilities in a separate Items folder. Hover over an ability to see who uses it.

In Upgrades, **Editor suffix** uses the custom suffix first, then user and race information when available. Grouping changes only the view.

### Arrange a tech tree

Drag a building by its large icon or title to another row. Connections follow it. Hold the pointer near an edge to scroll. Press Escape to cancel. Drop a unit with no producer on a building to add a visual link. Drag it back to the bottom to remove the link. **Reflow** recalculates positions while preserving hidden arrows, associations and exclusions. **Auto layout** resets the custom layout.

### Mekanical v38 for Moonwell 0.5.0

Extract the Windows x64 preview to a new folder. Back up your maps first.

- **New installation** — run `Moonwell.cmd`.
- **Saved Tech Tree views from v37** — close Moonwell and run `Moonwell-Restore.cmd`. It copies the old WebView2 local storage once into a separate profile. Keep using that launcher and open the map at its original path. The two profiles do not merge. See `RestoreTree.log` if the old database cannot be found.
- **Objects → Abilities → ?** opens 368 offline entries from [Warcraft 3 Editor Ability Insight](https://docs.google.com/document/d/1z17FTnhyfVL87tJgLmwWks3Low6TuQ0tjfKHXBELWpo/edit) by Fredrik “ScrewTheTrees” Grimmenhag and community contributors. Search by name, raw code or text. Selected fields have separate tips. Community observations may depend on the game version. The guide is third-party material, separate from the software license.
- **Negative values** can be entered in supported numeric fields. Check their effects in game.

### Also included from preview 37.1

- **Files → Check All Imports** checks every imported MDX and MDL, including models hidden by filters. Pause and resume, sort by severity, open a path for details or copy the text report.
- **Objects → Model → Sanity Checker** checks the current model or a local file. Repeated diagnostics are grouped on screen. The text report preserves all occurrences.
- **Objects** now searches requirement equivalents such as TWN4, TALT and HERO. Adding a code leaves existing requirements intact. Verify custom tiers against the map constants. The model preview prefers matching Stand variations for alternate and upgraded forms.
- **Tech Tree → Production** has larger icons and labels. Choose Arrange to reorder groups and units. Right-click a cell to edit rows, columns or displayed objects. Changes affect the local layout and PNG export only. Right-click to undo or reset.

Model checks run offline using mdx-m3-viewer 5.12.0 by Chananya Freiman (MIT). Each file has a 32 MiB limit and a 30-second timeout. Check failed files separately. External texture files are outside the scan. Verify findings in game before changing models.

### Tech Tree

**Production** shows each building family and its units across tiers. Read each row from left to right to see the first available form, its costs and the research that changes it. Shared research appears alongside its beneficiaries with level-specific names and icons where available. An asterisk marks an estimated tier when the research location is unknown. Use **Fit**, **Start** or Ctrl + mouse wheel, and Ctrl + drag to pan. **Export PNG** captures the full view.

The tree uses town halls, worker build lists and saved map constants to help discover factions without editor suffixes. It follows ability targets and research requirements to distinguish mandatory intermediate forms from optional paths. Check inferred steps against your map, especially when triggers change units.

In Objects, the editor reuses classification links across unrelated field edits. Changing a relationship updates its entry. External revisions can still require a full refresh.


The editor and PNG export center the tree on its occupied columns. Empty space between buildings and saved positions are preserved. Prerequisite arrows can run alongside vertical upgrades to avoid extra bends.

The launcher starts in Classic on first use. To test the 0.4.2 shadow fix, open Terrain and use **View** (the eye icon above the map) → **Graphics** → **Definitive Edition** or **Reforged**. Reforged can be slow on older hardware.


- Right-click a building to insert an empty row above or below it. Drag a building onto the row. Right-click a vacant row to remove it. Visual rows leave technology tiers intact.
- The tree follows worker build lists and building upgrades to find structures without an editor suffix. This fills in missing branches such as the Acolyte’s buildings.
- Right-click a unit, choose a destination and select **Link to this tree**. Drag the unit from the bottom drawer onto a building if needed. The original group stays available. **Unlink from** reverses the association.
- Hero summons appear under the building that offers the hero. Arrows between summoned forms show spell levels. Repeated forms appear once. Scripted summons may require a manual link.
- Select **Save view** before closing the editor to keep custom rows and links.

- Select **Export PNG** to save the complete layout in either view. Zoom and screen size do not limit the poster area.
- Insert an empty column from a building menu to leave room for arrows. Right-click a unit inside a building to move or hide just that unit.
- Simple transformation chains show each intermediate form once. Numbers on arrows correspond to research links below. The inspector lists technical steps when an intermediate form requires research that is already mandatory.
- Hold Ctrl and drag to pan. Ctrl + wheel zooms around the pointer. Shift + drag swaps columns. Town Hall tiers stay centered.
- Right-click to associate objects, draw or hide arrows, or remove a branch. The bottom drawer holds objects with no producer. Removing a root includes its exclusive descendants.
- Choose an upgrade to see its requirements in yellow, research sites in cyan and beneficiaries in pink. Purple identifies a transformation branch. Multiple outlines show overlapping roles. Hover for names or check the inspector headings.
- Select an ability to locate its users and production sites. Select a worker to highlight what it builds in green. Red marks upgrades used.
- **Checklist** lists manually assigned units and added arrows across races. Moving cards and hiding visual clutter add no tasks. Decisions persist locally for each map. Completed and ignored entries move into a collapsible history. Use **Open in Objects** to edit map data explicitly.
- The router orders horizontal segments by estimated intersections after each move. Clear vertical connections keep a center port. Dense trees can still have crossings.

**Save view** stores aliases, merges and layout locally for this map path. Closing the map discards unsaved view edits. Ctrl+Z and Ctrl+Y undo and redo view changes while keeping your scroll position where space allows. Saving the map is separate. Zoom and selection preferences persist automatically.

The tree resolves town hall equivalents through tier IV where the data allows. It follows transformation abilities on units trained or sold by buildings. In a combined Orc → Black Armor → Chaos tree, this can show a transformed hero under the original altar. Script-only relationships may need manual links.

### Export a lobby copy

Open a saved JASS archive and press F7. Choose an image, review the centered crop and enable export. Continue editing the original. Host the sibling file ending in `_Lobby.w3x` or `_Lobby.w3m`. Each successful save updates the tracked copy while export is enabled.

The exporter changes the lobby image and inserts a JASS call in the copy to restore the gameplay minimap. It leaves loading artwork alone. It refuses incompatible archives, existing minimap overrides and untracked or externally changed output files. Test the copy in Warcraft III before hosting. Lua maps are unsupported.

## Build on a development machine

Use Python 3.10+ and the .NET 10 SDK. Prepare these inputs in separate folders outside the output directory.

1. Extract the official [Moonwell Editor 0.5.0 Windows x64 release](https://github.com/wc3-dev/moonwell-editor/releases/tag/v0.5.0). Use the clean folder containing MoonwellEditor.exe and wwwroot. The build verifies the original HTML and JavaScript hashes.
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

The English host compiled with two CS1701 warnings involving Windows Forms and Drawing references in the older WebView2 adapter. Tests used Chromium 109 with simulated editor responses. The Scout Tower regression test found no crossings between its four outgoing arrows in 240 layouts across both views. The full English build still needs native Windows and Warcraft III testing.

Run the optional routing test from this directory with Python and Playwright installed.

```powershell
python -m playwright install chromium
python tests/routing.py
python tests/transformations.py
```

The legacy browser and operating system are unsupported. Use trusted local files. Back up working maps. No Warcraft III data, personal maps, profiles or Microsoft runtimes are included in this source directory.

For an optional lobby smoke test use the upstream v0.5.0 core sources.

```powershell
dotnet run --project tests/Smoke.csproj -p:CoreRoot=C:\Build\core -- C:\Build\core
```

Original code © 2026 mdlsvensson. See [MIT license](LICENSE). Keep the upstream and third-party notices when distributing builds.

The checker bundle is included. To rebuild it from legacy/sanity, run `npm ci --ignore-scripts`, then `sh bundle.sh` and `node test.cjs`. See [the checker license](sanity/LICENSE-mdx-m3-viewer.txt).
