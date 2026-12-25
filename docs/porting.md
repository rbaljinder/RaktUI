# Porting a component

The goal is an exact replica of mistri's interface, measured, not eyeballed. mistri is React and CSS
(`../rbaljinder/mistri`, read only: components in `packages/ui/src`, look sheets in `packages/kit/src/client`, stories in
`storybook/stories`). RaktUI draws the same thing with Blood's native toolkit.

Nothing visual is retyped. A browser renders the real component, the extractor writes every computed colour, size, radius,
font and shadow into theme tables, and the Blood widget draws from those. So a widget works in every look, 15 palettes and
both modes at once, or it is wrong.

## The loop

    export PATH=/root/.blood/bin:$PATH BLOOD_CC=clang-20 NODE_PATH=$(npm root -g)

1. `reference/areas/<area>.tsx`: cells (real mistri components in fixed boxes) and parts (CSS selectors to extract).
   Model: `reference/areas/button.tsx`. Every part must be found by its selector, in every look.
2. `node tools/extract.mjs <area> --look workshop` while working, without `--look` at the end (about 40 s; all looks).
   Then `python3 tools/fonts.py --only-add`. Writes `assets/themes/*/<area>.txt`, `assets/cells/<area>.txt` and
   `raktui/parts/<area>.blood`. Never edit those by hand.
3. `raktui/<component>.blood`: the widget. Model: `raktui/button.blood`.
4. `gallery/areas/<area>.blood`: `draw` by cell id, the same content as the reference cell. Model: `gallery/areas/button.blood`.
5. `tools/build.sh`, then `node tools/compare.mjs <area> --show`, and look at `.artifacts/compare/*.png` (each picture is
   ours, mistri, difference). Fix, repeat. Then `--look all --mode light,dark`, and `--state hover`, `press`, `focus`.
   `python3 tools/type.py` lists, from the same pictures, each line of words that is not where mistri's is, and `python3 tools/words.py
   [look] [area]` fails for words off the middle of what they are written on, or cut for the lack of a point.

`node tools/inspect.mjs <area> <cell> [--look x] [--mode dark] [--state hover --on "sel"]` prints the browser's element
tree with boxes and styles, pseudo-elements included. Use it before guessing.

**Done** means `wrong` under 1% in every look and mode for each cell, or a sentence in your report saying why not. `ink`
counts antialiasing too, so it is never 0. A `move` of `(0, -1)` in some looks is headless Chromium's Linux-only baseline
nudge and is right as it is.

## Core API (`raktui/core/draw.blood`, read it)

- `t.part(id)` is a view of a `Part`: `w h pad edge radii gap row_gap margin bg fg ink[4] size lead track ring shadows ...`.
  Sizes come from it, never from a literal, unless mistri's own CSS has the same number in every look.
- `raktui.box(mut v, t, key, p, flow, b, { v => ... })` draws a part's whole box with children. `raktui.press(...)` is the same
  as a control with states, ring and message; `raktui.hold(...)` a disabled one.
- `raktui.text`, `text_in` (given width, colour), `prose` (wraps; extract the part with `prose(...)`), `icon`, `spinner`.
- Icons: `raktui.icons.NAME`. Existing widgets (`raktui.button`, ...) are to be reused where mistri reuses them.
- A part extracted with `live(...)` has hover, press and focus rows; `t.state(mut v, id)` says which applies, where
  `id = v.scope_id().child(key)`.
- `t.size_of(id)` is a box's size in the last frame, for paint that needs it. Only stacks are recorded.
- Colours are already flattened over what is behind them. Extract a part from a cell where it stands on its usual ground.

## Shape of a widget

`pub fn name<Msg>(mut v: ui.View<Msg>, t: raktui.Theme, key: str, ..., spec: NameSpec, move msg: Msg)`. The app holds the value
(`checked`, `selected`, `text`) and gets a message; a widget holds no state. Options go in a `NameSpec` struct with defaults.
Names follow mistri's (`ChoiceCards` is `raktui.choice_cards`). Port behaviour too: keyboard, disabled, loading, empty, error.
Every control has an accessible name and role. A widget that is a loop over items takes a list and a closure from item index
to message.

## The toolkit, learned the hard way

- `skills/blood/SKILL.md`, `references/{language,traps}.md` and `docs/guide/ui.md` in a clone of <https://github.com/anomalyco/blood> first. Its
  source is in `pkg/ui`; examples in its `pkg/ui/examples`. Do not edit `pkg/`: report what you need.
- A stack puts every child at its padded origin; `.Fill` is the inner size. A row's or column's `.End`/`.Center` may overflow
  with a negative offset; padding cannot be negative.
- Rows squeeze hugging children when they overflow. CSS lets `nowrap` content overflow. Keep cells wide enough.
- `border_w` takes no layout space: padding is padding plus border (`p.insets()`).
- `v.paint_rect` goes right after opening a group, before children, and needs a known size.
- `v.on_click(msg)` right after `open_stack` makes any box a control; then `v.describe(flags, label)`. `v.decorative()` after a
  node hides it from assistive technology.
- No transform or scale on a node, so mistri's 3% shrink on press is not drawn. No coloured blurred shadows (black only).
- Closures only as call arguments. `//` comments only. No imports. A file may not be called `workspace.blood`.
- Fields: `ui` has real text fields and an editor; style them from the tables rather than drawing text and a caret.
- Overlays: use the toolkit's own overlay layer, so they are above everything and dismiss properly.

## Rules

- Touch only your area's files. Shared ones (`raktui/core`, `tools`, `gallery/*.blood`, `pkg`) change only for a real defect, in a
  commit of their own, small, saying why. Do not commit `assets/fonts` or `.artifacts`; the merge cuts fonts again.
- `blood check raktui gallery` and `blood test raktui` pass. Add `raktui/<area>_tests.blood` for behaviour worth keeping: a press sends
  its message, arrow keys move, a disabled control sends nothing.
- Comments are few, plain, and say why.
- Report honestly: what matches with its numbers, what is partial, what is missing.

## Many hands

- Private functions share one namespace with every other file: name them after the component (`modal_title`, not `title`).
- Core moves on the feature branch. Before a core change, `git merge feature/mistri-ui-port` and look whether it is there already.
- Merging fonts: keep either side of `assets/fonts/outlines/index.txt` and `faces.txt`, then `python3 tools/fonts.py --only-add` and
  `python3 tools/more.py`. A missing cut looks like a layout bug. Font files another branch still has one by one in `assets/fonts` are taken in with
  `python3 tools/fonts.py --files`, and then `git rm --cached` them. `python3 tools/cuts.py --check` says whether all is there.
- Text that can wrap is extracted as `prose(...)`. Check `.present` before drawing an optional mark: some looks hide it.
- `compare --state` forces mistri's elements that have a part and Blood's control under the pose, which may not be the same ones in
  a cell of many controls. Give a state its own cell with one control.
- Set `MOST=999` to have `compare` print every cell.

## What there is to build on

- `raktui.field` (label, control, hint or problem), `field_open`/`field_close`, `field_box` with `field_skin(BoxLook.of(...))` for
  the box of any control that looks like a field, `entry` and `typed` for the bare text line, `input`, `text_field`.
- `raktui/layer.blood`, `modal.blood`, `popover.blood`: layers, panels anchored to a control, dismissal, focus.
- `raktui/tokens.blood`: grounds, inks, tones and the type scale.
- The toolkit blends alpha in linear light and CSS does not. Work out the colour seen with `ui.Color.over_srgb` and draw it opaque.
- Opacity applies to each draw, not to a group: compose a disabled group in the browser's order.
- Where the sheet says `overflow: hidden` or `auto`, focus rings are cut there: `Wear.clip` with `raktui.open` and `close`.
- Pseudo-elements may carry a look's drawing. A box's borders lie over its children.
- `compare --state hover --on "<selector>"` poses the same elements on both sides.
