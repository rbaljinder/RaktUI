# Status

`wrong` is the share of drawn pixels that differ from mistri by more than antialiasing can explain, over all 11 looks in light
and dark, at rest.

| Area | Mean | Worst | |
| --- | --- | --- | --- |
| button | 0.01% | | |
| fields | 0.03% | 0.67% | |
| choices | 0.12% | 8.8% | the worst is a slider's readout at weight 650 in the three looks set in the system's face |
| navigation | 0.07% | 2.0% | |
| menus | 0.03% | 1.5% | the search field of the shortcuts in Mono, dark: its words stand a pixel higher |
| overlays | 0.08% | 1.8% | a popover in Mono is a pixel to the side, see *Known limits* |
| charts | 0.02% | 0.63% | leaving out the chart whose target is drawn over its bars, see *Different on purpose* |
| tokens | 0.03% | 0.98% | |
| display | 0.06% | 18% | the photo of a cropper that is held, see *Known limits*; the next is 2.5%. Leaving out the narrow stat card, which is different on purpose |
| forms | 0.01% | 0.08% | |
| auth | 0.01% | 0.18% | |
| settings | 0.46% | 3.1% | an arrow from a fallback font moves what follows it by half a pixel |
| workflows | 0.18% | 10.8% | CSV column mapping in Graphite: Inter is kerned across spaces here, and a browser shapes word by word |
| feedback | 0.00% | 0.45% | leaving out the four cells under *Different on purpose* and *Everywhere* |
| layout | 0.03% | 6.0% | `Collapsible` open, in five dark looks |
| selects | 0.15% | 7.8% | the open list of a type-ahead in Parlor |
| pickers | 0.17% | 1.9% | a calendar with bounds in Parlor, light; measured before an open calendar hung from the edge of its field, see *Different on purpose* |
| schedule | 0.19% | 8.5% | the agenda in Parlor, light: its rows drift a device pixel down the list. Without the board, whose hours differ on purpose (below) |
| media | 0.12% | 2.2% | leaving out the galleries, whose cards are less round on purpose. The worst is a drawing's thin black lines in Mono |
| tables | 0.17% | 4.3% | the caret in the filter's empty field in Mono |
| boards | 0.22% | 12.6% | the split list in Parlor, light, which mistri's own words push wide. A carried card, 6.1%: the dashes of its edge start elsewhere. A pane over the page in the dark, 5.4%: nothing is blurred behind it |
| editors | 0.05% | 6.5% | the dashes round an empty list of lines start elsewhere on its round border. Code 1.3%, JSON under 0.5% |
| workspace | 0.08% | 2.4% | the deck, in light looks |
| tree | 0.46% | 9.9% | naming a node: a browser's own inset border. All others are under 1.2% |
| shell | 0.07% | 5.6% | a head with a long title in Parlor: its cell was 6 points too low for it, and has been made higher since. Next `work-mid` in Signal, Porcelain and Ledger, up to 3.8%, measured before the reference took the same size of a workspace's name. All others are under 1.8% |
| ai | 0.09% | 1.5% | the small sheet in Mono, light. Under the pointer 0.27%, in light, without the cells that renew themselves and lose the pose. The rings of the focus were only looked at |

## Everywhere

- A pressed button, tick, switch's thumb or segment is drawn smaller by as much as mistri scales it (`Theme.give_of` reads it from
  the tables). The toolkit cannot scale a node: ground, edge and shadow stand closer in, by whole dots of the screen, and the words
  and icons keep their size. The ends of a wide button come in by 3 points at most. Toolbar buttons, crosses, a page's and a
  pager's buttons and toggles give like a button too, where mistri's stay as they are. Toggles in a joined row do not, as a gap would open.
- Focus rings paint in a late pass above adjacent siblings while keeping ancestor scroll clips.
- Nothing that moves is measured while it moves: spinners and waiting bars are in another phase in each picture.
- Movement goes by mistri's five durations and its curve (`raktui/core/motion.blood`), on springs without a bounce. The pictures are
  measured with it off. What is different: nothing is scaled, so a menu or dialog does not
  grow from 97%; what closes fades for a moment, where mistri takes it away at once; pictures and
  drawn lines in what closes go at once, as the toolkit keeps only grounds and words of it; and a chart's figures go to their new
  places, the line under a page's tabs slides, and what folds in a tree of JSON or a waterfall opens on its way, where mistri's jump.
- What still jumps, as in mistri: the rows of a table that is sorted, filtered or turned over; what comes in a skeleton's place;
  the entries of a tree to choose from; a board's lane that folds; the bar for what is ticked; files, tokens, filters and other lists that know their entries by place
  alone; and the line under a page's tabs where they take more than one line.
- Nothing draws once it stands: every movement tried had its last picture within 224 ms, and none in the three seconds after. Over
  14 small scenes (`tools/film.py`), a picture was laid out in 0.3 ms or less at the middle of each, 12.4 at the longest. Drawing
  it took 9 to 48 ms at the middle of each and 73 at the longest, over the 16 a screen has: there is no graphics card here, and the processor, shared with other work,
  did all of it. In a browser, `docs/web.md` has the figures.
- `Theme.motion = .Still` turns all of it off. The system's own wish for less movement (`UI_CAP_REDUCED_MOTION` / `system_reduced_motion`) reaches the toolkit across browsers, macOS, Windows, and Linux automatically, and `preferences_panel` also offers an explicit switch.
- `wrong` forgives a difference of less than 24 of 255, and whatever a shift of one pixel explains: a badge in the wrong tint scored
  0.00%. `python3 tools/fills.py`, after a comparison, lists the flat fills that are another colour than mistri's.
- The scores leave out what is fainter than antialiasing. A stricter pass (`VISIBLE=5`) over eight areas in Parlor and Lumen, light,
  found shadows showing through see-through boxes, now fixed; the other looks and areas have not had it.
- mistri's density is `Theme.density`: compact, comfortable (the default, as in mistri) and spacious scale the window by 1, 1.12 and
  1.24. Changing it changes the window's own size with its contents; in a browser the window stays and shows less. The pictures
  the tables above are measured from are at compact.

- Menus, overlays, display, charts, feedback and media were also compared hovered, pressed and focused, in Lumen, Parlor and Mono,
  light. What is left over 1% there: what hangs from a pressed control stays put, where mistri's moves with it, rings that mistri cuts off,
  and what the comparison forces on one side alone, such as a ring on a chart, on every row of a menu or on the handles of the cropper.

## Different on purpose

Each of these but the first three looks like a slip in mistri. Say so and it is drawn mistri's way.

- **Chosen by mistri's author:** the stats of a `KpiStrip` keep the padding and hairlines `@mistriwork/ui` gives them. Inside
  an App mistri loses them, because `.kit-stat.kit-stat-plain` in kit.css sets both to nought for any stat within something
  else; leaving out those in `.nx-kpi-strip` would bring them back there too. `reference/chosen.css` does it here.
- **Chosen by the author of both:** a page's title, its first tab and the page's own words begin at one edge, and its buttons end at the
  other, at every width. mistri centres the title over a row of tabs, sets a head without tabs in by 14 points, and a tab's words
  by 10. The line under a tab is as wide as its words. `reference/chosen.css` has the reference do the same, so these cells are
  still measured.
- **And:** a workspace's name too long for the sidebar is set one text size down, or two, before it is cut (at 20 points
  "Northgate Bikes" is cut, as in mistri). `reference/chosen.css` again.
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
- The totals of the range grid have a ground, so the line that scrolls under them does not show through, and stand under their columns' words.
- The fields of a name and its value give way where they do not fit, down to a phone's width, so the row's buttons stay within reach;
  mistri's are cut off under about 390 points. The count of the pairs stays away then.
- A booking and a free slot on the schedule board have corners of at most 12 points: in Gallery mistri's become an egg and cut their words.
- A menu or popover opened in a dialog, drawer or scrolling box lies over all of it and is not cut by it.
- A box with a light on one side only has its ground start under the light, so no line of the ground shows round its corners.
- A key figure is never cut or broken: where it and its change do not fit side by side the change goes under it, and then its type
  gets smaller by steps. mistri breaks the figure in two lines.
- A donut with its key under it stands in the middle of its card; mistri leaves it at the left.
- In a look that washes areas, each is washed in its own series' colour; mistri washes all in the first one's.
- One line between two rows of an item list and none after the last; mistri draws two, and one more on the list's own border.
- The chip an event of a feed ends with stands 3 points off the words before it.
- What stands at the end of a card's head goes under its title where there is no room beside it; mistri squeezes it.
- The small empty state has room between its dashed frame and its words, and toasts stand 8 apart; in mistri both touch.
- The sheet of shortcuts goes to its edges with its head and foot, and its search has one frame; in mistri the sheet has a second margin and the search a frame within a frame.
- The sign to enlarge a photo can be seen in the light looks; mistri draws it white on near-white.
- A dot for whether someone is there is whole; mistri's is cut off by the disc's round edge. The state in a person's card is as wide as its words.
- Framed facts are cells with one line between two; in mistri the lines have gaps, and a second one runs along the frame.
- The button under an empty list stands 6 below the words; mistri's touches them.
- In a narrow breakdown every meter is as long as the next, so they can be compared; in mistri each ends where its own figure begins.
- A stat that does something has its ring round its corners; mistri's is cut off there. The ring of a focused photo in a mosaic is
  whole; mistri's is cut at the edge of the whole.
- A gallery's card is rounded by 24 points at most, by the reference too; in the Gallery look mistri's is a circle, which cuts its
  title and caption.
- A mosaic's border follows the rounding of the whole; mistri's is cut off at the corners.
- A heatmap in a narrow place gets narrower cells, down to 14 points; mistri's are 30 and scroll sideways.
- The hours of a schedule board stand at their lines; mistri's stand higher, as the head over them is only as high as its padding.
- A detailed card of the board without a priority has no dash at the end of its first line.
- **Spacing.** Where mistri's own rules get in each other's way, what they mean is drawn here; `reference/chosen.css` has the reference
  do the same, so the cells are still measured.
  - The buttons of toggles and toolbars and an alert's two answers have the same room on both sides of their words; mistri takes it away
    again. The buttons of a toggle group are round at the group's ends only.
  - A tick, a dot or a switch stands halfway down the first line of its words; mistri's ticks and switches stand at its top.
  - A list hangs from the edges of its box, and a calendar from its field's; mistri hangs them from the words in the box. No list
    keeps a row for "nothing found" while it has something to show.
  - The amount beside a slider has one frame. The chosen one of a menu has a dot, and not a tick and a dot.
  - A calendar's days that are not of the month are empty, without lines. The days in the middle of a range are washed in the accent
    and read as easily as the others.
  - The avatars of a group have a ring in the ground's colour at every size and in every look, and the count has their corners; mistri
    leaves the ring out for three of its five sizes, and Workshop's square avatars run into one strip there. A file's icon stands on
    a square tile. The icon of a form's step stands clear of its title.
  - The bar that ticks every card is as high as its words, and its box stands over the cards' own. A card's menu is faint and not gone
    while the pointer is elsewhere, and its status is in the card's small type.
  - The bar for ticked rows of a table stands under the last row; mistri's lies over it. In a narrow table the box that ticks every row
    stands over the rows' own, the list to sort by and the button for the columns are of one height, and a value that can be edited
    stands at the end of its line like the others.
  - The words of a table's head begin where the values under them do, and end there in a column set to the right: the arrow and the
    menu's button stand before them. mistri's end 40 points short of the figures.
  - What stands at the end of an alert's or a drawer's head, and a toast's cross, are on the middle of the title, however high a look
    makes them. So is a small drop zone's button, a line beside a pictogram, and a step's name beside its mark.
  - A field that must be given stands level with one that need not; mistri's star pushes it 3 points down.
  - On a phone (a window of 640 points or less) every field of one line is as high as the selects and buttons beside it, 44 points: text,
    number, search, date, time, phone, password, codes, chips, colours, files, and the keys and values of a list. mistri leaves fields
    at their desk height there. The cells of a table keep theirs.
  - The entries a navigation menu has no room for stand behind "More" at its end, or all of them behind one button with the menu's
    name; mistri's run out of the page.
  - On a phone these go under each other instead of being cut: a checklist's title and its count, the steps, columns, counts and
    buttons of a CSV import, which names only the step it is at, and the model of an assistant under its name. The keys under a
    question are left out where they do not fit, the changes of a review have no lines of a table, and the faces to answer a comment
    with stand side by side at any width.
  - On a phone the links of a menu's panel, steps with something said about them and the arrows of a record's quick view go under each
    other, and the bar for picked things says "selected" beside its count.
- The names along a chart's axis stand at even steps from the first; mistri always names the last, one step away or five.
- **To be read.** The tools of the lightbox have its dark ground by day too; mistri's are white on white. A figure in a heatmap is in the
  one of the look's two inks that is read more easily on its cell; mistri changes to white at 58 of 100. The name of a chart's target
  keeps off the bars and lines: as near the end of its line as there is room, else on a plate; mistri draws it under them.
- Tabs of a sign-in that do not fit in a row stand two and two rather than three and one.
- A badge or status takes its tint from what it stands on, wherever that is.
- A line that wraps in the code editor has its number beside its first row; mistri's numbers stand one under another and come apart from
  their lines.
- **Words stand in the middle.** In a button, field, chip, badge, segment or table row, capitals and figures are as far from the top
  as from the foot; CSS centres the line, and leaves a face such as Barlow up to a point low. The tick boxes and the menu buttons of
  a table's rows stand in the middle too. The comparison puts all of it back where CSS has it (`gallery --like-css`,
  `Theme.like_css`), so the table above says nothing about it; `OPTICAL=1` leaves it as it is shipped. `python3 tools/words.py` measures the
  ink and fails when it is more than 0.95 points off.
- A date and time picker can start its weeks on Monday; mistri's cannot be told.

## Known limits

- The toolkit mixes what is see-through in linear light, a browser does not. Flat colours are worked out beforehand and are the same;
  a picture cannot be, so the photo of a cropper that is held comes out up to 18% different, a little darker or lighter. Thin
  slanted lines in black on white, as in the drawings of the media area in Mono, look a little finer for the same reason (2%).
- What is centred stands on a whole pixel of the screen, and a browser rounds the other way now and then: a popover in Mono is one
  pixel to the side (1.8%).
- Tab brings the control it lands on into sight in a page or a pane that scrolls by itself. Where the app keeps the place of a
  scroll area, as the assistant's conversation does, it does not: a button further up is reached, but not shown.
- An underline runs through the tails of g, p and y, where a browser leaves a gap round them.
- Words in the accent of the palette `blood` (#d41b36 by day) stand at a little under the 4.5:1 that small letters should have, where
  other palettes reach it. By day in Mono and Atelier that is most of them, 146 and 148 of about 310 parts at rest, at 4.1 to 4.5;
  in Gallery, Graphite, Ledger, Lumen, Parlor, Porcelain, Signal and Storefront 11 to 17 parts, at 3.8 to 4.5: a person's
  initials, the count on a chosen chip. By night only the count on a chosen chip, at 3.8 to 4.2, and in Mono a finished bar of a
  Gantt chart, at 3.5. The red is meant to be this red. `looks/ichor` lifts such words by itself.

## Drawn answers

mistri has nothing like `raktui.DrawnAnswer` ([docs/drawn.md](drawn.md)), so no picture is compared with one of its. Tests draw every example in the
guide, feed it what is broken, endless or out of order, and build the code it writes. `examples/ask`
answers with what was written beforehand, or asks Claude when it is started with `--claude`. That has been tried against a stand-in
and as far as the door of the real one, not with an account yet: how well a model keeps to the guide is not known.
- The edge of a field and of an outlined button at rest is fainter than 3:1 in Plain, Meridian, Leaf and Delta, as in what they are
  after. The focus has a ring that can be seen.
- Words that stand on the page itself right at the foot of Brimstone, by night, where the ground glows, are under 4.5:1 when they
  are of the faint kind. On cards and panels they are not.

## Worth a look in mistri

- `Text` with the tones info, good, warning or accent, and the secondary and subtle ranks, comes out in plain ink.
- The label of a `StatCard` with `onActivate` looks like a primary button.
- The cropper's `mode="pan"` is not known to the SDK.
- `workspace.css` paints four grounds with `--surface-subtle`, which is defined nowhere: the range grid's totals row has none, and
  the row under it shows through. `--raised` is what its neighbours use. Only the totals have one here.
- A `PageHeader` with an icon, badge or tabs, and also buttons or a way back, stands in the middle of the page with its buttons
  against its title. `packages/kit/src/client/features.css:241` gives `.applist-head.dash-head:is(.has-actions, .has-back)`
  `align-items: center`, meant for a row; `.nx-page-header` (`packages/ui/src/styles/surfaces/views-shell.css:471`) makes the same
  box a column and does not set `align-items`. An App loads both sheets once a page imports the views. Copied as it is.
- The sidebar's workspace switcher throws when it is opened: its `MenuGroupLabel` stands outside a `MenuGroup`. Drawn as with one.
- The tones of a `CountedLabel` all look the same.
- The tabs' focus rings in a page's head are cut off in a narrow window.
- The review queue lists a discarded item as "Changes requested" in its log.
- An assistant beside a rail does not fill its pane: the composer stands right under the last message.
- An empty assistant panel too short for its suggestions opens scrolled to their end. Here it opens at its greeting.
- `MultiSelect` ticks every option, and leaves its optional mark empty.
- `EntityPicker` shows its "nothing found" line under full lists.
- The colour picker's sliders have no width. The names of unavailable days are not read by the SDK.
- The lightbox's tools, pill and strip are white on white in light mode, and in a low window the head of a picture is cut off.
- A picture's header is crushed at 448 wide. The Gallery look cuts words short in cards and board jobs.

- `wrapLines={false}` of the code editor does nothing; names are the only thing it colours. A fault in JSON without a place marks the
  last line. The headings over pairs of keys and values do not stand over their columns.
- The range grid's rows are only as wide as its columns, the handle to fill sits at the end of the row, an open cell's field is taller
  than its row, and scrolling to a cell forgets the row of filters.
- A long slide title runs under the stage. While presenting, Space is taken from a button that has the focus.
- The plan's history shows the ids of steps, "N of M applied" counts steps it does not know, and replies to replies are left out.

## Missing or partial

**editors**: `NumberSpec.spin_on_hover` reveals compact spin arrows on hover or focus; `code_editor` includes inline `Ctrl+F`/`Cmd+F` Find & Replace, active-line tint, matching bracket highlights, and an optional minimap (`CodeSpec.minimap`); what it proposes at the caret comes from the app (`CodeSpec.proposals`) and the list has a hundred at the most; `raktui.sql_proposals` reads SQL's words and not its grammar, so the columns of a query in brackets are not known by its alias; what is pasted into the field of a key that is there already is
taken as lines of `NAME=` only. Lines break at spaces and hyphens. A text of 5,000 lines in an editor without a height of its own takes
145 ms a key; with one, 2.5 ms.

**workspace**: `range_grid_with` accepts per-cell custom renderers, `CellDisplay` adds inline badge/progress/sparkline cells, and `eval_formula` / `RangeSheet.recalc` evaluate spreadsheet formulas with a live formula bar preview; the app uses the
clipboard and passes the focus on (`deck_focus`, `range_grid_focus`). Under the pointer and pressed it was compared in Workshop light only.

**fields**: holding a drag still outside the text area does not go on scrolling; every move does. Input methods work in tests but have
not been tried with a real one, and on Linux the toolkit has them on Wayland only. The app has to say when Caps Lock is on and open the file picker. No `tip` in the frame.

**selects, pickers**: Tab closes a list without moving on; clicking a closed type-ahead input opens its list, overflowing dropdown lists paint a subtle vertical scrollbar thumb, and focused list rings clip to the panel radius. A time field keeps its ground when focused.
The colour field parses CSS Color 4 named colours and `transparent`, though it has no built-in screen eyedropper.

**media**: no pinch; the app makes the adjusted picture itself (`PictureLight.pixels`).

**choices**: `segmented_or_select` folds a segmented control into a select dropdown at `SegmentedSpec.fold_at` (or automatically when negative).

**auth, settings, workflows**: the app opens files, reads .xlsx through `open_sheets`, copies, keeps the time (`rest`) and makes the
tokens; `spotlight_tour_at` draws a directional pointer arrow and `spotlight_tour_with` / `spotlight_tour_at_with` provide a media preview slot; emoji beyond six are drawn as text. With the pointer or the focus on them they were compared in Workshop light only; the focus pictures of
the reactions, the timeline and the sheets of a workbook do not match (20 to 30% wrong) and have not been looked into. The
wizard, the account page and the sign-in card check what is typed in their own way, not with `Checks`. Tab brings focused descendants into view in both `v.scroll` and `raktui.scroll_area` (`scroll_into_view`). A text of 5,000 lines that all wrap takes some 35 ms a
key, one whose lines fit 2 to 3 ms.

**navigation**: tabs support `list_inset` and `hide_icons_narrow` (`<= 640pt`); navigation menu panels spring-slide horizontally between triggers; floating `bulk_action_bar` renders with a native frosted backdrop (`BulkSpec.frosted`).

**text that is read**: copied without its formatting; a pull goes along down and up a page and not sideways, and ends where rows begin that are
only drawn in sight.

**menus**: a context menu opens by Shift and F10, and by the key for it only in the browser build.

**overlays**: dialogs and drawers blur what is behind them via native frosted scrims; a dialog under
another stays sharp. Touch sizes under 640 points only on the drawer's cross.

**charts**: axis values and shortened ticks follow the active `Tongue` locale; `line_chart` supports interactive range zoom with reset (`ChartSpec.zoomable`), and `treemap_chart` renders proportional squarified hierarchies. In a look whose charts are in dots, `flow_chart` and `chord_chart` are drawn smooth and a `hatch` is left out. Patterns on bars are not there.

**files**: tried in Chrome and on Linux with X11. The Mac's panels and drops are written and compiled, and nobody has used them; nor have
drops under Wayland. On Windows the dialog to open and drops from another window were tried on GitHub's machine, saving and printing were not. Pictures and files cannot be pasted, and nothing can be dragged out of a window.

**display, feedback**: the app keeps the toasts' clock; numbers and dates in US English.

**layout**: `flow` lines things up by their tops, middles or feet, not by their letters, and does not stretch them. Panes and scroll areas
have not been dragged in a live window.

**shell**: `page_header_scrolled` (`PageHeaderSpec.tab_scroll`) supports horizontal wheel scrolling and clickable overflow buttons when tabs exceed narrow headers.

Still off: the "+" of "99+" sits lower (`counted` 1.7%) until the fonts are cut again with `tools/fonts.py` as it is now; with them it
is 0.2%.

**looks/ichor** (the terminal), still to come: components whose roots of `mono` are not measured yet have their sizes in points, not in cells. The marks of Google and GitHub keep
their own shape among icons of squares.

**looks/brimstone** (the forge): forged icon buttons, beveled molten segmented controls, and forge-framed dialogs with welded ember seams are complete, and `ember_floor_budget` / `fire_step_for` adapt coal bands, cracks, and flame texel size to stay within the 8,192-triangle budget on ultra-wide viewports.

**ai**: `DrawnAnswer` includes native `diagram` (Mermaid), `diff` (code patch preview), and copyable `code` blocks alongside structured `repair_prompt()` diagnostics; the app clears "Copied" after a moment, and gives the next item's name
(`review_name`) the keyboard after a decision; the line to pull the panel wider by goes back to its own width with Alt+Backspace
or a double click, and lights up a point further in.
Still off: an open head of tool steps shows no line under it while it has the focus; the line to pull the docked assistant by is 2
points wide under the pointer, mistri's 1; the Discard button of the review queue is white in Gallery by day, where mistri's lets the
bar show through. A pane that scrolls takes the keyboard here and shows its ring; most of
mistri's do not.

**tables**: a filter keeps ticks and the cell with the keys (`TableState.only`), and so does new data once the app says where its rows went
(`TableState.renumber`). A carried head scrolls the columns only while the pointer moves. A truncated text cell shows its full value in a hover tooltip. Pointer cursor shapes over resize edges work on macOS, Windows, and Linux.

**everywhere in a window up to 640 wide**: buttons, framed selects and fields of one line are 44 points high, small buttons 36. The cells of a table are
not, on purpose. The editors have not been looked at in a window 360 wide.

## Beyond mistri (DSL, studio workbench, textures, and sync)

- **Scoped Blood UI & Form DSL (`docs/dsl.md`)**: `Ui<Msg>`, `Form<Msg>`, `AppShell<Tab, Msg>`, responsive `Form.columns` / `Ui.grid_auto` / `Ui.responsive`, two-way binding (`Form.bind`, `Form.values`, `Form.values_of<Msg, K>`, `Form.edit`), `History<T>` undo/redo integration, and `Ui.crud_drawer` are covered by headless unit tests (`dsl_tests`, `form_dsl_tests`, `bind_tests`, `history_tests`) and dogfooded in `examples/dispatch` and `showcase`.
- **Studio workbench & Page Builder**: `dock_layout`, `node_graph`, `property_grid`, `tree_table`, `track_timeline`, `floating_window`, `log_stream`, and `page_builder` (with Canvas, Scoped Blood, `.rakt`, and JSONL views) are verified in headless scene tests and light/dark showcase captures across Lumen and Brimstone.
- **Procedural surface textures**: zero-asset GPU-rendered surface presets (`raktui/textures.blood`) render cleanly across light and dark looks without external image assets.
- **Streaming `.rakt` & `DrawnAnswer`**: `raktui/screen_dsl.blood` parses and compiles `screen`, `hero`, `heading`, `text`, `stats`, `bars`, `table`, `form`, `lines`, `kanban`, `timeline`, `callout`, `progress`, `code`, and `buttons` blocks to schema-valid `DrawnAnswer` JSONL and Scoped Blood code; `examples/ask` streams `.rakt` token-by-token and offers inline Blood preview/copy.
- **Live whiteboard collaboration**: `raktui/whiteboard_sync.blood` provides a transport-agnostic JSON wire codec and LWW room reconciler for peer cursors, selections, sheet snapshots, and shape patches, paired with `web/js/sync.js` (`BroadcastChannel` + SSE) and `tools/whiteboard_relay.py`.
- **Server-rendered HTML, SSG & HTML ↔ GPU WASM bridge (`docs/ssr.md`)**: `raktui/ssr` provides RaktUI `Theme` -> CSS custom properties across all 24 looks, the scoped semantic `HtmlUi` builder (including `tabs`, `pagination`, `kv_list`, `empty_state`, `avatar`, `toast_region`, `oob_toast`), Markdown + 13-language syntax highlighting, progressive partial swaps, `datastar-patch-elements` SSE, keyed BLAKE3 signed sessions + CSRF, `.rakt` -> HTML5/SVG compilation, zero-server `StaticSite` SSG + binary/directory bundling, and the bidirectional HTML ↔ GPU WASM island bridge (`IslandProps`, `with_island_tell`, `with_island_bind`, `X-Rakt-Tell`, `rakt-island-tell`, synchronized dark/light `app.dress`) verified in `raktui/ssr` and `examples/ssr_site` tests plus live Chrome captures.


