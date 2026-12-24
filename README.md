# RaktUI

A UI library for [Blood](https://github.com/anomalyco/blood). Over two hundred components, 14 looks and 15 palettes, light and
dark, drawn by the GPU: in a native window, or on a canvas in the browser from the same source. Try it at
[raktui.dev](https://raktui.dev).

- **Components** for whole products: tables that sort, group, edit and hold a hundred thousand rows, charts, forms, pickers,
  boards, a scheduler, editors, menus, dialogs, an app's frame, and the parts of an assistant. Made for the keyboard as well as
  the pointer.
- **Looks** that change more than colours: shape, type, spacing, borders and shadows. An app can change its look, palette, mode
  and density while it runs.
- **Your own theme**: a small file with your colours, type and shapes, or just one brand colour. See `docs/theming.md`.
- **Layouts** for the page round the components, and five whole pages made of them. See `docs/layouts.md`.
- **State and data in one way**: the app holds its values and gets messages. What it wants from an API or a database it asks for
  by name, a Blood service answers, and the answer comes back as a message. `examples/records` is a table kept in SQLite.

## Try it

You need [Blood 0.0.19](https://github.com/anomalyco/blood#install) and clang 16 or newer: on a Mac Apple's own will do; on
Linux `tools/linux.sh` installs all of it on Ubuntu 24.04. Fetch what the library depends on, once:

    blood pkg fetch

**Bloodpanel**, every component on its own, to press, type in and drag, with its settings and its source:

    blood build showcase.main -o .artifacts/showcase
    .artifacts/showcase

**The sample app**, a blood donation centre with its donors, drives, stock and rota:

    blood build centre.main -o .artifacts/centre
    .artifacts/centre
    .artifacts/centre --look parlor --palette teal --dark

**Both in a browser**, from the same source:

    python3 web/build.py centre showcase
    python3 -m http.server --directory .artifacts/web 8765

The sample app is then at <http://localhost:8765>, Bloodpanel at <http://localhost:8765/showcase.html>. They have to be served:
a browser does not run them from a file. On a Mac this build needs a clang that knows WebAssembly, which Apple's does not:
`brew install llvm lld`, and put `BLOOD_CC=$(brew --prefix llvm)/bin/clang` before `python3`.

Start them from this folder, where the looks and fonts are, or say where those are with `--assets DIR`.

## Use it

There is no version yet: name a commit where it says `rev`, or a `tag` once there is one. In the app's
`package.blood`:

```blood
Package {
    name: "counter"
    caps: [.Fs]
    entry: "counter.main"
    deps: [
        Dep {
            name: "rakt"
            source: .Git { url: "https://github.com/rbaljinder/RaktUI", rev: "<commit>", path: "rakt" }
            caps: [.Fs]
            allow_ffi: true
        }
        Dep {
            name: "ui"
            source: .Git { url: "https://github.com/rbaljinder/RaktUI", rev: "<commit>", path: "pkg/ui" }
            allow_ffi: true
            allow_callbacks: ["blood_ui_live_relayout_cb"]
        }
    ]
}
```

Both come from here, because `pkg/ui` is Blood's toolkit with changes RaktUI needs. `allow_ffi` lets them run native code, which
is how the toolkit opens a window. Then `blood pkg lock`, and from a checkout of this repository copy the looks the app wears,
7 MB for one:

    python3 tools/pack.py ../counter/assets workshop

The app itself, which is also `examples/counter`:

```blood
/// The smallest app: a window, a button, and a number that the button raises.
namespace counter

struct Counter { count: u64 }
enum Msg { More }

impl rakt.App<Msg> for Counter {
    fn draw(s: Counter, t: rakt.Theme, mut v: ui.View<Msg>) {
        let ground = v.style(ui.Style { bg: .Some(t.ground()) })
        v.col("page", ui.Box { style: ground, w: .Fill, h: .Fill, align: .Center, justify: .Center }) { v =>
            rakt.button(mut v, t, "more", "Pressed ${s.count} times", rakt.ButtonSpec { variant: .Primary }, .More)
        }
    }
    fn on(mut s: Counter, mut _t: rakt.Theme, _msg: Msg, mut _cmds: ui.Cmds<Msg>) { s.count += 1 }
}

pub fn main() -> u8 needs { std.sys.Fs } fails { std.sys.IoError, std.Malformed } {
    provide { ui.WindowHost } { show()? }
}

fn show() -> u8 needs { std.sys.Fs, ui.WindowHost } fails { std.sys.IoError, std.Malformed } {
    let t = rakt.Theme.load("assets", "workshop", "cobalt", .Light)?
    rakt.run("Counter", 480.0, 320.0, move t, Counter { count: 0 })
}
```

The app holds every value and gets a message when a control changes it. `t.ask(look, palette, mode)` in `on` dresses the window
anew, and `t.density` makes everything in it larger or smaller.

## What is where

| | |
| --- | --- |
| `rakt/` | the library: `core` (theme, drawing, window loop), one file a component, `parts` (generated) |
| `rakt/behaviors/` | dragging, resizing, arrows, editing in place, without a look: [building your own component](docs/building-blocks.md) |
| `examples/` | `counter`, the smallest app; `list`, a shopping list with undo, kept in a file; `form`, one worked by keyboard that says what is wrong with it; `centre`, a blood donation centre and its drives, one short file a page; `records`, a table kept in SQLite, behind an API or in memory; `layouts`, five whole pages; `blocks`, two components of an app's own; `agent`, a window of a coding assistant, in a look of ours; `nightwatch`, one screen in the terminal look |
| `web/` | the build for the browser |
| `gallery/` | every component on show, and the headless renderer the comparison uses |
| `bloodpanel/` | a showcase window for any library built on Blood's `ui`; knows nothing of RaktUI |
| `showcase/` | RaktUI in Bloodpanel: a story to play with for every component, and the specimens behind them |
| `looks/` | looks written in Blood, `vein`, `ichor` and `brimstone`: [theming](docs/theming.md), [Vein](docs/vein.md) |
| `assets/` | theme tables, fonts and icons, all generated |
| `reference/` | the same specimens made with mistri's own components, for the browser |
| `tools/` | `extract` (tables), `fonts`, `icons`, `inspect`, `compare`, `references`, `build`, `pack` (an app's assets), `vendor` |
| `pkg/` | Blood's UI toolkit, with the few changes in `pkg/PATCHES.md` |
| `docs/layouts.md` | which layout for what, and five whole pages made of them |
| `docs/state.md` | where state lives, and data from a database or an API |
| `docs/theming.md` | a theme of your own |
| `docs/porting.md` | how a component is made and measured |
| `docs/status.md` | what is ported, how close it is, and what is not |

## Where it comes from

The design is [mistri](https://mistriwork.dev)'s, a library for React. Its colours, sizes, type and shadows are read out of the
real components by a browser into theme tables, which the widgets here draw from, and a tool compares the two pixel by pixel.
`docs/status.md` says how close each area is, what differs on purpose, and what is missing.

The reference and the extraction need a mistri checkout next to this one, or `MISTRI_DIR`.

## Licence

MIT. Fonts and icons have their own licences: `assets/fonts/licenses`.
