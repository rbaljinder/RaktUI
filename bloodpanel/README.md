# Bloodpanel

A showcase window for components built on Blood's native `ui`, one situation at a time: what Storybook is to the web. It
knows nothing of any library in particular. Yours hands it a list of stories and draws the one it is asked for.

- **Tree and search.** Stories in sections, found by any words in their titles, ids and lines.
- **Canvas.** The story runs in a window of its own at its own size, so it can be pressed, typed in and scrolled, and what it
  does with its window stays there. It narrows to the room there is, as on a phone. Widths for a phone, a tablet and a desktop, zoom from 25% to 400%, and buttons that hold a
  story hovered, pressed or focused.
- **Controls** for the values a story is drawn from, **Actions** for the messages it sends, **Source** with those values
  filled in, and **Notes**.
- **Compare.** A story that names a picture of how it should look can be held against it: the story, the reference, or the
  difference, and how much of it is visibly off.
- **Axes.** Whatever your library can be dressed in (look, palette, density, light and dark) gets a picker. Where an axis has an
  option called `dark`, Bloodpanel itself turns dark with it.
- **Back and forward** through the stories you have been at, by the arrows, Alt and an arrow key, or in a browser its own buttons.
  A library with something of its own to keep, such as a look a reader has made, says it in a few words with `tells`. They go into
  the link, and `heed` gets them back. `Values.hand_over` puts text on the clipboard.
- **Only the story.** F gives a story the whole window, on its own ground. One ribbon over it has the axes, the story before and
  the one after, and a search that lists the stories beside this one. It goes once the pointer rests, and is back when that
  moves. A link keeps the view, so a clean preview can be sent.
- **Links and pictures.** A story opens from the command line as you left it, or is rendered to a PNG file without a window.

## Example

The toolkit's own button and checkbox, and a list that is ticked off, from [`example/main.blood`](example/main.blood):

```blood
/// The library's state: the theme its components are drawn in, and which jobs of the story "jobs" are done.
struct Kit { theme: ui.tokens.Theme = .Light, done: Vec<bool> = [] }

@derive(Copy, Show)
enum Msg { Pressed, Ticked { on: bool }, Done { ix: u64 } }

/// The button's kinds, under the names its control has them by.
@derive(Copy, Eq, ui.Choice)
enum Kind { Primary, Secondary, Ghost, Danger }

fn Kind.of_kit(k: Kind) -> ui.kit.ButtonKind { match k { .Primary => .Primary, .Secondary => .Secondary, .Ghost => .Ghost, .Danger => .Danger } }

fn button(mut v: ui.View<Msg>, theme: ui.tokens.Theme, now: bloodpanel.Values) {
    let kind = now.pick<Kind>("kind") ?? .Primary
    ui.kit.button(mut v, "save", now.text("label"), ui.kit.ButtonStyle { kind: kind.of_kit(), disabled: now.on("disabled") }, theme, .Pressed)
}

fn checkbox(mut v: ui.View<Msg>, theme: ui.tokens.Theme, now: bloodpanel.Values) {
    let on = now.on("on")
    // It is as wide as it may be.
    v.col("narrow", ui.Box { w: .Fixed { pt: 120.0 } }) { v =>
        ui.kit.checkbox(mut v, "all", "Every order", if on { .Checked } else { .Unchecked }, .Ticked { on: !on }, theme)
    }
}

fn jobs(mut v: ui.View<Msg>, theme: ui.tokens.Theme, done: Vec<bool>) {
    v.col("jobs", ui.Box { w: .Fixed { pt: 160.0 }, gap: 8.0 }) { v =>
        for i in 0..done.len() { ui.kit.checkbox(mut v, "job$i", "Job ${i + 1}", if done[i] { .Checked } else { .Unchecked }, .Done { ix: i }, theme) }
    }
}

impl bloodpanel.Library<Msg> for Kit {
    fn open(mut k: Kit, now: bloodpanel.Values, anew: bool) {
        if now.story != "jobs" { return }
        if anew { k.done = [] }
        let count = now.number("count").to_u64()
        while k.done.len() < count { k.done.push(false) }
        k.done.truncate(count)
    }

    fn draw(k: Kit, now: bloodpanel.Values, mut v: ui.View<Msg>) {
        let ground = v.style(ui.Style { bg: .Some(if k.theme is .Dark { ui.Theme.dark().bg } else { ui.Theme.light().bg }) })
        v.col("page", ui.Box { style: ground, h: .Fill, align: .Center, justify: .Center }) { v =>
            match now.story {
                "button" => button(mut v, k.theme, now)
                "jobs" => jobs(mut v, k.theme, k.done)
                _ => checkbox(mut v, k.theme, now)
            }
        }
    }

    fn on(mut k: Kit, mut now: bloodpanel.Values, msg: Msg, mut _cmds: ui.Cmds<Msg>) {
        match msg {
            .Ticked { on } => now.set_on("on", on)
            .Done { ix } => { k.done[ix] = !k.done[ix] }
            .Pressed => ()
        }
    }

    fn dress(mut k: Kit, _axis: str, option: str) { k.theme = if option == "dark" { .Dark } else { .Light } }

    fn settle(mut _k: Kit, mut _w: ui.Scene<Msg>) -> bool { false }

    fn waits(_k: Kit) -> bool { false }
}

fn book() -> bloodpanel.Book {
    bloodpanel.Book {
        title: "ui.kit"
        axes: [bloodpanel.Axis { name: "theme", options: ["light", "dark"] }]
        sections: [bloodpanel.Section {
            title: "Controls"
            stories: [
                bloodpanel.Story {
                    id: "button"
                    title: "Button"
                    about: "A press that does something."
                    controls: [bloodpanel.text("label", "Save changes"), bloodpanel.choice_of("kind", Kind.Primary), bloodpanel.toggle("disabled", false)]
                    states: [.Hover, .Press, .Focus]
                    source: "ui.kit.button(mut v, \"save\", \"{label}\", ui.kit.ButtonStyle { kind: .{kind}, disabled: {disabled} }, theme, .Save)"
                }
                bloodpanel.Story { id: "checkbox", title: "Checkbox", controls: [bloodpanel.toggle("on", true)] }
                bloodpanel.Story { id: "jobs", title: "Jobs", h: 160.0, controls: [bloodpanel.number("count", 3.0, 1.0, 5.0, 1.0)] }
            ]
        }]
    }
}

pub fn main() -> u8 needs { std.sys.Fs, std.sys.Env, std.sys.Stdio } {
    provide { ui.WindowHost } {
        bloodpanel.run(std.os.args(), book(), Kit {}) { mut k, mut window, move room =>
            // The theme of what the toolkit draws by itself, such as the ring around what has the keyboard.
            window.set_theme(k.theme) && room.fresh
        }
    }
}
```

`blood build bloodpanel_example.main -o ./example && ./example` runs it.

## What a library supplies

| | |
|---|---|
| `Book` | a title, sections of stories, and the axes |
| `Section` | a title and its stories; those set `aside` stand folded under one line at its end, and a search finds them too |
| `Story` | an id, a title and a size; if you like a line about it, controls, states, source, notes and a reference picture. One that `fills` is as large as the canvas, one that is `bare` has a title of its own and gets none over it, and one that is `still` has nothing in it to press |
| `Control` | made by `toggle`, `choice`, `choice_of` (an enum with `@derive(ui.Choice)`), `text` or `number` |
| `Values` | the controls as they stand, read in `draw` by name: `on`, `at`, `pick`, `text`, `number` |
| `Library` | the trait your state implements: `open` a story, `draw` it, answer `on` a message, `dress` in an axis's option, `ground` for what it draws behind a story that has the window to itself, `settle` for a library that draws from its last layout, `waits` while a story waits for time to pass, and `say` for the window's own words in another language: it is asked for everything in `SAID`, and for the names of sections, axes and options |

`run` takes the arguments, the book, the library, and a closure that readies a window before a frame is drawn in it. The
closure is where fonts and pictures are registered: it may use whatever services the caller has, and `Room.fresh` tells it
that the window is a new one.

A message needs `std.Show`, for the action log. What `on` does to `Values` moves the controls, so a checkbox that is
pressed in the story is ticked in the panel too. `now.go("field/text")` in there leads to another story, and
`now.wear("theme", "dark")` puts on another dress: enough for a first page made with the library itself.

## A story that keeps something

A list that is ticked off, a table that sorts and a field that is typed in have state. In an app the app keeps it, and here
the library does: `open` makes it, `draw` reads it and `on` changes it.

```blood
struct Kit { theme: ui.tokens.Theme = .Light, done: Vec<bool> = [] }

fn open(mut k: Kit, now: bloodpanel.Values, anew: bool) {
    if now.story != "jobs" { return }
    if anew { k.done = [] }
    let count = now.number("count").to_u64()
    while k.done.len() < count { k.done.push(false) }
    k.done.truncate(count)
}

fn on(mut k: Kit, mut now: bloodpanel.Values, msg: Msg, mut cmds: ui.Cmds<Msg>) {
    match msg {
        .Done { ix } => { k.done[ix] = !k.done[ix] }
        _ => ()
    }
}
```

`open` is called with `anew` when the story is opened or reset, and it begins from the start. It is called without when the
reader has moved a control, and then keeps what it can. `cmds.after` sends a message later, for an answer that takes a while.
With many such stories, give each area a file with a `State`, a `Msg` and these three functions, and have the library hand
on what is its: `showcase/plays` does it that way.

## Command line

```
--story ID          open at this story
--set NAME=VALUE    start with a control at this value; may be given again
--state STATE       start in rest, hover, press or focus
--width POINTS      draw the story this wide
--dark              Bloodpanel itself in dark, whatever the story is in
--full              the story with the window to itself
--help              print these arguments, and each axis with its options
--list              print the stories' ids
--shot FILE         render the story to a PNG file, without a window; to an SVG if it ends in .svg and the library can
--window            with --shot: Bloodpanel's own window around it
--shots FOLDER      render every story, one PNG file each
--AXIS OPTION       dress the library, for each of its axes
```

A picture has two pixels to a point, and no animation in it. A wrong argument is named, and the program returns 1;
2 means that no window could be opened, 3 that a file could not be written.

## Keys

| | |
|---|---|
| Ctrl K | search; Up and Down then go through what it finds |
| Alt Up, Alt Down | the story before, the one after |
| Alt Left, Alt Right, or Ctrl [, Ctrl ] | back to the story that was on show, and forward again |
| F | give the story the whole window, or take it back; Left and Right are then the story before and the one after |
| F6 | hand the keyboard to the story, or take it back; a press on either does the same |
| Escape | close what the story has open, whichever of the two has the keyboard; with nothing open, leave the full view |
| Ctrl J | open or close the panel |
| Ctrl +, Ctrl −, Ctrl 0 | zoom in, zoom out, and back to the whole story |

These stay Bloodpanel's while the story has the keyboard. On macOS it is Command in place of Ctrl.

## Adding it

```sh
blood pkg add github:OWNER/bloodpanel@v0.1.0
```

A tag or a full commit id pins it. `blood pkg add` prints what your manifest has to allow: `.Fs`, `.Stdio`, and the C code and the
callback of `ui`.

That is for when Bloodpanel has a repository of its own, and has not been tried from one. Until then it is a member of
RaktUI's workspace and takes `ui` from there. To stand alone, its manifest names where the toolkit comes from:

```blood
deps: [
    Dep { name: "ui", source: .Blood, allow_ffi: true, allow_callbacks: ["blood_ui_live_relayout_cb"] },
    Dep { name: "ui.tokens", source: .Blood },
]
```

## Limits

- It has been run on Linux only, under X11. It uses nothing of the host but what `ui` offers on macOS and Windows as well, but
  has not been compiled there.
- The canvas is a picture of the story's window, read back and uploaded for each frame the story draws. A story at rest costs
  nothing; one that animates costs a copy a frame.
- Assistive technology is told the story's title and not what is in it.
- Text can be pasted into a story and copied out of it, but a cursor shape, a full screen or an embedded surface a story asks
  for is not passed on.
- A reference is a 24-bit BMP file, since `ui` reads no picture formats and Bloodpanel needs nothing beside `ui`. The
  comparison is seen in the window only: `--shot` renders the story alone.
- A `ui` window without a ground of its own is dark on Linux whatever its theme, so a library paints one in `draw`.
- X11 does not tell the toolkit which keys are down while the wheel turns, so Ctrl and the wheel zoom on other hosts only.
