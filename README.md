# Moonwell Editor · Mekanical Edition

This unofficial fork adds **interactive tech trees, custom race folders, lobby artwork export and reading controls** to Moonwell Editor 0.4.0 for Warcraft III. Its Windows 7 SP1 x64 launcher starts a separate Classic graphics profile.

**[Build and use Mekanical Edition](legacy/README.md)** · [Source code](legacy/) · [Original project](https://github.com/wc3-dev/moonwell-editor)

The English edition lives in `legacy/` and builds against the original 0.4.0 release. The upstream folders track [v0.4.0](https://github.com/wc3-dev/moonwell-editor/releases/tag/v0.4.0). Their standard build does not include these additions. The combined English build is experimental. Use copies of your maps.

| Feature | How to use it |
| --- | --- |
| Tech Tree v12 | Merge branches, follow unit transformations, drag buildings between tiers and save your layout locally. |
| Objects | Group units and buildings by editor suffix, even across the default Warcraft III races. |
| F7 | Choose lobby artwork and keep a separate playable copy updated when you save a JASS map. |
| F8 | Review recent editor warnings. |
| F9 | Adjust readability and hold Alt to magnify text. |

### What's new in Tech Tree v12

Arrows reroute when you move buildings. Select a technology to highlight prerequisites, beneficiaries, research sites and transformation branches. Use the checklist to review manual links separately from layout changes.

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
