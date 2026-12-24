# Changes

Newest first, for an app that takes RaktUI at a commit or a tag and wants to go on to a newer one: what no longer compiles or does
something else and what to write instead, what looks different, and what is new. Nothing is tagged yet, so a section says after which
commit it comes. `python3 tools/changes.py OLD NEW` lists every name that differs between two commits.

## Next, after `64a34a93`

**New**

- An app prints: `t.print(raktui.Pages { … })` and the new `App.page`, which draws one page. In a browser and from a window, with the look's own fonts,
  or as a PDF. `examples/deck` is slides on a stage that print. The same bullet list in `docs/state.md`.

**Looks different**

- The page behind a dialog, a drawer or the command palette is out of focus, on Linux and in a browser. Not in Ichor, where all is sharp, and in a browser
  not for someone whose system asks for less transparency.

## `64a34a93`, 24 December 2026, after `e5b3ce55`

**New**

- Bloodpanel's own window speaks the language its stories are in: a library gives it the words with `Library.say`, asked for each of `bloodpanel.SAID`
  and for the names of sections, axes and options. One that says nothing about it stays in English.
- What is on show can be kept as an SVG file, with real words in it: `t.save_svg(key, name)` for a chart or anything else with a key, `raktui.svg` for the
  text of one, `raktui.picture` with a file ending in `.svg`, and `showcase --shot chart.svg --story charts/area`. *Files, and the clipboard* in
  `docs/state.md`. The icons in it need the new `assets/icons` in your app's `assets`.
- `bloodpanel.run_drawing` is `bloodpanel.run` for a library that can write a story as an SVG.

## `e5b3ce55`, 24 December 2026, after `4219aa91`

**New**

- Words that are only read can be taken with the pointer and copied, in a window and on a page: *Files, and the clipboard* in `docs/state.md`.
  An app does nothing for it. Not yet in the stories of Bloodpanel, nor with fingers beyond a double tap. `Theme.hear` and `Theme.finish` are
  for a window loop of your own.

**In the toolkit**

- A colour laid on a text with `View.paint_rect` is drawn under its letters; it was drawn over them.

## `4219aa91`, 24 December 2026, after `612d622e`

**New**

- `python3 tools/page.py ../my-app` puts an app of your own in a browser: it writes what the page calls, builds the module and gathers the look and
  its fonts in `site/`. What is yours in `web/` is one short file, `app.blood`. *An app of your own* in `docs/web.md` goes through it. A page you
  wrote by hand works as it did.
- An app from outside can have `raktui.page` from GitHub: it asked for more than it needs, and was refused.

## `612d622e`, 24 December 2026, after `cd2e829e`

**New**

- `raktui.matches` holds one component against a picture of an app's own control, and says where they differ and which parts of the look are drawn
  there, with what they are now: `button.FACE_PRIMARY_MD: h 40, radius 10, padding 0 12`. It needs no window and runs in a test.
  `MatchSpec.browser` is for pictures from a browser, `Theme.said` says what a part is, and `raktui.parts.name_of` what it is called.
  *Make it look like what you have* in `docs/theming.md` goes through it for one button, and `examples/alike` is that button.
- `Pixels.read` reads a PNG file, for `raktui.changed_places` and `Theme.keep_picture`.
- `t.live.alone` keeps controls as high as the look has them in a window as small as a phone's.

## `cd2e829e`, 24 December 2026, after `dd8d7a31`

**New**

- A look can be inside the program, which then needs no folder beside it: `python3 tools/carry.py ../app workshop` writes it into the app's
  source, and `raktui.unpack` lays it out where letters can be opened from. `tools/start.py --inside` starts an app like that, and
  `--from figures` one with a chart, a table and a drawn answer.

**Looks different**

- `tools/pack.py` gathers the letters of Polish, Turkish, Russian and their like too. An app's `assets` folder from before lacks them, and draws
  those letters in the system's face: run it once more, over the same folder.

## `dd8d7a31`, 24 December 2026, after `1b5610bd`

**Write instead**

- A `match` that names every `raktui.LightboxAct` needs `.Compared { .. }` as well: hand it to `LightboxState.take` like the others.

**New**

- `raktui.picture_compare` shows two pictures of the same thing, before and after: one over the other with a line to drag, side by side, or
  one of them faint but for what changed. The app keeps a `CompareState` and hands it each `CompareAct`. Pictures of two sizes start at the
  same corner, and what only one of them has is hatched.
- `raktui.changed_places(old, new)` finds the places where two pictures differ, from their pixels.
- The lightbox compares in the same three ways: `LightboxState.way`, `LightboxSpec.changed`, and `LightboxAct.Compared`, which
  `LightboxState.take` takes like the others. While the line stands between two pictures, Left and Right move it and the two buttons go
  through the files.

**Looks different**

- A picture in a lightbox is no higher than there is room for: in a low window its head was cut off. Compare, Filters and Ruler show that they
  are on.

## `1b5610bd`, 24 December 2026, after `f0239c13`

**New**

- `d.smooth_corners = true` in a look's `tokens` bends corners in slowly, as macOS does, in a window and in a browser: boxes, borders,
  focus rings, solid shadows, and what a box cuts off. Pills, circles and dashed borders stay. No look that comes with RaktUI has it on.

**Looks different**

- A picture from `raktui.picture` is as large as it was asked for when the theme's density is not `Compact`: it had an empty strip at its
  right and foot. It can be a dot smaller where the points do not come out even.

## `f0239c13`, 24 December 2026, after `3705c863`

**Write instead**

- `ui.Keys`, which `keys` in `raktui.InputSpec`, `raktui.TextFieldSpec` and `raktui.Entry` takes to say which keyboard a phone shows, is
  `raktui.Keys`: `keys: .Email` stays as it is, `keys: ui.Keys.Email` is `keys: raktui.Keys.Email`. `ui.GivenFile` in `raktui.file_rows` is
  `raktui.GivenFile`.

**New**

- RaktUI works in an app that has Blood's own toolkit: take it from `plain/raktui`. What is different there, and how to go about it, is in
  [toolkit](docs/toolkit.md).
- An app with a window loop of its own, such as `ui.app.Runner`, says `t.fonts()` before its first frame and `t.after(…)` after each turn.
  `tools/start.py --from window` starts one.

## `3705c863`, 24 December 2026, after `ac074315`

**New**

- `line_chart` and `area_chart` draw over real time: give each `ChartSeries` its `times` and leave `labels` empty. The axis has round times
  by the clock in `ChartSpec.zone`, the line is left open where readings are missing (`apart`, `bridged`), and `ChartEvent.times` gives back
  the times that were picked. `time_moments`, `times_of`, `time_of`, `zone_of`, `chart_times` and `time_words` go with it.
- `ChartSpec.bridged` also dashes a line over a label without a value.
- Drawn answers: `times` in `lines`, for the whole chart or for each of its series.

## `ac074315`, 24 December 2026, after `7d9cfb8b`

**Look at this in your app**

- An upright `raktui.ChartReference` in a bar chart stands at the label its `value` counts to, from 0, as it does in a line chart. It was
  drawn at the wrong place before.
- Where two levels of a chart's axis read the same, as 0 and 0 between 0 and 0.04, they have as many decimals as tell them apart. A
  `format` of your own is left as it is.

**New**

- `raktui.chart_moments` marks what happened in a chart, each at its label: a release, a price change. The names keep off each other and off
  the lines, and a screen reader hears them.
- `ChartSpec.unit` and `decimals` say what a chart's figures are of, on the axis, under the pointer and to a screen reader: `ms`, `s`, `min`,
  `h`, `bytes`, `%`, `$`, `€` or any word. Time and bytes go up to the size that fits. `raktui.in_unit` says one figure the same way.
- `ChartSpec.from_zero: false` lets the axis of a line chart begin near the lowest value, and breaks its foot to show it. Bars and areas
  always begin at zero.
- Drawn answers: `marks`, `unit`, `decimals` and `from_zero` in charts, and `unit` and `decimals` in `stats`.
- `DrawnAnswer.problems()` says what was wrong with an answer, by line and part, in words for the model that wrote it.
- Large letters made of blocks, as Ichor has them, also take a figure with a unit after it.

## `7d9cfb8b`, 24 December 2026, after `c34b0a4e`

**Look at this in your app**

- In a browser, Ctrl or Command with F and P are the browser's own. An app that wants them says so: `open(canvas, { keys: 'fp', … })`.
- A page of your own takes the files in `web/js` as they are now, all of them together: what `host.js`, `page.js` and `reader.js` hand each
  other has changed.
- A test that looks for a tab or an entry of a menu by its role finds `.Tab`, `.TabList`, `.Menu` and `.MenuItem` in place of `.Button`.

**Looks different**

- Where a look's accent is as red as an error, a field that is typed in is ringed in the colour of its text, so that red says only that
  something is wrong.
- Polish, Turkish, Vietnamese, Russian and Greek names are in the look's own letters. A look of your own gets them from
  `python3 tools/more.py`, after `tools/fonts.py --only-add`.

**New**

- `SideItem`, `Crumb`, `MenuLink` and `MenuEntry` take an `address`, and are then real links in a browser. `View.leads_to` and
  `View.stands_as` do the same for a control you draw yourself.
- An app keeps the page's address, so that Back and Forward work: `page_link` and `page_go`.
- `app.tell` tells an app what its server sends, `hands` has the page do an app's requests itself, and `build.py --names` names files for
  what is in them, to be kept for good. See [web](docs/web.md).

## `c34b0a4e`, 24 December 2026, and before

**What to write instead**

- The package `rakt` is `raktui`: `raktui.button`, `raktui.Theme`, and `raktui` in `package.blood`.
- Components take their lists as a `Vec` where they took a slice, so a list you kept as an array gets a type: `let all: Vec<str> = [...]`.
  `raktui.draft_wizard` still takes a slice.
- `Theme.asks` only looks at what a component asked for; `Theme.take_ask` takes it.

**New**

- `raktui.Kept` holds the states of an app's small controls, `raktui.picture` draws an app into a file, `docs/components.json` is every
  component as data, and `CardSpec.flush` is a card whose parts reach its edges.
