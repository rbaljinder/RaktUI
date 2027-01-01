# Text, diagrams and a whiteboard

Three components that take plain text, from a person, a file or a model, and show it in the look: `raktui.markdown`,
`raktui.diagram_frame` and `raktui.whiteboard`. All three are drawn by the library, on the desktop and in the browser alike. Bloodpanel has
them under *Writing and drawing*, with the text beside them to change.

## Markdown

```blood
raktui.markdown(mut v, t, "answer", s.text, s.read, raktui.MarkdownSpec { live: s.writing }) { move act => .Read(move act) }
```

`s.read` is a `raktui.MarkdownState`, and in `on`: `.Read(act) => s.read.take(mut s.t, move act)`.

- Headings, lists in lists, boxes that are ticked, tables, quotes, notes (`> [!TIP]`), code in its colours, folds (`<details>`), links, and
  Mermaid in a block of code that says so.
- With `ticks` the boxes can be ticked. The text is yours, so the change is too:
  `if act is .Tick { nth } { s.text = raktui.markdown_ticked(s.text, nth) }`. Everything else in it stays as it was written.
- `live` is for text that is still being written. A bold word without its end, half a link or half a table never shows its marks.
- Links to the web open. An app with links of its own looks at `.Follow { to }` before it hands the act on.
- Pictures are links to them. The HTML people do use in Markdown is read as what it means, and the rest is left out.

## Diagrams

```blood
raktui.diagram_frame(mut v, t, "plan", s.source, s.diagram, raktui.DiagramFrameSpec {}) { move act => .Diagram(move act) }
```

`s.diagram` is a `raktui.DiagramState`. The text is Mermaid's: flowcharts, sequences, states, classes, entities, plans, pies, timelines, mind
maps, journeys, quadrants, git graphs and bar or line charts. A press opens it over the window, to zoom, to pull about and to keep as SVG.
Text that is no diagram is shown as it was written, with why.

What is behind a rarer option of Mermaid's, its themes and its styles is left out: the look decides on colours, type and corners.

## Whiteboard

```blood
raktui.whiteboard(mut v, t, "board", s.board, raktui.WhiteboardSpec {}, { move act => .Board(move act) }) { v => }
```

`s.board` starts as `raktui.WhiteboardState.of(sheet)` and follows with `s.board.take(mut s.t, move act)`. The last block draws the app's own
controls at the top left. The board takes the room it is given.

| | |
| --- | --- |
| Draw | boxes, ovals, diamonds, arrows, lines, a pen, words, sticky notes; <kbd>R</kbd> <kbd>O</kbd> <kbd>D</kbd> <kbd>A</kbd> <kbd>L</kbd> <kbd>P</kbd> <kbd>T</kbd> <kbd>N</kbd>, <kbd>E</kbd> to rub out |
| Stick | <kbd>S</kbd> opens a tray of sixteen stickers. A press puts one in the middle, to be pulled where it belongs, or press the board instead, which puts the last one there |
| Connect | an arrow let go on a shape holds on to it and follows; pull its middle to bend it |
| Go on | the dots beside a shape that is picked put the next one there, with an arrow to it, or pulled at, draw one; <kbd>⌘</kbd> and an arrow key does the same |
| Tidy up | <kbd>Y</kbd> puts what is picked in even rows and columns, as it lies already |
| Turn | the round grip at the upper right of what is picked, with <kbd>Shift</kbd> in steps of 15 degrees, and twice on it to stand it upright; <kbd>,</kbd> and <kbd>.</kbd> do it from the keyboard. Pictures stay upright |
| Dress | colour, fill, thickness, dashes, opacity, in front or behind, locked, in a group |
| Move about | the wheel or two fingers, the space bar and a drag, <kbd>H</kbd>; <kbd>⌘</kbd> and the wheel, <kbd>+</kbd> and <kbd>-</kbd> to zoom, <kbd>0</kbd> for full size, <kbd>Shift</kbd> <kbd>1</kbd> for all of it; a small map shows while part of the board is out of sight |
| Present | every box with something in it is a slide, from left to right and row by row; the screen button at the top, then the arrow keys |
| Comment | <kbd>C</kbd> or the button at the top, then a press where it belongs, or <kbd>Enter</kbd> for what is picked; once the app says who is at the board |
| Take along | copy and paste between boards; words pasted become words, and a flowchart in Mermaid becomes shapes to move |
| By hand or with a ruler | `sheet.neat` |

**Keeping one.** `s.board.easel.sheet.written()` is JSON, and `raktui.easel.read(text)` is the sheet again, or `.None`. `s.board.easel.turn` goes
up with every change, which tells an app when to save.

**Taking a copy.** The buttons at the top right keep all of the board as a PNG picture, two dots to a point however near the reader has gone, or as
an SVG drawing; a small window has the first only. `t.save_board("plan.png", s.board.easel.sheet)` does it from the app's own button.
`WhiteboardSpec { saves: false }` leaves both out.

**Slanted words.** Blood's toolkit sets text level only, so the words of a shape that is turned are drawn from the outlines of their letters, in
`assets/letters`: Latin with its accents in the font of every look, and Greek and Cyrillic where the font has them. Words in other scripts stay level.

**Stickers.** `raktui.easel.STICKERS` names them. They are drawings, not letters of an emoji font, so they are the same on every machine and in
every look, sharp at any size, and turn like anything else. They are shapes of the kind `.Sticker` with the name in `picture`, and keep as wide as
they are high. `tools/stickers.py` is where they are drawn: add one there, run it, name it in `GRAMMAR`, and it is in the tray.

**Pictures.** `t.keep_picture("hall", w, h, rgba)` gives the theme the pixels, `s.board.picture(t, "hall", "The hall from above")` puts them on the
board. The sheet keeps only the name, so an app keeps the pixels and hands them over again before it shows a board it has read.
`raktui.Pixels.open(bytes)` opens a PNG or JPEG file. With `t.keeps_pictures` a board that is kept as a PNG or an SVG has them in it.

**Pictures from the reader.** PNG and JPEG files dropped on the board lie where they were let go, several beside each other, as one step to take
back. <kbd>I</kbd>, or the last button in the tray of stickers, asks for them, and in a browser a picture can be pasted. A photo stands upright
whichever way the camera was held, and no more than 2048 dots of it across are kept in the window. The sheet has only the name of each, so that it
stays small. To keep the pictures too, take them off `brought` after `take`, and hand them back before the board is next shown:

```blood
.Board(act) => {
    s.board.take(mut t, act)
    for name in std.mem.take(mut s.board.brought) {
        if t.picture_file(name) is .Some(bytes) { wants.write("picture $name", .Keep { name, bytes }) }
    }
}
// When the board is opened again, with what you kept:
.Kept(name, bytes) => { let _ = t.open_picture(name, bytes) }
```

**Comments.** Say who is at the board, and they can pin comments on it, answer them and mark them as resolved:

```blood
let spec = raktui.WhiteboardSpec { me: "Sunita Rao", now: "9:41", names: people }
```

`now` is the time as it is to stand beside what is written, and `names` are those who can be called with an `@`. With `read_only: true` somebody can
comment and not draw. Without `me` the comments that are there can be read. A comment on a shape goes along with it when that is moved, pulled larger or
turned, and stays where the shape was if it is taken away. Its pin can be dragged somewhere else, onto another shape too; with the keys on it the arrows
move it, ten times as far with Shift. Undo leaves comments alone, and pictures, drawings and slides of the board are without them.

They are kept in the sheet, as `sheet.comments`, and `written()` has them too. What happened since the app last looked is in `news`, to send it to a
server or tell who was called:

```blood
.Board(act) => {
    s.board.take(mut t, act)
    for one in std.mem.take(mut s.board.news) {
        // `said` has the words and the names called, or is `.None` when a comment was marked, moved or taken back.
        if one.said is .Some(x) { tell(x.mentions, x.text) }
    }
}
```

The board only knows a name. Whether somebody is who they say is for the app and its server to see to.

**Boards to begin with.** An empty board offers five: looking back, tasks, two by two, an idea map and steps, in the app's language. A press puts
one on the board, and one undo takes it away. `WhiteboardSpec { begins: false }` leaves them out, and `raktui.easel.ready_boards()` lists them for a
menu of your own.

**Presenting.** `s.board.slide = .Some(0)` starts with the first slide from the app's own button, `.None` ends it, and `sheet.slides()` are the boxes.
The board moves from one to the next, or jumps where the reader wants less movement.

**An assistant at the board.** `sheet.told()` says what is on it, a line a shape:

```
box 1 "Drop Inn" at 0,0 size 160x90
oval 2 "Van" at 300,0 size 150x90 orange hatched
arrow 3 1 -> 2 "twice a day"
note 4 "Ask about Friday" at 60,160 size 150x130 yellow turned 354
sticker 5 "alert" at 185,140 size 60x60 turned 10
```

`raktui.easel.GRAMMAR` explains those lines to a model, and `s.board.hear(lines)` draws what it answers, as one step to take back. Shapes
without a place are put where there is room, by what points at what. `hear` takes a flowchart in Mermaid as well.

**A board with controls of its own.** `raktui.easel` has no look and draws nothing: `Easel.act` answers a press, a drag or a key, and
`Sheet.ink` says which strokes a shape is made of.

What it does not do yet: several people at one board at the same time.

## A scene of your own

For things at places of a plane, such as machines in a hall or tables and what links them, that are none of the above:

```blood
let spec = raktui.SceneSpec { world: ui.Rect.new(0.0, 0.0, 1600.0, 900.0) }
raktui.scene(mut v, t, "hall", s.scene, spec, { move e => .Scene(move e) }) { v, move now =>
    raktui.placed(mut v, "press", now.view.rect(ui.Rect.new(200.0, 120.0, 180.0, 90.0))) { v => machine(mut v, t) }
}
```

`s.scene` is a `raktui.SceneState`, and in `on`: `.Scene(e) => s.scene.take(e)`. It moves with a drag beside what stands on it, two fingers and the
arrows, and goes nearer with the wheel of a mouse, a pinch, a double press and plus; 0 shows all of it again. `s.scene.look(part)` slides to a part, for
a search beside it. `now.seen` is what can be seen, so that the app leaves out the rest. `marks` gives it an overview in the corner.

Words and controls keep their size when the reader goes nearer; an app that wants them larger takes `now.view.zoom`. For bands from one thing to another
`raktui.band` adds to a mesh for `View.tris`, and `raktui.hatch` fills an area between two lines with dots, dashes, slants, bricks or waves.
