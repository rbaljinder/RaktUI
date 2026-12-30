# RaktUI

A UI library for [Blood](https://github.com/anomalyco/blood). Over 420 components, 25 looks and 15 palettes, light and
dark, drawn by the GPU: in a native window, or on a canvas in the browser from the same source.

**In your browser, now:** [the site](https://raktui.dev) · [every component](https://raktui.dev/bloodpanel.html) ·
[an assistant that answers with screens](https://raktui.dev/assistant.html)

[![One app in four looks: Plain, Brimstone, Blood and Gumdrop](docs/pictures/four-looks.webp)](https://raktui.dev)

*One app, four of the looks: Plain, Brimstone, Blood and Gumdrop. Nothing in the app differs but the look it asks for.*

- **Components** for whole products and studio workbenches: tables that sort, group, edit, select cell ranges, export to CSV/TSV/JSON/Markdown, and hold a hundred thousand rows; static and streaming ring-buffer telemetry charts; forms, pickers, boards, a scheduler, code/JSON/rule/block-document/diff-merge editors, recursive dock layouts, node-graph editors, property inspectors, multi-column tree-tables, multi-track playhead timelines, live log streams, a visual page builder, menus, dialogs, an app's frame, and the parts of an assistant. Made for the keyboard as well as the pointer.
- **Scoped `Ui<Msg>`, `Form<Msg>`, and `.rakt` DSL**: write concise, zero-allocation Blood UI with hierarchical auto-keying, two-way data binding (`f.values_of`, `f.bind`), responsive `u.grid_auto` / `b.columns`, declarative `u.command_bar` / `u.export_bar`, and indentation-based `.rakt` screen markup with CLI codegen (`tools/rakt_dsl.py`). See [`docs/dsl.md`](docs/dsl.md).
- **Server-Rendered HTML, Static Sites & GPU WASM Islands (`raktui.ssr`)**: build SEO-first public sites, docs, and SaaS pages in Blood sharing RaktUI's 24 looks as CSS custom properties, Markdown + 13-language syntax highlighting, progressive partial swaps, SSE patches, signed BLAKE3 cookie sessions, zero-server SSG (`--build ./dist`), and a zero-JS bidirectional HTML ↔ RaktUI GPU WASM island bridge. See [`docs/ssr.md`](docs/ssr.md).
- **Procedural GPU Surface Textures & `Dress` Presets**: orthogonal `Color × Shape × Surface` gradients, 10 optical/tactile finishes (`RibbedGlass`, `Smoke`, `LiquidMetal`, `Halftone`, `Dither`, `Silk`, `Grain`, and more), and composable `Dress` presets drawn natively on the GPU with zero image assets. See [`docs/textures.md`](docs/textures.md).
- **Looks** that change more than colours: shape, type, spacing, borders and shadows. An app can change its look, palette, mode
  and density while it runs.
- **Your own theme**: a small file with your colours, type and shapes, or just one brand colour. See `docs/theming.md`.
- **Layouts** for the page round the components, and five whole pages made of them. See `docs/layouts.md`.
- **State and data in one way**: the app holds its values and gets messages. What it wants from an API or a database it asks for
  by name, a Blood service answers, and the answer comes back as a message. Tables read rows as they are scrolled to, changes made without a
  connection are kept and sent later, and a desktop app hears what others change. `examples/records` does all of it. See `docs/state.md`.

## Try it

Get this repository:

    git clone https://github.com/rbaljinder/RaktUI
    cd RaktUI

Then Blood 0.0.28 and a C compiler:

- **Mac:** [install Blood](https://github.com/anomalyco/blood#install). Apple's own clang will do: `xcode-select --install` if you never had it.
- **Linux:** `tools/linux.sh` installs all of it on Ubuntu 24.04. Elsewhere: Blood, clang 16 or newer, and
  the libraries that script names.
- **Windows:** LLVM and Visual Studio's Build Tools, as [Blood's guide](https://github.com/anomalyco/blood/blob/main/docs/windows-bootstrap.md) says. The
  commands are the same but for `.exe` after the name of what they build. It is new here, and was only tried on GitHub's machines so far.

If the shell does not find `blood` after that, it is in `~/.blood/bin`: `export PATH="$HOME/.blood/bin:$PATH"`. An older Blood gets 0.0.28 by itself in
this folder. Fetch what the library depends on, once:

    blood pkg fetch

**Bloodpanel**, every component on its own, to press, type in and drag, with its settings and its source. The first build takes a few minutes, later
ones much less:

    blood build showcase.main -o .artifacts/showcase
    .artifacts/showcase

**The sample app**, a blood donation centre with its donors, drives, stock and rota:

    blood build centre.main -o .artifacts/centre
    .artifacts/centre
    .artifacts/centre --look parlor --palette teal --dark

**Both in a browser**, from the same source:

    python3 web/build.py centre ask showcase
    python3 -m http.server --directory .artifacts/web 8765

The sample app is then at <http://localhost:8765>, Bloodpanel at <http://localhost:8765/showcase.html>. They have to be served:
a browser does not run them from a file. On a Mac this build needs a clang that knows WebAssembly, which Apple's does not:
`brew install llvm lld`, and put `BLOOD_CC=$(brew --prefix llvm)/bin/clang` before `python3`.

Start them from this folder, where the looks and fonts are, or say where those are with `--assets DIR`.

## Start your own app

From this folder, one command starts an app beside it:

    python3 tools/start.py ../my-app

It names the app after its folder, has it take RaktUI from GitHub at the commit you have here, and puts in the look it wears, 9 MB
for one. Then:

    cd ../my-app
    blood build my_app.main -o my_app
    ./my_app

And `python3 tools/page.py ../my-app`, from this folder again, puts the same app in a browser: [docs/web.md](docs/web.md).

| | |
| --- | --- |
| `--from counter` | a window, a button and a number; what you get without `--from` |
| `--from list` | a list with undo, kept in a file, with tests that need no window |
| `--from form` | a form worked by keyboard that says what is wrong with it |
| `--from dispatch` | a multi-screen operations console built with the scoped `Ui<Msg>` and `Form<Msg>` DSL |
| `--from studio` | a reactive 4-pane studio workbench (`dock_layout`, `node_graph`, `property_grid`, `tree_table`, `track_timeline`, `log_stream`, `command_palette`) |
| `--from site` | a server-rendered HTML5 + Static Site Generator (SSG) public site built with `raktui.ssr` and RaktUI design tokens |
| `--from figures` | a chart, a table and an answer as it comes from a model |
| `--from window` | a chart, a table and an answer in a window the app opens itself, on [Blood's own toolkit](docs/toolkit.md) |
| `--look ichor --dark` | another look; `--palette` takes one of its palettes or a colour such as `'#2d4fd6'` |
| `--inside` | the look inside the program, which then runs from anywhere with nothing beside it: see [what an app ships](docs/theming.md#what-an-app-ships) |

To add a look later: `python3 tools/pack.py ../my-app/assets lumen`. `package.blood` names a commit of RaktUI where it says `rev`,
or a version with `tag: "v0.0.3"` in its place (`--at v0.0.3` starts an app that way). Put a newer one there and run `blood pkg lock` to move on. [CHANGES.md](CHANGES.md) says what to look
at in your app then, and what is new. `raktui` and `ui` both come from here,
because `pkg/ui` is Blood's toolkit with changes RaktUI needs ([an app that has Blood's own](docs/toolkit.md) can keep it), and `allow_ffi` lets them run native code, which is how the toolkit
opens a window.

The smallest app is all of this, `examples/counter`:

```blood
/// The smallest app: a window, a button, and a number that the button raises.
namespace counter

struct Counter { count: u64 }
enum Msg { More }

impl raktui.App<Msg> for Counter {
    fn draw(s: Counter, t: raktui.Theme, mut v: ui.View<Msg>) {
        let ground = v.style(ui.Style { bg: .Some(t.ground()) })
        v.col("page", ui.Box { style: ground, w: .Fill, h: .Fill, align: .Center, justify: .Center }) { v =>
            raktui.button(mut v, t, "more", "Pressed ${s.count} times", raktui.ButtonSpec { variant: .Primary }, .More)
        }
    }
    fn on(mut s: Counter, mut _t: raktui.Theme, _msg: Msg, mut _cmds: ui.Cmds<Msg>) { s.count += 1 }
}

pub fn main() -> u8 needs { std.sys.Fs, std.sys.Stdio } fails { std.Malformed } {
    provide { ui.WindowHost } {
        // The one thing that goes wrong at the start: the files of the look are not where the app looks for them.
        try { show()? } catch {
            std.sys.IoError { path, .. } => { std.sys.Stdio.eprintln(raktui.no_look("workshop", path)); 1u8 }
            _ => ?
        }
    }
}

fn show() -> u8 needs { std.sys.Fs, ui.WindowHost } fails { std.sys.IoError, std.Malformed } {
    let t = raktui.Theme.load("assets", "workshop", "cobalt", .Light)?
    raktui.run("Counter", 480.0, 320.0, move t, Counter { count: 0 })
}
```

The app holds every value and gets a message when a control changes it. `t.ask(look, palette, mode)` in `on` dresses the window
anew, and `t.density` makes everything in it larger or smaller.

What a component takes and tells is one command away, in the app's folder: `blood show raktui.button`, or a type, as `blood show raktui.ButtonSpec`.
Bloodpanel shows the code for whatever you have set up in it. `raktui.picture` draws the app to a PNG without a window, after presses and typing:
[docs/state.md](docs/state.md#testing).

## What is where

| | |
| --- | --- |
| `raktui/` | the library: `core` (theme, drawing, window loop), one file a component, `parts` (generated) |
| `raktui/ssr/` | opt-in server-rendered HTML5, CSS design tokens, Markdown + syntax highlighting, SSE, signed sessions/CSRF, StaticSite SSG, and bidirectional HTML ↔ GPU WASM island bridge (`docs/ssr.md`) |
| `raktui/behaviors/` | dragging, resizing, arrows, editing in place, without a look: [building your own component](docs/building-blocks.md) |
| `examples/` | `counter`, the smallest app; `list`, a shopping list with undo, kept in a file; `form`, one worked by keyboard that says what is wrong with it; `dispatch`, a multi-screen operations console built with the scoped `Ui<Msg>` and `Form<Msg>` DSL; `studio`, a 4-pane reactive studio workbench; `board`, a live multiplayer whiteboard; `ssr_site`, a multi-page SSR + SSG + live GPU WASM island demo site; `alike`, an app's own button and a look in which RaktUI's is the same; `figures`, a chart, a table and an answer from a model; `deck`, slides to present and to print; `centre`, a blood donation centre and its drives, one short file a page; `records`, one long table kept in SQLite, behind an API or in memory, which works on without a connection; `layouts`, five whole pages; `blocks`, two components of an app's own; `agent`, a window of a coding assistant, in a look of ours; `ask`, an assistant whose answers are charts, tables and forms, written beforehand or by Claude with your own key, with a clinic for developers beside it (`--talk transfusion`); `taken`, such an answer as code; `nightwatch`, one screen in the terminal look |
| `web/` | the build for the browser |
| `gallery/` | every component on show, and the headless renderer the comparison uses |
| `bloodpanel/` | a showcase window for any library built on Blood's `ui`; knows nothing of RaktUI |
| `showcase/` | RaktUI in Bloodpanel: a story to play with for every component, and the specimens behind them |
| `looks/` | looks written in Blood, `vein` to `delta`: [theming](docs/theming.md), [Vein](docs/vein.md) |
| `assets/` | theme tables, fonts and icons, all generated. The font files a look wants are made in `assets/fonts` the first time it is worn, out of the letters in `assets/fonts/outlines` |
| `reference/` | the same specimens made with mistri's own components, for the browser |
| `tools/` | `components` (writes `docs/components.json`), `extract` (tables), `fonts`, `cuts` (the font files, out of the letters they share), `icons`, `inspect`, `compare`, `references`, `build`, `start` (an app of your own), `page` (that app in a browser), `pack` (an app's assets), `rakt_dsl` (compiles `.rakt` screen files to Scoped Blood, JSONL, or HTML5 + SVG), `vendor` |
| `pkg/` | Blood's UI toolkit, with the few changes in `pkg/PATCHES.md` |
| `docs/dsl.md` | scoped `Ui<Msg>` builder, typed `Form<Msg>` builder, and declarative `.rakt` screen markup |
| `docs/ssr.md` | server-rendered HTML5, RaktUI design tokens as CSS custom properties, SSG, and bidirectional HTML ↔ GPU WASM islands |
| `docs/textures.md` | procedural GPU surface textures (`Color × Shape × Surface`), presets, and Texture Studio |
| `docs/layouts.md` | which layout for what, and five whole pages made of them |
| `docs/writing-and-drawing.md` | Markdown, Mermaid diagrams and a whiteboard |
| `docs/drawn.md` | answers that are screens: what a model can make of the library's parts, and how to connect one |
| `docs/state.md` | where state lives, forms, data from a database or an API, tests, and pictures without a window |
| `docs/theming.md` | a theme of your own |
| `docs/languages.md` | messages in other languages, with their dates and numbers |
| `docs/toolkit.md` | RaktUI in an app that has Blood's own toolkit, or a window loop of its own |
| `docs/components.json` | every component as data: what it takes and tells, with types, defaults and icons, for editors, generators and coding agents |
| `docs/porting.md` | how a component is made and measured |
| `docs/parity.md` | every component of mistri, and what it is called here |
| `docs/roadmap.md` | what comes next, in order |
| `docs/status.md` | what is ported, how close it is, and what is not |

## Where it comes from

The design is [mistri](https://mistriwork.dev)'s, a library for React. Its colours, sizes, type and shadows are read out of the
real components by a browser into theme tables, which the widgets here draw from, and a tool compares the two pixel by pixel.
`docs/status.md` says how close each area is, what differs on purpose, and what is missing.

The reference and the extraction need a mistri checkout next to this one, or `MISTRI_DIR`.

## When something breaks

It is early, and it will. [Open an issue](https://github.com/rbaljinder/RaktUI/issues/new) with what you did, what you saw, the look, and where: Mac,
Linux, Windows or which browser. A picture helps more than anything. Wishes are welcome there too.

## Licence

MIT. Fonts and icons have their own licences: `assets/fonts/licenses`.
