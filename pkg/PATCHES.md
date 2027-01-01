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
  edge the line is measured whole now.
- **Linux draws every script** (`linux/parts_linux.h`). A text is cut into parts of one script, direction and font before HarfBuzz
  shapes it, and a letter its face lacks comes from the font Fontconfig finds for it. It was shaped whole in one face with one spare.
- **The rest of a family's letters is a file beside the face** (Linux, macOS and Windows): a cut of RaktUI's, `geist_500_-_0_1400_-.ttf`, goes
  to `more/geist_500_-_-.ttf` for a letter it lacks before any other font is asked, and spaces it as its own. It goes by the names of
  RaktUI's files; on a Mac it is the first of the font's cascade list.
- **Letters may reach a quarter of their size past their box** (Linux, Windows), as they may in a browser: they were cut at it, and tails in
  lines set close together lost their ends.
- **Boxes sit on device pixels** (`Window.snap_boxes`). Layout still works between pixels; edges are rounded as they are
  painted, the way a browser does, and lines and borders are whole pixels wide, so a one-point line is always crisp. Off unless a
  window asks.
- **An address can be opened** (`Window.open_address`): `xdg-open` on Linux, `NSWorkspace` on a Mac, `ShellExecuteW` on Windows, a
  new tab in a browser. Only `http`, `https` and `mailto`, so that no text from elsewhere starts a program.
- **A label puts the caret in its field.** `View.labels_next` marks a label (`labels.blood`); a press on it, where nothing else takes the
  press, gives the keyboard to the first control after it, as a browser's `<label>` does.
- **A control can say what it is, and a link where it leads** (`roles.blood`). `View.stands_as` makes it a tab, a menu's entry or the list
  of them, `View.leads_to` a link with its address, which goes to the host in the eight bytes of `A11yNode` that were spare
  (`lead_at`, `lead_len`). Each host names them in its own way; until now all of it was a button.
- **Files come in, and go out.** A box marked with `View.takes_files` is handed what is dropped on it as `InputKind.Files`, with the place, and
  `Scene.files_over` says while files are held over it; `Window.choose_files` opens the system's dialog and `Window.save_file` asks
  where to put one. The host brings an `EV_FILES`. On a Mac these are AppKit's panels and dragging; on Linux drops come by XDND or
  Wayland's data device and the dialog is the desktop's own `zenity` or `kdialog`; a browser has a chooser, its own drops, and a
  download, and brings a picture that is pasted to the box with the keyboard. On Windows they are the common item dialog and OLE drops (`win/files_win.c`).
- **A frame on Windows holds 16384 shapes of a kind.** It was 4096, which a page of charts passes, and what is over is silently not drawn. The
  others make room for more.
- **Windows shapes text as the others do** (`win/text_win.c`). A line was four times as high as its font says, as the size came in 64ths and was read as
  16ths; Arabic and Hebrew stood in the order they are written in, from left to right; and a letter a look's face lacks came from the system in the
  system's weight, where the rest of the family's letters lie beside it, as on Linux.
- **A Linux window says how many pixels it has** (`Window.pixel_size`). Only one that is a picture did, a window on the screen answered 0, so nothing
  in it was put on whole pixels.
- **A mark can have a squircle's corners** (`PaintRect.squircle`), as a box can with `Style.squircle`: a focus ring or a border painted
  round such a box had a circle's. And what such a box cuts off (`inner_clip_box`) goes along the arc that is nearest to its corner; it
  went along one of the same radius, which left the box's own ground showing.
- **Linux builds as a package fetched from Git.** Blood compiles a fetched package's C with inline assembly off, which is how
  `ui_linux.h` named its libraries to the linker. Where it is off the header leaves them out, and the manifest names them
  outright (RaktUI: `libs`, no longer `optional=`), so a Linux build always needs them installed.
- **Installed Inter, JetBrains Mono and DejaVu Sans Mono sit where Chromium on Linux puts them**, a pixel higher at the sizes where their descent
  rounds down. Found by measuring; it goes by the names of RaktUI's own font files and is not meant for upstream.
- **A line of a cut of RaktUI's is as tall as the CSS says.** A font file keeps its line in whole units, rounded up, so forty lines
  came out a pixel longer than forty lines of the page they are read from. The cut's name has the line in thousandths, and the host
  takes it from there, cut off to a sixty-fourth of a pixel as Chromium's is; one that is left to the font has its ascent, descent
  and gap in whole pixels. On Linux and in the browser.
- **Letters on a ground that is neither light nor dark are weighed for that** (`run_ground`). A shader made them heavier or lighter
  for a ground of 0.94 or 0.06, and white words on a blue button came out a tenth to a sixth too thin. There is a third now, 0.5,
  told by both bits at once. In all four hosts.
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

- **A mark on a text lies under its letters** (`View.paint_rect` on a `Kind.Text`). It was drawn over them, which dulls what is marked. On a box
  it lies over the box's own ground, as before.
- **Linux and Windows draw a frosted backdrop** (`Style.frost`), which only macOS did: the page under an overlay out of focus as `backdrop-filter: blur(4px)`
  has it, blurred at half the size and only in a frame that asks for it. A box inside an overlay may ask too, not the overlay alone.
  A Mac blurs as a thick pane does, bent at the rim and six times as far; under a veil over all of the window it is this blur now.
- **A window on macOS keeps its title bar.** The page ran under a hidden one, so that the window's buttons lay over it and there
  was no bar to move the window by or to double-click. One with a unified toolbar is as it was.
- **What an app says of the screen reaches all it draws** (`View.dot`): how large a dot is, so that a sign made of squares can have
  whole ones without every caller handing the number on. The toolkit only carries it.
- **Fifteen more accessibility roles across every host** (`a11y.blood`, `roles.blood`, `ui_host_abi.h`, `mac/a11y_mac.m`, `linux/a11y_linux.c`,
  `win/a11y_win.c`): `Checkbox`, `Radio`, `RadioGroup`, `Slider`, `ComboBox`, `ListBox`, `Option`, `ProgressBar`, `Alert`, `Status`, `Navigation`,
  `Main`, `TabPanel`, `Tree`, and `TreeItem`, mapped to native platform roles and live-region / checked / selected / expanded states.
- **Nine more pointer cursors across every host** (`window/core.blood`, `mac/shell_mac.m`, `linux/shell_linux.c`, `win/shell_win.c`): `Grab`,
  `Grabbing`, `Move`, `Crosshair`, `ResizeNwSe`, `ResizeNeSw`, `NotAllowed`, `ZoomIn`, and `ZoomOut`.
- **Desktop OS reduced-motion preference** (`WindowHost.reduced_motion` / `ui_host_reduced_motion`): reads `NSWorkspace.accessibilityDisplayShouldReduceMotion`
  on macOS, GTK `gtk-enable-animations` / portal settings on Linux, and `SPI_GETCLIENTAREAANIMATION` on Windows (and `prefers-reduced-motion` on the web).
- **Late sibling-over focus-ring pass** (`Style.over_siblings`, `Decl.has_over_siblings`, `projection.blood`): schedules focus-ring nodes in a later paint pass above adjacent siblings in the same layer while preserving ancestor scroll and box clips.
- **An app can paint a glow** (`View.glow`, `PaintRect.glow`): light about a point that falls off to nothing at its edge, in order with the
  other marks of its box. The shaders of all three hosts had it, and nothing an app could call.
- **A control can have a shape within its box** (`View.shape`, `View.shape_within`, `pkg/ui/shape.blood`): an ellipse, part of a ring, or what
  lies within corners. Its route carries the shape (`ui.authority.Outline`), and every pick asks it after the box: hover, press, release,
  drag, the right button and `Scene.finger`. A route without one is a comparison slower. The box is still what is laid out, painted and told
  to a screen reader.
- **What a frame has no room for is said** (`pkg/ui/window/left_out.blood`, `Window.left_out`): a canvas that got more strokes or triangles than
  it holds, and on Windows a window of more boxes or strokes than the host draws. Each is a line in the log the first time, through a
  call of the host's (`WindowHost.warn`): the standard error, or a page's console.
- **Shaders of an app's own** (`Window.material`, `PaintRect.numbers`, `pkg/ui/window/material.blood`, `material.*.inc` beside each host's
  shaders): Blood's toolkit has `PaintRect.material`, and a function in C for a Mac that nothing calls. Here an app gives a slot one function
  in WGSL, GLSL, HLSL or MSL, the host compiles it at run time with the toolkit's own shaders, and corners, border, clip and opacity are put
  to what it answers. A host that has none, or a wrong one, draws a plain box, which Windows left out before, and the compiler's words come back.

The macOS part is compiled by the checks on GitHub, and the Windows one is compiled there, opened as a window and tested. Windows' prebuilt shaders are made
again with `win/build-dxil.sh` whenever `win/shaders.hlsl` changes; the script's `--check` says whether they were.
