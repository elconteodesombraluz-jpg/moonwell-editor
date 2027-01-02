# Moonwell Editor · Mekanical Edition

This unofficial fork adds **interactive tech trees, custom race folders, lobby artwork export and reading controls** to Moonwell Editor 0.5.0 for Warcraft III. Its Windows 7 SP1 x64 launcher starts a separate Classic graphics profile.

**[Build and use Mekanical Edition](legacy/README.md)** · [Source code](legacy/) · [Original project](https://github.com/wc3-dev/moonwell-editor)

The English edition lives in `legacy/` and builds against the official 0.5.0 release. The separate upstream source folders in this fork remain at [v0.4.2](https://github.com/wc3-dev/moonwell-editor/releases/tag/v0.4.2). Their standard build does not include these additions. The combined English build is experimental. Use copies of your maps.

| Feature | How to use it |
| --- | --- |
| Tech Tree | Merge branches, follow unit transformations, drag buildings between tiers and save your layout locally. |
| Objects | Group upgrades by suffix and abilities by faction, with separate Heroes and Units folders. |
| F7 | Choose lobby artwork and keep a separate playable copy updated when you save a JASS map. |
| F8 | Review recent editor warnings. |
| F9 | Adjust readability and hold Alt to magnify text. |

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


Insert empty rows and columns to make room for arrows. The tree now follows worker build lists to recover buildings without suffixes, groups summons by hero and spell level, and lets you link units to other trees. Export the entire tree as a PNG, including off-screen branches. Follow a sequence of transformations in one row and select the numbered research steps for details. Undo and redo keep your place in the tree. Checklist decisions are saved locally for each map.

[Routing regression test](legacy/tests/routing.py) · [Previous 0.3.1 source](https://github.com/elconteodesombraluz-jpg/moonwell-editor/tree/68f452b6aa34eb0840f7af1a4990f3254e299eef/legacy)

Original editor by mdlsvensson. Modifications by Mekanical with assistance from ChatGPT.

---

## Upstream README

# Moonwell Editor

An editor for Warcraft III maps, for Windows. Get it from the [releases](https://github.com/wc3-dev/moonwell-editor/releases).
[CHANGELOG.md](CHANGELOG.md) says what changed in each.

| Folder | Holds |
|---|---|
| [app](app) | The Windows program people install |
| [web](web) | The page it shows |
| [core](core) | The open map, and the bridge the page talks to it over |

## Build it

You need Windows, the [.NET 10 SDK](https://dotnet.microsoft.com/download) and [Node](https://nodejs.org) 24. Build the page, then
start the program, with a map if you like (a folder or an archive):

```powershell
npm --prefix web install
npm --prefix web run build
```

```powershell
dotnet run --project app/src/MoonwellEditor.App -c Release -- "C:\Maps\Arena.w3x"
```

[CONTRIBUTING.md](CONTRIBUTING.md) says how to change it.

## History

Until 0.3.1 the three folders were repositories of their own. The editor before it was rewritten, up to 0.2.2, is in the
[history](https://github.com/wc3-dev/moonwell-editor/tree/v0.2.2) too.

`git log` of a folder ends where it was moved here. For a file, `git log --follow` and `git blame` go on past that.

## Licence

[MIT](LICENSE)
