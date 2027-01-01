# Theming

A window wears a look, a palette and a mode. The look decides everything but the colour of the accent: type, corners, lines,
shadows, spacing, how a table or a menu is drawn. The palette is the accent and what is mixed from it.

```blood
let t = raktui.Theme.load("assets", "lumen", "cobalt", .Light)?
```

`raktui.LOOKS` and `raktui.PALETTES` name what comes with the library. From an app's `on`, `t.ask(look, palette, mode)` changes
clothes before the next frame, `t.density` how large everything is, and `t.motion = .Still` has nothing move.

There are four ways to make it yours: one colour, a look from a few choices, a look written in Blood, and one part.

## One colour

Where a palette's name goes, a colour goes too:

```blood
let t = raktui.Theme.load("assets", "lumen", "#2d4fd6", .Light)?
```

By day the accent is the colour as you wrote it. By night it is lit until it reads on a dark panel, as mistri does it. Hover and
press shades, tints, rings, links and a chart's first series follow. Nothing has to be built, so a customer's own colour can
come out of a database and be worn a moment later.

Where the accent is as red as an error, a field that is typed in is ringed in the colour of its text, so that red says only that
something is wrong. Buttons and links keep the accent.

What was picked by hand and not mixed, such as the later series of a chart, comes from the palette nearest to your colour. The
library knows the difference from its tables: they hold every shade in 14 palettes, so how far a shade follows the accent can be
read off them (`raktui/core/brand.blood`).

## A look from a few choices

Bloodpanel has a page for it, *Make a look*: a colour, a paper, corners, room, letters, lines, shadows, and whether it burns. Every
component follows while you choose. What you made is in the page's address, to send to someone, and under *The file* as Blood, to
save as `looks/mine.blood` and go on from.

In an app the same choices are a value, so its users can be given them too:

```blood
let look = raktui.Sketch { accent: 0x2f6f4e, paper: 0xe8c98a, tint: 0.6, round: 12.0, titles: "newsreader" }
let worn = raktui.dress(look, "assets", "mine", .Light)?
t.put_on(move worn)
```

`on` reads no files, so an app that goes from day to night dresses in both as it starts, and keeps the two:

```blood
// In `show`, before the window: a base brings what `dress` reads, see "What an app ships".
let day = raktui.dress(look, "assets", "mine", .Light)?
let night = raktui.dress(look, "assets", "mine", .Dark)?
raktui.run("Mine", 640.0, 480.0, day.clone(), Page { day: day.clone(), night: move night })

// In `on`:
.Turn => t.put_on(if t.mode == .Dark { s.day.clone() } else { s.night.clone() })
```

`raktui.dress` takes about 12 ms, so it can follow a slider. Words stay readable whatever the colour: `raktui.words_on` picks what is
written on it, and `raktui.ink_on` darkens or lights it until it reads beside the paper. Letters are set in the nearest font files
there are of their family until `tools/fonts.py` has cut those of the look itself. A family that lies nowhere in `assets` is not drawn at all, and the
words come out in the plainest face: bring it with `--family`, below. `look.source("assets")` writes the file, and
`look.words()` the few words for a link, which `raktui.Sketch.read` takes back.

## A look written in Blood

A look is a small type that says where it starts from and what differs:

```blood
/// A quiet reading room: pale blue paper, square corners, a serif for what is a title.
pub struct Library {}

impl raktui.Look for Library {
    fn card(x: Library) -> raktui.LookCard {
        raktui.LookCard { id: "library", label: "Library", base: "lumen", hues: [raktui.Hue { name: "spine", like: "teal" }] }
    }

    fn tokens(x: Library, mut d: raktui.LookTokens) {
        if d.mode == .Light { d.ground = 0xf2f6f7 } else { d.surface = 0x1a2529 }
        if d.palette == "spine" { d.accent = if d.mode == .Light { 0x006976 } else { 0x85d6dc } }
        if d.mode == .Light { d.primary = d.accent; d.on_primary = 0xffffff } else { d.primary = d.accent; d.on_primary = 0x10282b }
        d.radius = 3.0
        d.radius_field = 3.0
        d.control = 32.0
        d.weights = raktui.Weights { regular: 400.0, medium: 550.0 }
        d.families = raktui.Families { heading: "newsreader" }
        d.lift_card = .Some([raktui.shade(0x000000, 0.08, 1.0, 2.0)])
    }

    fn parts(x: Library, mut s: raktui.Dress) {
        s.state(raktui.parts.button.FACE_GHOST_MD, .Hover) { p => p.underline = true }
    }
}
```

Everything not said is the base's. The compiler checks the names, and an editor lists them: `raktui.LookTokens` holds the colours,
corners, heights, spaces, sizes, weights, families and shadows a look is made of, with what each is for.

**`tokens`** runs once for each palette and mode. The tokens hold what the base has there, so change what you want and leave the
rest. For a brand that is more than `accent`: `primary` and `on_primary` are the main button, which most bases keep near black, `ground`,
`surface`, `raised` and `field` are what things stand on, `ink` and `muted` what is written, and `line` and `line_control` the borders. `blood show
raktui.LookTokens` has them all. Every part of every component follows: a button's hover shade, the ring round a field, the lead of a table's row, in 5000
parts and not only in those you thought of. Your own palettes come first; `like` names the one of the base's that yours is
nearest to, for the few colours no token says. The fifteen others work too, and so does any "#2d4fd6".

`d.smooth_corners = true` bends every corner in slowly, as those of macOS do, with its border, its focus ring and its shadow. It shows
from a radius of about 10 on. For one part alone, set `p.smooth` in `parts`.

**`parts`** runs after that, and changes single parts by name, those of `raktui.parts`:

| | |
|---|---|
| `s.part(id) { p => ... }` | a part in every state it has; `s.run(id, n)` for a series |
| `s.state(id, .Hover) { p => ... }` | one state alone |
| `s.cut(id) { c => ... }` | the family, weight and features its letters are cut from |
| `s.every { p, c => ... }` | every part: a grid all of it stands on, one face for all |
| `s.get(id)`, `s.behind(id)`, `s.tokens` | what a part is now, what it lies on, and the tokens it came from |

`raktui.over(ground, ink, 0.08)` lays one colour on another, `raktui.shade` is one shadow of a list; one with no blur and a spread of
0.5 is a hairline.

**`manner`** says how things are drawn that are not boxes of so many points. Ticks can be written instead of drawn, a bar can be
made of characters, a card's title can stand in its frame:

```blood
    fn manner(x: Library) -> raktui.Manner {
        raktui.Manner { cell_w: 8.0, cell_h: 18.0, check: ["[ ]", "[x]", "[-]"], meter_full: "█", meter_left: "░", title_in_line: true }
    }
```

With it goes `p.rule`: a border as wide as a character cell with a `.Single`, `.Double` or `.Heavy` line through its middle, for a
part or for one of its states. A component that can be drawn in more ways than one asks `t.manner`; to add a recipe, give
`raktui.Manner` a field that says by default what is done now, and ask for it where the thing is drawn.

### A terminal

`looks/ichor.blood` goes as far as this reaches: a terminal in which everything stands on cells of 8 by 16. By night it is a tube in
one of four phosphors, `ichor` (blood red), `phosphor` (green), `ember` (amber) and `ice`; by day a teletype's paper with a second ribbon.
`s.every` puts sizes, padding and gaps on the grid and lights the base's greys in the tube's colour; the rest is `p.rule`, two more
fields of a part and the recipes below. `examples/nightwatch` is a screen made for it.

| | |
|---|---|
| `p.halo` | how far letters built of blocks shine: a soft light of their own colour. Other letters are left sharp |
| `p.cast` | the colour of a shade in ░ down the right side and along the foot of what opens over the page |
| `button_open`, `button_close` | `[Save]`, for buttons with no ground of their own |
| `meter_fine` | a bar of █ that ends at an eighth of a character, and is one piece |
| `busy` | the characters a sign of work goes through: `"⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏"` |
| `scroll_way` | the shade under a scroll bar's thumb |
| `plot` | `"braille"`: charts and sparklines in dots, two across and four down to a cell, bars too, with a line at their value |
| `icons` | `"blocks"`: icons built of squares, nine across and nine down, each a whole number of the screen's dots (`tools/icon_blocks.txt`) |
| `banners` | figures and the largest headings in letters built of blocks |
| `block_caret` | the caret is a block that blinks |
| `comes` | how titles and figures come in: `"typed"` or `"decoded"`, in a fifth of a second |
| `scan` | how strong the lines of the tube are over the window; half as strong in a light mode |

Lines, blocks, shades and braille are drawn as shapes on the cell and not taken from a font, so they meet without a gap at any size;
`raktui.cells` draws a row of such characters in a component of your own, `raktui.Dots` is a field to plot on, `raktui.banner` writes large.
With `Theme.motion = .Still` nothing blinks, turns or comes in, and assistive technology is told the whole words from the start.

### Fire

`looks/brimstone.blood` is iron over a fire: plates with a lit edge and rivets, figures as large as a gauge's, and what a chart is
filled with burns. Any look can have what it is made of:

| | |
|---|---|
| `fire` | how large a pixel of flame is, in points: bars, areas, meters and gauges burn, and a line says where the true value is |
| `forged` | main buttons have a molten core; flames climb under the pointer, a press strikes sparks. Switches and sliders are slabs in molten grooves, ticks are branded into their boxes, chosen round buttons glow like rivets, chosen days are struck, and selects burn along their foot while they are open |
| `embers` | how strong the light of a fire under the page is, with cracks in the ground and sparks that rise |
| `p.rule = .Plate` | a two-toned edge, `p.ink` its light and dark sides, and a rivet in each corner of a box large enough |
| `p.cast` on letters | the edge they stand on |

A fire is worked out from its place and the time, twelve times a second and only while some of it is in the window. With
`Theme.motion = .Still`, and in pictures, the flames stand still.

### Looks that play

Six looks are playful and can still be worked in: `floppy` (`desktop`), `riso` (`bubblegum`, `citrus`), `blueprint` (`cyanotype`),
`arcade` (`neon`), `gumdrop` (`strawberry`, `blueberry`) and `blood`, which is after blood-lang.org and has the palette of its name. What they are made of is there for any look:

| | |
|---|---|
| `p.rule = .Bevel` | the edge of a key: a hard step outside, a softer one within. `p.ink` gives the light and the dark sides; swapped, it is let in |
| `p.rule = .Ticks` | a hairline whose corners are crossed, on boxes large enough |
| `p.rule = .Glaze` | a light over the upper part of a box |
| `p.rule = .Torn` | the fill reaches unevenly past the box by up to a point and a half, as ink does under a rubber stamp; a thin line is torn along its length, as a brush leaves it |
| `plot: "braille"` | bars, lines, dials and trends are rows of dots, also where there is no grid of characters |
| `p.cast` with `p.shift_x` | letters printed twice, the first time so far to the right and `p.shift_y` down |
| `p.halo` on a box | its soft shadows are lights in their own colours |
| `band` | titles of cards and dialogs stand in a band from edge to edge, filled as `CARD_HEAD` and `DIALOG_HEAD` say |
| `blocks` | bars, meters and dials are cut into blocks so many points long |
| `overprint` | bars and dials are printed in two inks, with a third colour where they lie over each other |
| `assorted` | bars that stand alone, the rows of a breakdown and a dial take the chart's colours in turn |
| `rimmed` | pale colours get a deeper edge in charts, and lines are drawn in it, so that they stand out by three to one |
| `weave`, `weave_step`, `weave_ink` | the ground: `"grid"`, `"dots"`, `"stars"` or `"sprinkles"`, how far apart and how strong |

`looks/toys.blood` has what they share: `keys` shapes every button in each of its states, `panels` every card, and `easily_read` moves
words that are hard to read towards black or white until they are not. `looks/toys_tests.blood` asks every part of each look, in every
palette, by day and by night, whether it can be read on what lies behind it: `Proof` there wraps any look of yours in the same question.

### Looks people know

Four looks start from interfaces many have worked in, each with a palette of its own that comes first:

| | |
|---|---|
| `plain`, `soot` | greys without a tint, a main button as good as black, corners of 8 to 10 points, a wide grey ring: after shadcn/ui |
| `meridian`, `dusk` | near-black with a cold tint, hairlines, rows close together, indigo for what comes next: after Linear |
| `leaf`, `ribbon` | a white page beside a warm grey side, hardly a line, muted tags, a blue main button: after Notion |
| `delta`, `onyx` | black and white, frames one pixel wide, large tight titles, blue for links and focus: after Vercel |

What they share is in `looks/common.blood`: controls without a bevel (`flat`, `push`), one ring for everything (`ringed`), a side
rail (`side_rail`), quiet tags (`outlined`, `tags`). A look of your own can call them too. `dials` in the look's `raktui.Manner`
draws the way of a gauge in the colour of a bar's.

### To wear it

Put the look into the `looks` package, name it in `looks/main.blood`, and write its tables and cut its faces, the second time for the letters
of Polish, Turkish, Russian and their like:

    blood run looks.main -- library
    python3 tools/fonts.py --only-add
    python3 tools/more.py

It takes seconds and neither a browser nor node. The look is then a folder like any other, for `Theme.load`, `tools/pack.py`, the
gallery and the browser build. While you work on it you can skip the files and ask for the theme itself:

```blood
let t = raktui.dress(looks.Library {}, "assets", "tide", .Light)?
```

A look can start from any that has roots, in `assets/roots`: `lumen` and `mono`. They say what each number of each part hangs on,
and were measured in a browser once; `node tools/extract.mjs --roots --look parlor` measures another. When an
area's parts change, its roots are measured again (`--roots --look lumen fields`); `blood test looks` says where. `looks/vein.blood`,
`looks/ichor.blood`, `looks/brimstone.blood` and the four above are whole looks made this way.

**Letters for words of your own.** A part brings its face along. For words an app draws itself, such as a figure three times the size of any title,
`t.face("bricolage", 700)` gives the face that is nearest to that family and weight, for `ui.Font.aligned(76.0, face, .Center)`, or `.None` where
`assets` has none of the family. Ask before the window opens, and again after another look is put on, which brings faces of its own.

## Make it look like what you have

An app that has controls of its own can move to RaktUI without anybody noticing. `parts` sets every part by name, and `raktui.matches`
says which are still off: it draws one component without a window and holds it against a picture of the control you have. For one button
it goes like this; `examples/alike` is all of it, for a button drawn with plain `ui`.

**1. Take the pictures.** One for each state, `rest`, `hover`, `pressed`, `focus` and `disabled`, by day and by night, with some of the page
round the button. Twice as many pixels as points is best, since the colour of thin letters is hard to tell in fewer. A screenshot does, saved
as PNG. On a Mac choose the display's sRGB profile for it, or its colours are not the ones you wrote down.

**2. Draw the same with RaktUI.** The same page, the same place, the same words, and what is not the look's to say, such as a width:

```blood
fn draw(a: raktui.Dressed<bool>, mut v: ui.View<()>) {
    let page = v.style(ui.Style { bg: .Some(a.theme.ground()) })
    v.col("page", ui.Box { style: page, w: .Fill, h: .Fill, align: .Center, justify: .Center }) { v =>
        v.row("room", ui.Box { w: .Fixed { pt: 136.0 }, h: .Hug }) { v =>
            raktui.button(mut v, a.theme, "give", "Give blood", raktui.ButtonSpec { variant: .Primary, block: true, disabled: a.app }, ())
        }
    }
}
```

**3. Write the look,** as far as you know it, and ask. The picture is 200 by 72 points here, and `false` is what `draw` gets as `a.app`:

```blood
let t = raktui.dress(Mine {}, "assets", "clay", .Light)?
t.density = .Compact
t.like_css()
let off = raktui.matches("button-hover.png", 200.0, 72.0, mut t, false, raktui.MatchSpec { state: .Hover }, draw)?
```

`.Compact` makes a point a point: a look is drawn an eighth larger otherwise. `t.like_css()` stands words by their line, as a browser and
plain `ui` do, where RaktUI has the capitals in the middle. An app that keeps its own controls says both when it starts, too.

**4. Set what it names,** until `off.why()` is `.None`. Until then it reads like this, in points from the picture's corner:

    off at 157.5, 16, 10.5 wide and 10.5 high
        button.FACE_PRIMARY_MD: h 40, radius 10 11 10 10, padding 0 12, gap 6, bg #7a3b28, fg #fff8ef, letters 14, lines 20, inter 600, track -12

The part that covers most of the place is first. To find out, each part is drawn in other colours and what changes is looked at, so what is named is
what is seen there, whichever way the component draws it.

**5. Keep it as a test,** and no newer RaktUI changes the look without your noticing: `assert off.why() == .None`. The package needs
`caps: [.Env, .Fs, .Stdio]` and the test `provide { std.sys.Host, ui.WindowHost }`.

What differs only by how the edges of letters are smoothed is left out. A browser smooths corners its own way as well: for a picture from one start
from `raktui.MatchSpec.browser()`, which finds a corner a point off all the same. `off`, `shade` and `letters` say how far a colour may be off at an
edge, on an even ground and in letters. With `phone: true` a control is as high as a finger needs it, as in a narrow window.

## What an app ships

A look is a folder of tables and letters, and there are two ways to give an app one. Neither writes anything beside the program.

RaktUI's own `assets` is another matter. It holds letters once and not once for each spacing and height of a line, so an app that is told
`"assets"` in RaktUI's folder makes the font files of a look there, 6 to 9 MB, the first time it wears it. Where that folder cannot be written to,
make them beforehand, all of them or those named: `python3 tools/cuts.py`.

**Beside the program.** `python3 tools/pack.py ../app/assets workshop` gathers the look into a folder, about 9 MB, and `Theme.load` is told
where that is. Several looks can lie in it, to choose from while the app runs. For a look of the app's own with `raktui.dress` add `--base`, and
`--family` for letters its base has not: `python3 tools/pack.py ../app/assets lumen --base --family newsreader`.

**Inside the program.** `python3 tools/carry.py ../app workshop` writes the look down as `carried.blood`, a file of the app's own source, and
the app says

```blood
let t = raktui.Theme.load(app.carried.folder()?, "workshop", "cobalt", .Light)?
```

with the app's name for `app` and `caps: [.Env, .Fs]` in its package. The program then runs from anywhere with nothing beside it, and draws
the same to the pixel. Blood's toolkit opens letters from files, so `folder` lays them out once, in the reader's cache folder: `~/.cache/raktui`
on Linux and `~/Library/Caches/raktui` on a Mac. That takes a moment the first time, and 0.04 s at every start after it.

| inside the program | |
| --- | --- |
| Workshop, light and dark, every palette | 1.1 MB |
| Workshop in light only, `--mode light` | 1.0 MB |
| Ichor, which is set in one family | 0.6 MB |
| Lumen | 1.3 MB |
| Atelier, the largest | 2.2 MB |
| with the letters of Polish, Turkish, Russian and their like, `--more` | up to 0.4 MB more |
| RaktUI's own words in other languages, `--words de,fr` | 0.02 MB each |
| for a look of the app's own with `raktui.dress`, `lumen --base` | 1.5 MB |

A program with a chart, a table and a drawn answer comes to 5.4 MB with its look, as `python3 tools/start.py ../my-app --from figures --inside`
starts one. Only what an app draws is in it, so there is no smaller RaktUI to choose. What Blood fetches of RaktUI for an app is its
source, 3 MB, and none of the assets.

## A theme file of mistri's

If you have one already, it works as it is:

```ts
import { defineTheme } from '@mistriwork/mistri/app';

export const harbor = defineTheme({
  id: 'harbor',
  label: 'Library',
  extends: 'lumen',
  colors: {
    light: { accent: '#006976', ink: '#202c30' },
    dark: { accent: '#85d6dc', surface: '#1a2529', ink: '#ecf4f4' },
  },
  shape: { radius: { control: '3px', field: '3px' } },
  type: { font: { heading: 'Newsreader, serif' } },
  recipes: { tabs: 'pill', status: 'dot' },
});
```

Say only what differs from the look you start from; mistri's own guide lists every key. Then, from a checkout of this repository
with mistri beside it:

    node tools/extract.mjs --theme ../app/theme.ts
    python3 tools/pack.py ../app/assets harbor

The first dresses mistri's real components in your theme, reads what every part comes to, and cuts the fonts it names. The second
copies what your app ships. It is worn like any other, and its palettes are `default` and those the theme lists:

```blood
let t = raktui.Theme.load("assets", "harbor", "default", .Light)?
```

A theme file may export several themes. To use a font the library does not have, export its files beside them:

```ts
export const fonts = { Recoleta: { 400: './Recoleta-Regular.ttf', 700: './Recoleta-Bold.ttf' } };
```

Check that the font's licence lets you ship it with an app.

To see your theme beside mistri's drawing of it, area by area:

    node tools/compare.mjs button --theme ../app/theme.ts --look harbor --palette default

## One part

What a look says of a part is a plain value, `raktui.Part`. Take it, change what you like and draw with it:

```blood
let card = raktui.Part { bg: .Some(ui.Color.from_rgb(0xfff4d6, 1.0)), fg: ui.Color.from_rgb(0x3b2f14, 1.0), ..t.part(raktui.parts.layout.CARD_DEFAULT).to_owned() }
raktui.box(mut v, t, "note", card, .Col, ui.Box {}) { v => raktui.text(mut v, "said", card, "Back on Monday") }
```

To build a component of your own, start from the behaviours, which bring the keyboard, the pointer and what a screen reader is
told, and draw it as you like. What is more than a button says so: `v.stands_as(.Tab)`, `.TabList`, `.Menu` or `.MenuItem` after it is drawn, and
`v.leads_to(address)` for a link.

## What does not carry over

A theme's `stylesheet` is not read, and neither are `type.faces`: export `fonts` instead. mistri's checks of a theme (contrast,
tones that read alike) run in mistri: `npx mistri check`.
