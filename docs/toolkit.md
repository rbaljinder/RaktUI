# Blood's own toolkit, and windows of your own

RaktUI brings a copy of Blood's UI toolkit, `pkg/ui`, with changes it needs. An app that starts with RaktUI takes both from here and never
thinks of it. This page is for an app that

- draws itself with Blood's own `ui` already and wants RaktUI's components beside what it has, or
- opens its windows with `ui.app.Runner`, or has another loop of its own, in place of `raktui.run`.

A small app that does both is `plain/window`. This starts one of your own from it:

```
python3 tools/start.py ../my-app --from window
```

## RaktUI on Blood's own toolkit

Take `raktui` from the folder `plain/raktui` in place of `raktui`, and `ui` from Blood:

```blood
deps: [
    Dep {
        name: "raktui"
        source: .Git { url: "https://github.com/rbaljinder/RaktUI", rev: "a commit", path: "plain/raktui" }
        caps: [.Fs]
        allow_ffi: true
    }
    Dep { name: "ui", source: .Blood, allow_ffi: true, allow_callbacks: ["blood_ui_live_relayout_cb"] },
    Dep { name: "ui.app", source: .Blood, allow_ffi: true },
]
```

It is the same library, file for file, but for `core/toolkit.blood`: the one place where RaktUI asks something of the toolkit that Blood's
does not have. `tools/plain.py` writes the folder, and CI checks that it is up to date. Everything compiles and draws alike, and these are
different:

| | on Blood's own toolkit |
| --- | --- |
| Copy, cut and paste | in fields of one line. Not in `text_area`, the grid editor, or as a block into the key and value editor |
| Languages read from the right | the words are, the page is laid out from the left |
| Files | none can be dropped or chosen, and `Theme.save` and `Theme.visit` do nothing: save files and open addresses your own way |
| A screen reader | hears a button where RaktUI's toolkit says tab, menu or link |
| Labels | a press on one does not go to its field |
| Movement | takes the toolkit's own times, a button does not sink as it is pressed, and what comes in from the side fades in |
| Smooth corners | the box and its border have them, a focus ring and a solid shadow round it do not |
| Edges | are not put on whole dots of the screen, so a thin line can look softer |
| Icons made of blocks, as in Ichor and Vein | are drawn as lines |
| Fingers | press and scroll as the toolkit has it |

`raktui.live`, `raktui.news` and `raktui.sql` are for RaktUI's own toolkit for now.

**On Linux**, Blood 0.0.28 compiles its own `ui` directly as a fetched package too; if you ever need to hack on the toolkit itself, copy `pkg/abi` and `pkg/ui` from Blood's repository and `plain/raktui` from here into your workspace, and leave `source` out of what names them.

## A window of your own

`raktui.run` does four things round the frames it draws. In a loop of your own you do them:

1. **Before the first frame**, give the window the look's fonts. `t.fonts()` lists them, each with its face number and its file:
   `for f in t.fonts() { r.font(f.face, f.file) }`. Do it again after the look has changed.
2. **First thing in `draw`**, say `t.ready(mut v)`.
3. **After each turn of the loop**, and for each window, say `t.after(mut window, mut scene)`. It tells the controls what they need of the
   frame just drawn, such as how wide a chart is, moves the focus into a dialog and back out, and puts copied words on the clipboard. It
   answers how many milliseconds the loop may wait for something to happen: `0` where there is something to draw.
   Where the loop sees the host's events, `t.hear(ev, scene, window)` after each and `t.finish(mut v)` last in `draw` have words that are
   only read taken with the pointer and copied, and the arrow keys go along a `navigation_group`. `ui.app.Runner` keeps the events to itself, so there it is not to be had.
   With a loop of your own, hand what `t.owed(scene)` answers after `t.after` to `scene.input`: menus that open and close by themselves need it.
4. **If a form checks a field as it is left**, ask `t.left()` after that and hand what it says to `Checks.left`.

With `ui.app.Runner` it is this, where `draw` and `on` are the app's own:

```blood
let r = ui.app.Runner.open<ui.app.Main, Msg>()
defer r.close()
for f in s.t.fonts() { r.font(f.face, f.file) }
r.wake_now()
while r.next(mut s, { _s, sh => sh.window(ui.app.MAIN, "Drop Inn", 900.0, 820.0) }, { _w, s, v => draw(s, mut v) }, { s, move msg, cmds => on(mut s, move msg, mut cmds) }) {
    // There is no window where it could not be opened.
    let .Some(ix) = r.find_slot(ui.app.MAIN) else { return 2 }
    let slot = r.take_slot(ix)
    if move slot is .Some(win) {
        let wait = s.t.after(mut win.sh, mut win.session.scene)
        r.restore_slot(ix, move win)
        r.set_idle_wait_ms(wait)
    }
}
```

With several windows, give each a `raktui.Theme` of its own, because a theme remembers what its window has just drawn, and let the loop wait
for the shortest of the answers.

An app that changes its look calls `t.change()` in the loop, before the next turn, as `raktui.run` does.

## What an app of your own draws

This is in RaktUI's copy of the toolkit, and not in Blood's.

**A glow** is light about a point, for a lamp, a spark or what is hot. Right after a row, column or stack is opened, and before anything is in it:

```blood
let _ = v.glow(120.0, 80.0, 60.0, 60.0, ui.Color { r: 1.0, g: 0.3, b: 0.05, a: 1.0 })
```

The middle, how far it reaches beside it and above it, and its colour, in light as all of the toolkit's. A last number says how soon it falls
off: 0.2 is a small bright core, 0.45 a lamp, and 1 is nearly even. It is painted in order with `v.paint_rect`, and answers `false` where
`paint_rect` would.

**A control of another shape than its box**, such as a slice of a round menu, says so after `on_click`:

```blood
for n in 0..8 {
    v.stack("slice$n", ui.Box { w: .Fixed { pt: 240.0 }, h: .Fixed { pt: 240.0 } }) { v =>
        v.on_click(.Chose { n })
        v.shape(.Ring { at: ui.canvas.Pt.new(120.0, 120.0), inner: 50.0, outer: 120.0, from: n.to_f32() * EIGHTH, to: (n + 1).to_f32() * EIGHTH })
    }
}
```

`.Ellipse` fills the box, and `v.shape_within([…])` takes three corners or more, which go round it one after another. Points are the control's
own, from its corner at the top left, and the angles are those of a canvas's `arc`: in radians, nought to the right and clockwise. Hover, a
press and letting go of it, a drag, the right button and a finger go by the shape; beside it they are on what lies under the box, so the
slices can share one. Layout, a screen reader and the keyboard have the box. In a browser a link with a shape is opened by it, but the
browser's own menu and a new tab are for all of its box.

**A canvas that is full** draws the first 256 strokes and 128 triangles of what it is given, and nothing of the rest. The first time that it
happens, a line on the standard error, or in the browser's console, has the canvas's key and how many were left out. Windows draws 16384
boxes and as many strokes of one window, and there a window says the same of itself. In a test, `window.left_out()` is what was said so far:

```blood
let _ = scene.step(app, mut window, ui.OutlineText {})
assert window.left_out().len() == 0
```

**A shader of your own** fills the boxes that you paint with its number, from 1 to 8. Give it to the theme before the window opens, once for
each of the systems that your app runs on:

```blood
t.keep_material(1, raktui.Material {
    wgsl: RINGS_WGSL    // Linux
    glsl: RINGS_GLSL    // browsers
    hlsl: RINGS_HLSL    // Windows
    msl: RINGS_MSL      // a Mac
})
```

and paint with it in `draw`:

```blood
let _ = v.paint_rect(ui.PaintRect { at: ui.Rect.new(0.0, 0.0, 160.0, 160.0), fill: blue, radius: 12.0, material: 1, numbers: [9.0, s.phase, 0.0, 0.0] })
```

What you write is one function. It is asked for each pixel, and answers its light: linear, and multiplied by its alpha.

```wgsl
fn material(m: Material) -> vec4<f32> {
    let p = m.at / m.size - 0.5;
    return m.fill * (0.5 + 0.5 * cos(length(p) * 6.2832 * m.numbers.x + m.numbers.y));
}
```

In GLSL ES 3 it starts with `vec4 material(Material m)`, and in HLSL and MSL with `float4 material(Material m)`. `m` has:

| | |
|---|---|
| `at`, `size` | where in the box the pixel is, from its top left, and how large the box is, in points |
| `fill` | the colour of the `PaintRect`, in the form of the answer |
| `numbers` | its four numbers, of half precision: a time does well between 0 and 1, and badly in milliseconds |
| `scale` | how many pixels a point has |

Corners, border, clip and fading in and out are put to the answer, so the function need not know of them. The toolkit's shaders are in the
same text: give further functions and constants of yours names that start with your app's.

The box is a plain one of its `fill` where a system has no shader, where it does not compile, and in an SVG. `t.material_fault(1)` has what
the compiler said from the first frame on, and so has the log, with the lines counted as in your text. In a browser the theme is given it in
`web/app.blood`, where `opened` takes `mut t`, and all windows of the page share their eight. An app with a window of its own calls
`window.material(1, ui.MaterialSource { … })`, which answers `.Ready`, `.Plain` or `.Wrong { why }`. On Windows an app has to be built with
clang 19 or newer for it. Blood's own toolkit always draws the plain box.
