# Status

`wrong` is the share of drawn pixels that differ from mistri by more than antialiasing can explain, over all 11 looks in light
and dark, at rest.

| Area | Mean | Worst | |
| --- | --- | --- | --- |
| button | 0.01% | | |
| fields | 0.03% | 0.67% | |
| choices | 0.12% | 8.8% | the worst is a slider's readout at weight 650 in the three looks set in the system's face |
| navigation | 0.07% | 2.0% | |
| menus | 0.06% | 1.0% | |
| overlays | 0.40% | 37% | before the toolkit's line-breaking fix, which takes the worst cells under 0.5%; to be measured again |
| charts | 0.03% | 0.90% | |
| tokens | 0.03% | 0.98% | |
| display | 0.38% | 21% | the image cropper; before struck words were moved to where each face strikes them, which was the next worst |
| forms | 0.01% | 0.08% | |
| auth | 0.01% | 0.18% | |
| settings | 0.46% | 3.1% | an arrow from a fallback font moves what follows it by half a pixel |
| workflows | 0.18% | 10.8% | CSV column mapping in Graphite: Inter is kerned across spaces here, and a browser shapes word by word |
| feedback | 0.1% | 6.5% | leaving out the four cells under *Different on purpose* and *Everywhere* |
| layout | 0.03% | 6.0% | `Collapsible` open, in five dark looks |
| selects | 0.15% | 7.8% | the open list of a type-ahead in Parlor |
| pickers | 0.17% | 1.9% | a calendar with bounds in Parlor, light |
| schedule | 0.23% | 7.9% | the agenda in Parlor, light: its rows drift a device pixel down the list |
| media | 0.17% | 9.6% | a gallery in the Gallery look: the toolkit clips words to a round corner a run at a time |
| tables | 0.17% | 4.3% | the caret in the filter's empty field in Mono |
| boards | 0.22% | 12.6% | the split list in Parlor, light, which mistri's own words push wide. A carried card, 6.1%: the dashes of its edge start elsewhere. A pane over the page in the dark, 5.4%: nothing is blurred behind it |
| editors | 0.05% | 6.5% | the dashes round an empty list of lines start elsewhere on its round border. Code 1.3%, JSON under 0.5% |
| workspace | 0.08% | 2.4% | the deck, in light looks |
| tree | 0.46% | 9.9% | naming a node: a browser's own inset border. All others are under 1.2% |
| shell | 0.09% | 5.6% | the bottom line of a head with a long title in Parlor, dark: half a point. All others are under 2.2% |
| ai | 0.66% | 175% | the review queue in Parlor, where a line that a browser breaks fits here by a point, and everything under it moves up; 0.44% without it |

## Everywhere

- mistri shrinks a pressed control by 3%. The toolkit cannot scale a node, so a press shows its colours and its shift only.
- A focus ring can be covered by the next control beside it; a browser paints outlines above.

- Nothing that moves is measured while it moves: spinners and waiting bars are in another phase in each picture.
- Movement goes by mistri's five durations and its curve (`rakt/core/motion.blood`), on springs without a bounce. The pictures are
  measured with it off. What is different: nothing is scaled, so a pressed control does not shrink and a menu or dialog does not
  grow from 97%; what closes fades for a moment, where mistri takes it away at once; carets turn over instead of round; pictures
  and drawn lines in what closes go at once; and a chart's figures go to their new places, which mistri's do not.
- `Theme.motion = .Still` turns all of it off. The system's own wish for less movement reaches the toolkit in a browser and on a
  phone, not on a desktop, so there the app has to ask (`preferences_panel` has the switch).
- The scores leave out what is fainter than antialiasing. A stricter pass (`VISIBLE=5`) over eight areas in Parlor and Lumen, light,
  found shadows showing through see-through boxes, now fixed; the other looks and areas have not had it.
- mistri's density is `Theme.density`: compact, comfortable (the default, as in mistri) and spacious scale the window by 1, 1.12 and
  1.24. Changing it changes the window's own size with its contents; in a browser the window stays and shows less. The pictures
  the tables above are measured from are at compact.

## Different on purpose

Each of these but the first looks like a slip in mistri. Say so and it is drawn mistri's way.

- **Chosen by mistri's author:** the stats of a `KpiStrip` keep the padding and hairlines `@mistriwork/ui` gives them. Inside
  an App mistri loses them, because `.kit-stat.kit-stat-plain` in kit.css sets both to nought for any stat within something
  else; leaving out those in `.nx-kpi-strip` would bring them back there too. `reference/chosen.css` does it here.
- When tabs wrap, the line of the chosen one is under it; mistri draws it under the last row, below a tab that is not chosen.
- A meter's label beside it stays inside the box; mistri's is pushed out.
- A toast's cancel button shows its word; mistri draws a stray cross over it as well.
- The cropper's handles sit on the edge of the box; mistri's are offset.
- A focused scroll area shows its ring inside; mistri's is cut off and cannot be seen.
- The whole row of a checkbox or radio can be pressed. Half a star is a target of its own.
- A text area undoes a run of typing in one step, up to a pause of three quarters of a second, as the toolkit's one-line field does; a
  browser cuts runs at its own places. Undo is lost when the app replaces the text itself (`Draft.rewrite` keeps it).
- A tree select's box grows when its chips wrap; mistri's spill out. Pressing a row of a tree that takes several ticks it; mistri's
  only lights up.
- Tab passes over the cross that empties a text box, a date or a set of chips, as the keys that empty it do the same; in mistri it
  is a stop. A single choice's cross stays one, since nothing else clears it.
- A money box keeps the caret at the digit that was edited in an amount with cents too, as mistri's does without them.
- A form kept with `Checks` marks a field as it is left, also when nothing was typed in it, and again at every key once it is marked;
  mistri leaves this to the app.
- What an input method is composing is not in the text the app sees until it is taken; a browser reports it at once.
- **Tables:** the whole table is one tab stop with a cell to stand on, drawn with the ring of a cell that can be edited; in mistri every
  tick, head, value and menu is a stop of its own and the arrows go between values that can be edited only. Cards in a narrow window
  are as mistri's.
  - Arrows, Home, End, Page Up and Down, with Ctrl to the ends of the table; up from the first row is the head. Enter sorts, opens,
    unfolds or edits, F2 edits, Space ticks, Shift with the arrows ticks as far as they go, Ctrl+A ticks all. On a head, Alt with the
    arrows moves its edge, Alt+Backspace gives it its own width back, Alt+Down opens its menu, Ctrl+Shift with the arrows moves it.
  - Tab in a cell being edited goes on to the next one that can be.
  - Shift and a press anywhere on a row ticks every row since the last one ticked. All of the cell round a tick, an arrow or a menu
    can be pressed.
  - A head can be carried to another place; mistri moves columns in the panel only. Pressing a column's edge twice fits it to what is
    in it; mistri gives it its first width back, which Alt+Backspace does here.
  - Thin bars show over the rows' right and lower edge while the pointer is on the table, where mistri has the browser's.
  - A long table measures sixty rows from all over it to tell how wide its columns are, not every one.
- The arrow keys walk the points of a scatter chart and the slices of a donut.
- A lane of the board scrolls only when its cards do not fit, so a card that lifts under the pointer is not cut at the lane's edge.
- A menu or popover opened in a dialog, drawer or scrolling box lies over all of it and is not cut by it.
- A box with a light on one side only has its ground start under the light, so no line of the ground shows round its corners.
- A key figure is never cut or broken: where it and its change do not fit side by side the change goes under it, and then its type
  gets smaller by steps. mistri breaks the figure in two lines.
- A donut with its key under it stands in the middle of its card; mistri leaves it at the left.
- In a look that washes areas, each is washed in its own series' colour; mistri washes all in the first one's.
- One line between two rows of an item list and none after the last; mistri draws two, and one more on the list's own border.
- The chip an event of a feed ends with stands 3 points off the words before it.
- A command list that found something keeps no room for the line that says nothing was found.
- What stands at the end of a card's head goes under its title where there is no room beside it; mistri squeezes it.
- A heatmap in a narrow place gets narrower cells, down to 14 points; mistri's are 30 and scroll sideways.
- The hours of a schedule board stand at their lines; mistri's stand higher, as the head over them is only as high as its padding.
- A detailed card of the board without a priority has no dash at the end of its first line.

## Known limits

- Words in the accent of the palette `blood` (#d41b36 by day) stand at a little under the 4.5:1 that small letters should have, where
  other palettes reach it. By day in Mono and Atelier that is most of them, 146 and 148 of about 310 parts at rest, at 4.1 to 4.5;
  in Gallery, Graphite, Ledger, Lumen, Parlor, Porcelain, Signal and Storefront 11 to 17 parts, at 3.8 to 4.5: a person's
  initials, the count on a chosen chip. By night only the count on a chosen chip, at 3.8 to 4.2, and in Mono a finished bar of a
  Gantt chart, at 3.5. The red is meant to be this red. `looks/ichor` lifts such words by itself.

## Worth a look in mistri

- `Text` with the tones info, good, warning or accent, and the secondary and subtle ranks, comes out in plain ink.
- The label of a `StatCard` with `onActivate` looks like a primary button.
- The cropper's `mode="pan"` is not known to the SDK.
- `workspace.css` paints four grounds with `--surface-subtle`, which is defined nowhere: the range grid's totals row has none, and
  the row under it shows through. `--raised` is what its neighbours use. Copied as it is.
- A `PageHeader` with an icon, badge or tabs, and also buttons or a way back, stands in the middle of the page with its buttons
  against its title. `packages/kit/src/client/features.css:241` gives `.applist-head.dash-head:is(.has-actions, .has-back)`
  `align-items: center`, meant for a row; `.nx-page-header` (`packages/ui/src/styles/surfaces/views-shell.css:471`) makes the same
  box a column and does not set `align-items`. An App loads both sheets once a page imports the views. Copied as it is.
- The sidebar's workspace switcher throws when it is opened: its `MenuGroupLabel` stands outside a `MenuGroup`. Drawn as with one.
- The tones of a `CountedLabel` all look the same.
- The tabs' focus rings in a page's head are cut off in a narrow window.
- The review queue lists a discarded item as "Changes requested" in its log.
- An assistant beside a rail does not fill its pane: the composer stands right under the last message.
- An empty assistant panel too short for its suggestions opens scrolled to their end.
- `MultiSelect` ticks every option, and leaves its optional mark empty.
- `EntityPicker` shows its "nothing found" line under full lists.
- The colour picker's sliders have no width. The names of unavailable days are not read by the SDK.
- The lightbox's tools, pill and strip are white on white in light mode. The badge that expands a mosaic is the same expanded.
- A picture's header is crushed at 448 wide. The Gallery look cuts words short in cards and board jobs.

- `wrapLines={false}` of the code editor does nothing; names are the only thing it colours. A fault in JSON without a place marks the
  last line. The headings over pairs of keys and values do not stand over their columns.
- The range grid's rows are only as wide as its columns, the handle to fill sits at the end of the row, an open cell's field is taller
  than its row, and scrolling to a cell forgets the row of filters.
- A long slide title runs under the stage. While presenting, Space is taken from a button that has the focus.
- The plan's history shows the ids of steps, "N of M applied" counts steps it does not know, and replies to replies are left out.

## Missing or partial

**editors**: no spin arrows on a number under the pointer; the app copies; what is pasted into the field of a key that is there already is
taken as lines of `NAME=` only. Lines break at spaces and hyphens. A text of 5,000 lines in an editor without a height of its own takes
145 ms a key; with one, 2.5 ms.

**workspace**: no cells drawn by the app in the range grid; a deck does not print; no picture of the slide being dragged; the app uses the
clipboard and passes the focus on (`deck_focus`, `range_grid_focus`). Under the pointer and pressed it was compared in Workshop light only.

**fields**: holding a drag still outside the text area does not go on scrolling; every move does. Input methods work in tests but have
not been tried with a real one, and on Linux the toolkit has them on Wayland only. The app has to say when Caps Lock is on and open the file picker. No `tip` in the frame.

**selects, pickers**: Tab closes a list without moving on; pressing a type-ahead's own words does not open it; lists show no scroll bar.
A focused list's ring is not clipped to the list's corners, as mistri's is, and a time field keeps its ground when focused.
Dates in other languages have their order in numbers only. The colour field reads no CSS colour names and has no eyedropper.

**media**: no pinch; the app makes the adjusted picture itself (`PictureLight.pixels`).

**choices**: the segmented control does not fold into a select.

**auth, settings, workflows**: the app opens files, reads .xlsx through `open_sheets`, copies, keeps the time (`rest`) and makes the
tokens; the tour has no media slot or arrow; emoji beyond six are drawn as text. Translucent badges have the colour of the ground
they were measured on. With the pointer or the focus on them they were compared in Workshop light only; the focus pictures of
the reactions, the timeline and the sheets of a workbook do not match (20 to 30% wrong) and have not been looked into. The
wizard, the account page and the sign-in card check what is typed in their own way, not with `Checks`. Tab brings into view what
is out of sight in the toolkit's `v.scroll`, not in `rakt.scroll_area`. A text of 5,000 lines that all wrap takes some 35 ms a
key, one whose lines fit 2 to 3 ms.

**navigation**: tabs have no `listInset`, `hideIconsOnNarrow` or narrow-window rules;
navigation groups no arrow keys; the navigation menu neither opens on hover nor stands upright; the floating bulk bar does not blur what is behind it.

**menus**: submenus open at once, without mistri's 100 ms or its allowance for crossing diagonally; typing looks at one letter; a
lit entry below the fold is not scrolled to; a context menu does not open from the keyboard.

**overlays**: no blur behind. A dialog without a text field gives nothing the
focus. Touch sizes under 640 points only on the drawer's cross.

**charts**: no SVG export (there is no SVG); numbers in US English.

**display, feedback**: the app copies to the clipboard and keeps the toasts' clock; numbers and dates in US English.

**layout**: `flow` lines things up by their tops, middles or feet, not by their letters, and does not stretch them. Panes and scroll areas
have not been dragged in a live window.

**shell**: nothing is blurred behind the drawer; the tabs of a head in a narrow window follow
the chosen one only, and cannot be scrolled by hand.

Still off: a caller's button in the top bar at phone width is 2 points narrower (`work-small` 1.9%, `shell-small` 2.1%); the "+" of
"99+" sits lower (`counted` 1.7%).

**looks/ichor** (the terminal), for 0.0.2: lines between a table's columns; tile pickers with written marks; icons built of blocks, which
are still thin strokes; bars and heatmaps in charts from blocks, where only lines, curves and areas are in dots; arrows at the ends of
scroll bars; components whose roots of `mono` are not measured yet have their sizes in points, not in cells.

**looks/brimstone** (the forge), for 0.0.2: its fires are drawn in triangles, so a window holds at most 8192 of them and larger pixels
above that; small pictures would do it finer. Pickers, switches and icon buttons are not forged yet, dialogs come in as in lumen.

**ai**: the app clears "Copied" after a moment, and gives the next item's name
(`review_name`) the keyboard after a decision; the line to pull the panel wider by goes back to its own width with Alt+Backspace
only, not with a double click, and lights up a point further in.
Still off, at worst: `review-note` 60% in Mono only (the reference's Helvetica has no italic and is leaned; ours is the real one);
`review-small` 14%, `review-stacked` 4.7% and `review-log` 2.7% (a device pixel of rounding that adds up down a card); `proposal-small`
8.8% in Parlor, light; `page-small` 8.6% in dark looks (the scrim over words); `sheet-small` 4.1%; `chip-accepted` 3.9% in Gallery;
`composer-none` 3.1% and `composer-menu` 1.6% in Parlor. A pane that scrolls takes the keyboard here and shows its ring; most of
mistri's do not.

**tables**: a filter keeps ticks and the cell with the keys (`TableState.only`), and so does new data once the app says where its rows went
(`TableState.renumber`). A carried head scrolls the columns only while the pointer moves. A cell that is too long is not shown in full
anywhere. The pointer's shape over a column's edge is set on macOS and Windows; the toolkit has none on Linux.

**everywhere in a window up to 640 wide**: buttons and framed selects are at least 44 points high, as mistri's are; the other field
controls are not yet.
