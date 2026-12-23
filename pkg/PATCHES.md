# What RaktUI changes in Blood's toolkit

`pkg/ui` is Blood's own toolkit at the version in `VERSION`, with these changes, each marked `RaktUI` where it is more
than a constant. They are kept as `tools/toolkit.patch`, which `tools/vendor.sh` applies, and are meant to be offered
upstream.

- **Text in 1/64 point, not 1/16.** `TextRun.size_milli` counts sixty-fourths on every host. mistri's sizes are fractions
  (12.92, 15.08), and a sixteenth was enough to push a row of buttons off by a pixel.
- **Linux draws and measures text at 1/32 pixel, unhinted, and to the nearest quarter-pixel position.** It rounded sizes to a
  quarter pixel, hinted shapes and rounded positions down; browsers and macOS do none of that. A line's leading is shared
  above and below the letters in whole pixels, as browsers do, and a wrapped line is exactly as tall as the font says.
- **A space at the end of a full line hangs** instead of sending the word before it to the next line (Linux).
- **A wrapped paragraph is measured the way it is drawn.** Its lines were added up from its words, measured one by one, and then
  shaped whole; letters are kerned across spaces, so a line could be a point wider than it was taken for and lose its end. Near the
  edge the line is measured whole now. On Linux a line on its own gets its "…" a quarter of a point past its box, not a whole one.
- **Letters may reach a quarter of their size past their box** (Linux), as they may in a browser: they were cut at it, and tails in
  lines set close together lost their ends.
- **Boxes sit on device pixels** (`Window.snap_boxes`). Layout still works between pixels; edges are rounded as they are
  painted, the way a browser does, and lines and borders are whole pixels wide, so a one-point line is always crisp. Off unless a
  window asks.
- **Linux draws up to 16384 triangles and lines in a frame**, four times what it did: a page of charts passes 4096 of each, and
  what is over the limit is silently not drawn. macOS has no such limit; Windows still stops at 4096.
- **Linux builds as a package fetched from Git.** Blood compiles a fetched package's C with inline assembly off, which is how
  `ui_linux.h` named its libraries to the linker. Where it is off the header leaves them out, and the manifest names them
  outright (RaktUI: `libs`, no longer `optional=`), so a Linux build always needs them installed.
- **Installed Inter, JetBrains Mono and DejaVu Sans Mono sit where Chromium on Linux puts them**, a pixel higher at the sizes where their descent
  rounds down. Found by measuring; it goes by the names of RaktUI's own font files and is not meant for upstream.
- **A box with no fill does not show its own shadow through itself.** The shadow is cut out under the box, as in CSS. In all three
  shaders; the prebuilt Metal library no longer matches its source, so macOS compiles the source when it starts.
- **A control that edits its own text gets the clipboard and input methods.** The toolkit gives both to its one-line field alone;
  its multi-line editor (`View.editor_in`) lays text out but draws no caret and takes no key, press, paste or composition, all of
  which are gated on `.SingleLine`. Now `View.on_input` also brings `InputKind.Paste { text }`, `Reply.Copy { text, msg }` puts text
  on the clipboard, and `View.input_caret` names the node that is the caret, beside which input methods open. `Reply` is no longer
  `Copy`, as it holds the text.
- **A node's colours can ease.** `Style.ease` names a motion token, and the node's fill, border, text colour, gradient and shadow then
  go from what was shown to what is declared next, on one track (`ui/motion/look.blood`). The toolkit eased a fill and a border
  only together with the node's place (`animate`). `Style.enter_dx` is `enter_dy` from the side, and a node with an ease comes in
  even when its parent is new too, keeps coming in while its place is still being worked out, and leaves on the token's `exit`.
- **Tab goes through what is declared, not through what is on screen.** The toolkit's went round the controls in sight, so a
  form longer than its window could not be walked. A control scrolled out of sight is brought into view as it gets the focus
  (`Scene.bring`), by Tab, `Cmds.focus` or `Input.Focus`. `View.tab_skip` leaves a control out, and `View.tab_stop` names the
  one of such a group that Tab stops at. The focus may be sent to a box: the first control in it gets it.
- **A page that gets shorter is not left scrolled past its end** (`Scene.pull_back`), which the toolkit sees to on iOS alone.
- **A one-line field whose app answers with other text keeps its caret and history.** `FieldSpec.caret` says where the caret goes
  in what a mask made of the edit; without it, as before, it goes to the end and the history is dropped. `View.field_at` tells
  the app where the edit left the caret.
- **A page gets no live-resize callback.** It has no modal resize, and wasm-ld refuses a function whose address another object
  takes, which is how a module of several objects came to refer to it.
- **An overlay lies over all of the one it was opened from.** Overlays were painted and hit in the order they are declared, so
  a menu in a dialog had the fields declared after it drawn through it, and they took its presses. What is opened inside
  another overlay now goes in a pass of its own (`Shown.passes`), for painting, hits, focus and accessibility alike. Frames
  without one are encoded as before.
- **An overlay is not cut by the boxes round the place it was opened from.** One declared inside a box that scrolls or clips was
  clipped by it.
- **A box can be painted off its place** (`Style.lift`), as a translation in CSS: a card that rises under the pointer keeps its
  room, and what is in it goes along.
- **A picture can blink** (`Drift.Blink { period_ns }`): there for the first half of each period, gone for the second, for a
  text cursor that stands in words the app is still receiving.
- **A frame can be asked what a finger is on** (`pkg/ui/touch.blood`): `Scene.finger` finds the control, a small one from beside
  it too, and says which way it is dragged at once (`View.grab`) and whether holding it opens a menu (`View.menus`);
  `Scene.flick` scrolls there without the pointer going along. `View.keyboard` names the keyboard a field wants, which the
  host is told in the last word of `ImeCursor`, so far unused.
- **What fades in can take the focus on its first frame.** It began quite invisible, and nothing invisible takes the focus, so
  a letter typed before the second frame of a dialog's opening was lost. It begins at an opacity of 0.0001, which draws nothing.

- **A window on macOS keeps its title bar.** The page ran under a hidden one, so that the window's buttons lay over it and there
  was no bar to move the window by or to double-click. One with a unified toolbar is as it was.

The macOS and Windows parts are the size unit, that shader line and that title bar. They have not been compiled where RaktUI is
tested, which is Linux.
