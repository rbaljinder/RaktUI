# Vein

A look for tools that are open all day, after the look of OpenCode's desktop app, MIT, Copyright (c) 2025 opencode. Its
greys, blues, reds, greens and yellows, its shadows and its sizes were taken from there; the licence is beside them, in
`looks/LICENSE-opencode`. No name, mark or picture of theirs is. The look is written in Blood, in `looks/vein.blood`.

## What it holds to

- **The page is pale, what is worked on is white.** `#fafafa` under `#ffffff` by day, `#0c0c0c` under `#161616` by night. Panes
  are sheets with a round corner of 10 and 8 points of page between them; nothing is boxed twice.
- **Greys without a hue.** Every ink and ground is a plain grey, so that colour always says something. Blue means on, chosen
  or to be followed; red, green and yellow are only ever about how something went.
- **Hairlines.** Edges are half a point wide, a sharp one on a window at scale 2, with a shadow no one notices under what can
  be pressed. Only the empty boxes of ticks and choices have a whole one, as nothing else shows them.
- **Small and even.** Controls are 28 high, 22 and 24 in a bar, 32 when they are large, rows 28 to 32. Letters are 13 on 20. Corners go 4, 6, 8, 10, 12 as
  things get larger.
- **Two weights.** Inter at 440 and 530, a hair tighter than it was drawn. What matters more is darker, not bolder.
  Codes and what is typed as code are in Plex Mono, tables and names in Inter.
- **One lit thing.** The filled button is near black and lit from above, a fifth of white at its head. There is one in a view.
- **Focus** is a blue ring 2 wide, 2 off the control; in a field it takes the edge's place.

## Where it departs

- By night OpenCode's filled button is a grey one. White words on its upper edge have a contrast of 4.1 to 1, and beside
  other buttons it reads as one that cannot be pressed. Vein's is near white with dark words.
- RaktUI has two buttons for what cannot be taken back. The first is filled red here; the quiet one is the white button with
  red words that OpenCode has.
- The faint grey for hints is darker than theirs, so that it can be read: at least 4.5 to 1 on the page and on a sheet.

## Its colours

`bone` is its own palette. Our fifteen bring their accent and leave the greys as they are, and so does a colour of your own:

    let t = raktui.Theme.load("assets", "vein", "bone", .Light)?
    let t = raktui.Theme.load("assets", "vein", "#0f766e", .Dark)?

`examples/agent` is a window made for it.
