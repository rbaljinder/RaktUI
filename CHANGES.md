# Changes

Newest first, for an app that takes RaktUI at a commit or a tag and wants to go on to a newer one: what no longer compiles or does
something else and what to write instead, what looks different, and what is new. The first tag is `v0.0.1`; a section from before it is named
by its commit. `python3 tools/changes.py OLD NEW` lists every name that differs between two commits.

## Next, after `v0.0.3`

**Something else to write**

- An app that matches on a `raktui.TableCell` or a `raktui.TablePiece` has one more case of each: `.Quiet(said)`, and `.Head { col }` where it asks for it.
- An app that matches on a `raktui.DrawerSide` has `.Bottom` too, and one that matches on a `raktui.SidePaneAct` `.Show` and `.Hide`. `raktui.side_panes` needs messages
  that can be cloned (`std.Clone`), as `drawer` does.
- `InputSpec.shortcut` and `ButtonSpec.shortcut` are now written as the keyboard has them, as a menu's are: `"mod+k"` shows ⌘K or Ctrl+K, where it
  showed `mod+k`. Any other text, such as `⌘K` or `/`, stays as it is.

**New**

- `v.glow(x, y, rx, ry, color, sigma)` paints light about a point of the box just opened, on the desktop, in a browser and in an SVG
  (`docs/toolkit.md`).
- `v.shape(…)` and `v.shape_within(corners)` say that a control is an ellipse, part of a ring or what lies within corners, and the pointer,
  the right button and the finger go by that and not by its box (`docs/toolkit.md`).
- A canvas that is given more than its 256 strokes and 128 triangles says so once on the standard error, or in a browser's console, with its key
  and how many were not drawn. So does a window with more than the 16384 boxes or strokes that Windows draws. `window.left_out()` has them for
  a test.
- `t.keep_material(1, raktui.Material { wgsl: …, glsl: …, hlsl: …, msl: … })` gives an app shaders of its own for the boxes it paints with
  `ui.PaintRect { material: 1 }`, and `numbers: [a, b, c, d]` beside it are for the shader to read. Where a system has none, or it does not
  compile, the box is a plain one, `t.material_fault(1)` has what the compiler said, and so has the log. `window.material` is the same for
  a window without `raktui.run` (`docs/toolkit.md`).
- In `web/app.blood`, `fn opened(mut t: raktui.Theme)` may change the theme, such as to give it pictures and materials. Run `tools/page.py` after that.
- `flow_chart` (a Sankey diagram) and `chord_chart`: what goes from many to many, from the same `LinkNode`s and `NodeLink`s.
- `ChartSeries.hatch` gives an area of `area_chart` a pattern besides its colour. `raktui.hatch` fills any area between two lines.
- `raktui.band` and `raktui.ring_band` make bands that bend, for `View.tris`; `BandPath` is the curve they follow.
- `scene`: a plane that the reader pulls about and zooms, with what the app puts on it. `placed` puts a box at a place of the box around it, also one that
  stands out at its left or its top.
- `raktui.code_editor` proposes what can come next. The app gives `CodeSpec.proposals`, a `CodeProposal` each with a label, a detail, an icon and
  what it puts there, and best only while `CodeState.asks()`. The list opens at the caret as a word is typed, after a name's dot and for Control and
  Space, best match first; the arrows, Enter, Tab, Escape and the pointer are its own while it is open. `CodeState.word()` says the word before
  the caret and what it stands after. An editor without proposals is as it was.
- `CodeSpec.marks`: a wavy line under what is wrong, from one byte to another. What a `CodeMark` says is beside the pointer on it, in the bar below
  while the caret is in it, and heard.
- `raktui.sql_proposals` says what can come next in PostgreSQL's SQL, of the app's `SqlTable`s: tables after FROM, a table's columns after
  its name or alias and a dot, functions and words. `raktui.statement_at` says which of several statements the caret is in, `raktui.sql_mark` makes
  a mark of the place that PostgreSQL gives with an error, and `raktui.sql_name` puts a name in quotes where it needs them.
- `raktui.live.picture`: `raktui.picture` for an app of `raktui.live`, with what it asks for worked on and answered before the first step and after each. A tool with a loop
  of its own has `Opened.unseen`, `Opened.step` and `Opened.keep`.
- `Theme.face(family, weight)`: the face for words an app draws itself, such as a large figure, by its family and weight; `Theme.weight_of(face)`.
- Icons: `GIT_BRANCH`, `GRAPH`, `VECTOR_THREE`, `QUEUE`, `BROADCAST`, `HARD_DRIVES`, `PLAY` and `PAUSE`.
- A `data_table` whose state was never arranged says that, and no longer "No matching records".
- `TableSpec.hugs`: columns as wide as what is in them, long words too where there is room, with the room they leave empty at the end, where a few short columns were spread over a wide window.
- `TableCell.Quiet(said)`: words for a cell that has nothing, such as `NULL`, in the quieter ink. They are not what is edited.
- `TableSpec.head_room` and `TablePiece.Head { col }`: room under the labels of a table's head that the app draws, such as how a column's values are spread. `TableColumn.least` is
  the width a column has at least.
- `TableSpec.lights` and `lit`: cells that have just changed light up, and go out slowly.
- `raktui.side_panes`: a page with panes at its sides, each a `SidePane` as wide in points as its reader pulls it. One that is pulled nearly shut is shut, to icons or to nothing; so does
  a second press on its edge, Enter on it, or a button with `.Turn`.
- `DrawerSide.Bottom`: a `drawer` that comes from below, with a grip that a finger pulls down. `DrawerSpec.high` says how high it is, and `bare` gives its body all of it.
- `SidePane.below`: a pane of `side_panes` that has no room comes from below, over the page, once `SidePaneAct.Show` asks for it, and `.Hide` says that it was put away. `raktui.side_fits`
  tells whether a pane has its room.
- `raktui.icon_menu`: a `dropdown_menu` on a button that has only an icon.
- `raktui.pager`: a way through rows whose pages nobody has counted, as a database gives them: to the start, a step back, a step on, and to the end if there is one.
- Icons: `CARET_LINE_LEFT`, `CARET_LINE_RIGHT` and `MOON`.

## `v0.0.3`, 30 December 2026, after `v0.0.2`

Upgrades the workspace to **Blood 0.0.28** and introduces **`raktui.ssr`** — an opt-in server-rendered HTML5, Static Site Generation (SSG), and bidirectional **HTML ↔ RaktUI GPU WASM island** package sharing RaktUI's 24 looks and `.rakt` screen markup. `package.blood` can pin `tag: "v0.0.3"`.

**Something else to write**

- RaktUI now targets **Blood 0.0.28**. In your app's folder:

      blood toolchain use 0.0.28
      blood pkg update

- No breaking changes to existing `raktui` GPU component signatures since `v0.0.2` (0 public names removed or changed).

**New**

- **Server-rendered HTML5 & RaktUI Theme -> CSS Token Bridge (`raktui/ssr`, `docs/ssr.md`)**:
  - `SsrTokens`, `load_look_tokens`, `theme_css`, `token_vars_css`, and `base_css`: extracts colors (gamma-accurate linear sRGB -> hex), semantic tones, radii, shadows, and typography from any loaded `raktui.Theme` into `:root` / dark-mode CSS custom properties, plus zero-file presets (`lumen`, `brimstone`, `ichor`, `vein`, `parlor`).
  - Scoped `HtmlUi` / `build_html` builder over Blood's XSS-safe `pkg/html` (`navbar`, `hero`, `section`, `container`, `stack`, `row`, `grid`, `split`, `card`, `stat_card`, `pricing_card`, `callout`, `badge`, `button`, `link_button`, `accordion_item`, `dialog`, `code_block`, `table`, `form`, `field`, `text_input`, `textarea`, `select`, `progress`, `breadcrumbs`, `toc`, `tabs`, `pagination`, `kv_list`, `empty_state`, `avatar`, `toast_region`, `oob_toast`, `footer`, `wasm_island`).
  - `render_markdown` + `highlight_code_html` using Blood's `pkg/md` and 13-language `pkg/syntax` lexer with automatic heading TOC extraction.
  - Progressive hypermedia attributes (`with_get`, `with_post`, `with_input_get`, `with_sse`, `with_dialog_open`, `with_mode_toggle`), `datastar-patch-elements` SSE helpers (`sse_patch_frame`, `respond_sse_patches`), out-of-band toast notifications (`oob_toast`), and keyed BLAKE3 signed cookie sessions + constant-time CSRF (`auth.blood`, `router.blood`).
  - SEO metadata & zero-server Static Site Generation: `PageHead`, `OpenGraph`, `JsonLdPage`, `sitemap_xml`, `robots_txt`, `rss_xml`, and `StaticSite` (including `add_bytes` and recursive `copy_dir` for bundling compiled WASM islands and assets to static CDNs).
- **Bidirectional HTML ↔ RaktUI GPU WASM Island Bridge (`raktui/ssr/bridge.blood`, `raktui/ssr/live.blood`, `raktui/ssr/http.blood`)**:
  - `IslandProps` safe JSON prop serialization delivered via `app.tell("props", json)` on boot, declarative `with_island_tell` (HTML → WASM), `with_island_bind` (WASM `Theme.post` → live DOM mirror), `with_island_forward` (island-to-island routing), `parse_island_event` + `IslandSpec.action_url`, `with_island_tell_header` (`X-Rakt-Tell`), `with_look_header` (`X-Rakt-Look`), `respond_sse_tell` (`event: rakt-island-tell`), synchronized HTML + GPU WASM Dark/Light theme switching via `app.dress({ dark })`, and safe nested static asset serving (`serve_static_dirs` behind `/wasm/*path`).
- **Multi-target `.rakt` HTML5 + SVG compilation**:
  - In Blood: `raktui.ssr.render_rakt_html` / `render_screen_doc_html` compiling `.rakt` specs (including inline `<svg>` line charts, kanban boards, and timelines) directly to semantic HTML5.
  - In CLI: `tools/rakt_dsl.py --html` and `--page` emitting semantic HTML5 + SVG fragments or standalone light/dark RaktUI-styled HTML documents.
- **Flagship demo & starter template**:
  - `examples/ssr_site` multi-page SSR + SSG + live `dispatch.wasm` island demo site (with 11 zero-socket loopback HTTP & SSG tests) and `python3 tools/start.py ../my-site --from site` starter verified end-to-end in CI.

## `v0.0.2`, 30 December 2026, after `v0.0.1`

Over 420 components, 25 looks, studio workbenches, the Scoped `Ui<Msg>` / `Form<Msg>` / `.rakt` DSL with two-way data binding, procedural GPU surface textures, block & diff/merge editors, streaming telemetry charts, RFC-4180 data export, and live two-way WASM multiplayer sync. `package.blood` can pin `tag: "v0.0.2"`.

**Something else to write**

- `raktui.DiagramAct` has `Jump` and `MapDrop`, for panning a diagram from its bird's-eye minimap.
- `raktui.easel.Act` has `SnapGrid`, for setting snap-to-grid spacing in sheet points.
- `raktui.DrawnKind` has `Diagram`, `Diff`, and `Code`, for Mermaid diagrams, code diffs, and copyable code blocks in drawn answers.
- `raktui.DrawnAct` has `Diff` and `CopyText`, for diff interaction and copying code snippets in drawn answers.
- `raktui.TableEvent` has `RangePick` and `RangeClear`, for selecting and clearing cell ranges in a spreadsheet table.

**Looks different or does something else**

- `raktui.calendar_view`: a timed event outside the hours shown is no longer pushed into the first or the last of them. It stands over the week's
  and the day's hours, with its time, among the events of the whole day. One that ends before it starts goes on past midnight.
- A foot that stays while a form scrolls has a hairline and a faint shadow over it.
- Lists with a dot for a mark have it on the line of the title, where it was in the middle of the row.
- `raktui.schedule_board`: the times down the side stand on their lines, and a job too low for two lines has its name first and its start beside it.
- Code: Python's words are coloured, and SQL's on a line of SQL.
- `raktui.code_editor`: editors with a `language` set now highlight syntax live while editing by default; set `CodeSpec.highlight = false` to keep plain ink.
- Apps start with reduced motion (`Motion.Still`) when the operating system or browser asks for reduced motion.
- `raktui.composer` shows `Shift` and `Enter` as separate keycaps in its footer hint, and `raktui.proposal` uses plain-language summary copy (`N changes ready to apply`).
- Focus rings now paint in a late pass above adjacent siblings while keeping ancestor scroll clips; `raktui.area_chart` shades area fills in every look including `lumen`; Look Maker keeps disabled primary buttons and grouped avatars legible on bright/pastel tints; Mermaid sequence labels add padded backing plates; whiteboard arrows clear ovals along the outward normal; truncated sentences strip trailing periods before `…`; and the sidebar search button shortens to `Search…` before crowding `Ctrl+K`.
- Modernized default shell, sidebar, avatar, rich-text, and text-area visual polish across all looks.

**New**

- `raktui.unfolds(open)`: the flags of a control that opens something. A screen reader hears that it is shut, also before it was ever opened. The
  library's own menus, pickers, folds and trees say it.
- In a browser an app can have the keys for zooming: `open(canvas, { keys: '0+-=', … })`.
- Fifteen additional ARIA / native accessibility roles (`Checkbox`, `Radio`, `RadioGroup`, `Slider`, `ComboBox`, `ListBox`, `Option`, `ProgressBar`, `Alert`, `Status`, `Navigation`, `Main`, `TabPanel`, `Tree`, `TreeItem`) wired across desktop and browser hosts, plus studio workbench ARIA roles and 360pt narrow-viewport ergonomics.
- Two-finger touch and trackpad pinch-to-zoom on web zoomable surfaces (whiteboard, diagrams, and Bloodpanel) plus nine additional pointer cursors (`Grab`, `Grabbing`, `Move`, `Crosshair`, `ResizeNwSe`, `ResizeNeSw`, `NotAllowed`, `ZoomIn`, `ZoomOut`).
- `raktui.wcag_contrast`, `raktui.Theme.audit_contrast`, `raktui.color_hex`, and `raktui.ratio_text`: WCAG 2.1 linear-sRGB contrast auditing across semantic tokens and text-bearing component parts, surfaced in Bloodpanel's new `maker/matrix` story and Look Maker's `Matrix & audit` tab.
- Built-in GPU DevTools overlay inspector (`Theme.inspect`, `Theme.toggle_inspect`, `Theme.inspect_contrast`, and opt-in keyboard shortcut via `Theme.allow_inspect_shortcut`), plus Bloodpanel's toolbar **Inspect** button.
- Bidirectional Mermaid ↔ Whiteboard conversion (`raktui.easel.Sheet.mermaid`, `raktui.sheet_to_mermaid`, `raktui.diagram_to_sheet`, and `from_chart` support for flowcharts, state diagrams, mindmaps, git graphs, and timelines), kind-matched `DrawnAnswer` streaming skeletons, and `raktui.drawn_copy_button`.
- **Studio workbench suite & flagship app**: recursive split/tabbed `dock_layout`, interactive `node_graph` with Bézier wires and typed ports, categorized `property_grid` inspector, virtualized multi-column `tree_table`, multi-track playhead `track_timeline`, cross-pane drag-and-drop & floating windows (`floating_window`), live streaming `log_stream`, keymap inspector, Puck-style visual `page_builder` (with Canvas, Scoped Blood, `.rakt`, and JSONL tabs), and the full-bleed reactive `examples/studio` + `web/studio` + `tools/start.py --from studio` workbench.
- **GPU Block Document Editor (`raktui/doc_editor.blood`)**: Notion/Linear-style `doc_editor` & `Ui.doc_editor` supporting 9 block kinds (`Heading1`, `Heading2`, `Paragraph`, `Bullet`, `Todo`, `Callout`, `Code`, `Quote`, `Divider`), `/` slash-command menu, inline editing, reorder/duplicate/delete, and lossless `DocState.from_markdown` / `to_markdown` round-trip.
- **Real-Time Streaming Telemetry Chart (`raktui/live_chart.blood`)**: fixed-capacity `LiveSeries` ring buffers (`push`, `latest`, `min`, `max`, `avg`, `p95`), warning/critical `LiveThreshold` bands, multi-series GPU waveform `live_chart` & `Ui.live_chart`, series toggles, pause/resume/clear controls, and live tabular stat readouts.
- **Interactive Diff & Merge Viewer (`raktui/diff_viewer.blood`)**: native LCS line diffing (`compute_merge_diff`), Side-by-Side (`Split`) and `Unified` view toggle, collapsible unchanged context runs, per-hunk `Keep Old` / `Accept New` merge resolution (`MergeDiffState.resolved_text()`), and `Ui.merge_diff`.
- **Data Export Toolkit & Declarative Command Bar (`raktui/data_export.blood`)**: RFC-4180 CSV, TSV, JSON, and GitHub-Flavored Markdown exporters for tables and `RangeSheet`, `Theme.save_export`, `Ui.export_bar`, and declarative `CommandEntry` / `Ui.command_bar` over `command_palette`.
- **Composable `Dress` presets & collaboration primitives**: `raktui/core/dress_presets.blood`, `raktui/hover_tray.blood`, and enhanced collaborator `peers` / `avatar` / `rich` primitives.
- **Two-way WASM outbound host post queue & live multiplayer whiteboard**: `Theme.post` / `Theme.posted`, `Page.take_post`, `@export("page_post")` across all web modules, JS `onpost` draining in `web/js/page.js`, transport-agnostic `raktui/whiteboard_sync.blood`, `web/js/sync.js`, `tools/whiteboard_relay.py`, and the live multi-tab `examples/board` + `web/board` demo.
- **Idiomatic Scoped Blood UI DSL (`docs/dsl.md`)**:
  - `raktui.ui_view` / `Ui<Msg>` (`stack`, `row`, `card`, `panel`, `grid`, `grid_auto`, `responsive`, `is_compact`, `split`, `tabs`, `table`, `crud_drawer`, `undo_bar`, `dock`, `node_graph`, `property_grid`, `tree_table`, `track_timeline`, `log_stream`, `page_builder`, `doc_editor`, `live_chart`, `merge_diff`, `export_bar`, `command_bar`) and multi-screen `AppShell<Tab, Msg>`.
  - Declarative Form DSL (`raktui.form_view` / `Form<Msg>` with responsive `Form.columns`, fluent `F.*` field builders, and validation).
  - First-class two-way data binding (`raktui.bind.blood`): `Form.bind`, `Form.values`, `Form.values_of<Msg, K>`, `Form.edit`, `Form.edits`, `Form.field_for`, `FormMsg<E>`, `FieldEdit<K>`, `ValueEdit`, and `History<T>` binding helpers (`take_undo`, `apply_edit`, `apply_value`).
  - Tier 3 `.rakt` Screen Markup DSL (`raktui/screen_dsl.blood`, `tools/rakt_dsl.py`): parser, lossless `PageBuilderState` round-trip, rich `lines`/`kanban`/`timeline` blocks, live token-by-token `.rakt` streaming and one-click Blood code export in `examples/ask`, and live split-pane `screen_dsl_studio`.
- **Procedural GPU surface textures (`raktui/textures.blood`)**: zero-asset shader-driven surface recipes (`TextureKind`, `TextureSpec`, `TexturePreset`, `ui.paint_texture`) and interactive Texture Studio story.
- **Examples & Web starters**: multi-screen Scoped DSL `examples/dispatch` app (`web/dispatch`, `--from dispatch`), reactive `examples/studio` workbench (`web/studio`, `--from studio`), and live multiplayer `examples/board` (`web/board`).

## `v0.0.1`, 26 December 2026, after `95f7a295`

The first version with a name. `package.blood` can say `tag: "v0.0.1"` where it said `rev`. Names may still change from one version to the next,
and what changed stands here.

**Something else to write**

- RaktUI is written for Blood 0.0.23. In your app's folder: name the new commit of RaktUI in `package.blood`, then

      blood toolchain use 0.0.23
      blood pkg update

  In a checkout of RaktUI only `blood pkg fetch`, once. The old `.blood` folder is no longer used, and can go.
- A function of yours that is generic in its message and hands it to a field, a picker or an editor says that the message can be kept:
  `fn town<Msg: std.Storable>(…)`. Without it: "no impl of `std.Storable` for `Msg`", or "`v` borrows … here". A message type of your own needs nothing.
- A place with a protocol of its own has its layers under `Http`: `OrdersApi.Http.App` and `OrdersApi.Http.Client`, where they were `OrdersApi.App` and `OrdersApi.Client`.
- What goes to a `mut` argument has a name first: `let w = window()?`, then `press(mut w)`.
- `Wheel` of `raktui.easel.Act` has a field `notch`, and `Zoom` of `raktui.DiagramAct` one called `held`. Both may be left out.
- `Scroll`, `At` and `Hold` of `raktui.TableEvent` have a field `seen`: an app that takes one apart by its fields ends the pattern with `..`, as
  `.Scroll { dx, dy, .. }`. One that hands events to `take`, as most do, changes nothing.
- `raktui.TableCell` has `Waiting`, for a row that is not here yet, which a `match` over it has to name: `.Waiting => …`.

**New**

- `raktui.TableSpec.fills`: the table is as high as the box it stands in and follows the window, its rows scrolling between a head and a foot that stay.
  On a phone its cards scroll there. `tall` is still the way to say a height.
- `raktui.MarkdownSpec.ticks`: the boxes in a list can be ticked, and `raktui.markdown_ticked` puts that into the text. `raktui.MarkdownAct` has `Tick`.
- The Blood look: a button that does harm is red words on a plate of ink, and no longer nearly the red of the main one beside it.
- Zooming a whiteboard or a large diagram by a step, with its buttons, a key or a mouse's wheel, slides there; two fingers are followed as they move.
- Words in _italics_ in Markdown lean, in the look's own letters; they were only a little heavier. `raktui.Theme.italic` gives the letters.
- `raktui.LongTable.to_keep` and `open`: the first rows of a list are kept on the device, and shown at the next start until the source answers.
- `raktui.date_ok(day, min, max)`: whether what a date field holds is a day the form can take. `raktui.date_iso` and `date_of` go from a count of days to a
  day and back. docs/state.md has a part on forms, and one on a table held in memory.
- `tools/pack.py` and `tools/carry.py` take `--base`, for a look of the app's own that `raktui.dress` works out, and `--family`, for letters its base has
  not. Letters of a look's own that were never cut are set in the nearest there are.
- `raktui.no_look` says to start the app where its files are when the look is one there is.
- `docs/components.json` has every type an app meets, and the functions and traits too.
- In the browser the page shows how much of the app has come, on a first visit. An `index.html` you have from before has no such bar: take over what
  `web/index.html` does with `onfetch`, if you want it.
- `raktui.LongTable`: a table as long as its source, whose rows come as they are scrolled to. `TableSpec.flows` is what it draws with.
- `raktui.Outbox`: changes made without a connection show, are kept on the device and sent later, with `raktui.unsent_notice` to say so.
  `raktui.sql.keep` and `kept` hold a text of the app's own in its database.
- `raktui.live.run_told`: a desktop app hears what it did not ask for, and `raktui.news.listen` hears a server's events for it. `examples/records`
  does all three, and has a server that tells one window what another changed.
- `examples/ask` has a second talk, Transfusion, a clinic for developers: `--talk transfusion`, or the button in its head. It shows how one window holds two
  assistants, each with its own system prompt and only one of them with anything to do.
- A look inside the program takes a quarter less room: about 0.35 MB of an app. Run `python3 tools/carry.py …` once more, as it says at the top of
  your `carried.blood`. One written before still works as it is.
- `raktui.markdown`: a text in Markdown in the look, finished or still being written, with tables, notes, ticked boxes, folds and diagrams.
- `raktui.diagram_frame`: diagrams written in Mermaid's language, 13 kinds, in the look's colours; a press opens one over the window to zoom and keep.
- `raktui.whiteboard`: shapes, arrows that hold on to them, a pen, words, sticky notes, stickers and pictures, by hand or with a ruler, with undo, copying, groups, locking,
  a small map, boxes shown as slides, boards to begin with, the next box beside one with one press, rows made even, shapes turned to any angle with their words, and a language for a model to draw in. `raktui.easel` is the board without a look. See [text, diagrams and a whiteboard](docs/writing-and-drawing.md).
- `Theme.save_board("plan.png", sheet)` keeps a whiteboard as a PNG picture, sharp whatever the zoom, and the board has a button for it beside the one for SVG.
- Pictures can be dropped on a whiteboard, chosen with a button or <kbd>I</kbd>, and in a browser pasted: PNG and JPEG. `WhiteboardState.brought` names
  those that came, and `Theme.picture_file` has the file of each, for an app that keeps them. `Theme.open_picture(name, bytes)` shows a picture's file anywhere else.
- Comments on a whiteboard: `WhiteboardSpec { me: "Sunita Rao", now: "9:41", names }` lets somebody pin them on a shape, answer, call others with an `@` and
  mark them as resolved, on a board to look at too. They are in `sheet.comments` and in its file, and `WhiteboardState.news` says what is new.
- `TalkSpec { tight: true }`: a discussion for a card, with quiet buttons and a lower box to write in.
- `Pixels.open` reads JPEG as well as PNG, smaller if you say so and upright however the camera was held; `Pixels.size_in` only says how large a picture is.
- Sixteen stickers for a whiteboard, in a tray of their own, drawn sharp at any size: `raktui.easel.STICKERS`, and `sticker 5 "fire" at 0,0` for a model.
- `Theme.keeps_pictures`: drawings that are kept and pages that are printed have the app's pictures in them. `Pixels.png` writes a PNG file.
- A `Rich` run can be a link, underlined or struck out, and a text area can stand without its box.
- `blood`, a look after blood-lang.org: one typewriter face, one red with torn edges, and charts in dots. There are 24 looks now.
- `raktui.Rule` has `Torn`, which a `match` over it has to name: `p.rule = .Torn` tears the edge of whatever a part is filled with, and a look may plot in dots (`plot: "braille"`) without a grid of characters.

**Looks different**

- A box with a dashed edge, or one drawn along its corners, gets smaller again when there is less in it. It kept the largest size it ever had: rows of a list
  were of uneven height, buttons too wide and empty boxes too tall, most of all in `blueprint`.
- In a narrow lane of a board the sum goes first and then the end of the lane's name, with an ellipsis. Both the name and the count were cut off.
- A name in a quadrant chart stays inside its field where there is room.
- An answer that is still being written shows no stars, lines or backticks for a moment: words in bold, slanted or in code look so from their first letter.
- The head of a column that cannot be sorted stands on the same line as the others on a screen with ordinary dots; in some looks it was one off.
- Names beside bars that run across have the room they want, up to a third of the chart, and are cut only after that.
- In the palette `blood`, the looks written in Blood have the red they ask for. It was measured a little off, and up to a fifth of the way
  to another colour in words and edges.
- The name of a slide that is too long for the deck editor's list ends in an ellipsis, and does not run under the slide.
- An event of half an hour in the week or the day of a calendar has its name and its start on one line. The name was cut in half.
- A donut drawn in dots has slices with straight ends, and no dot of one gets into the gap or onto the next.
- An axis over more than four days of hours is ruled at round figures: 300 h, 600 h, 900 h.

**Works again**

- The initials on a comment's pin turn over with it under the pointer: in the look Blood they were black on black.
- How much of a bar is empty is seen in every look of our own by day. In Arcade it was the colour of the page.
- Typed words and the hint before them stand in the middle of a tall field with something beside them (Ichor's large ones), and at one height in
  `raktui.range_grid`'s filters, whose boxes have their foot again.
- A cell of `raktui.range_grid` that is being written in keeps its words where they were, on one colour from edge to edge.
- In a browser, what was cut or copied can be pasted at once. Pasted within a moment, it was what had been on the clipboard before.
- A drawing kept with `save_svg` leaves out what lies over it, such as a tooltip or an app's own buttons.
- The count beside the open page in a sidebar is read in looks that fill that row with a strong colour.
- Bloodpanel gives the keys for zooming to a story that fills its room, such as the whiteboard, while that has the keyboard.
- Kept drawings and printed pages have their emoji, and the space after a word in another weight.
- What a story keeps as a drawing is kept in Bloodpanel too, on the desktop and in the browser.
- On a slow phone a quick drag that arrives as one movement scrolls as far as the finger went. All of it but the first steps used to be lost.

## `95f7a295`, 25 December 2026, after `4c8cadf3`

**New**

- A `bloodpanel.Story` that scrolls can say so with `scrolls: true`. In the full view it then goes to the window's edges, and is not cut above them.

**Looks different**

- The arrow of a combobox stands right under that of a select, points up while its list is open, and in Ichor both are made of squares.
- The line that says what time it is on a schedule board does not strike out what a job says, and in a look with wide letters the board's date
  does not run into its calendar.
- In Ichor a job on a schedule board has room around its words and beside it.

## `4c8cadf3`, 25 December 2026, after `6d937369`

**New**

- `t.chord("mod+k")` is a shortcut as it is printed on the keyboard of whoever reads it. In a browser that is known by the machine it runs on, so
  menus, keycaps and Bloodpanel say "⌘K" there on a Mac and "Ctrl+K" elsewhere. `raktui.chord_text` knows only what the app was built for.

**Looks different**

- In a browser on a Mac, menus and keycaps say "⌘Z" and not "Ctrl+Z", and a sidebar's search field in a browser elsewhere "Ctrl+K".

## `6d937369`, 25 December 2026, after `570cc4c3`

**New**

- RaktUI runs on Windows. The windows open, draw and take keys, pointer and wheel as on Linux; text runs from right to left where its language does, and
  a name in any European language is written in the look's own letters; files come from Windows' own dialog or are dropped on the window; and the page
  behind a dialog is blurred. Tried on GitHub's machines, which have no graphics card, and on no other yet.

**Looks different**

- A search field in a sidebar says "Ctrl+K" on Windows and Linux. It said "⌘K" everywhere. `search_keys` is "mod+k" now unless you say otherwise.
- In a window on Linux, boxes and lines stand on whole pixels, and Ichor's icons are made of whole squares. Pictures and browsers had that already; a
  window did not, as the toolkit did not say how many pixels it has.
- On a Mac the page behind a dialog is a little out of focus, as it is elsewhere, and a name in another European language, Greek or Cyrillic is
  written in the look's own letters.
- On a Mac, Brimstone's fires and the fade under an area chart have no fine lines through them any more.

## `570cc4c3`, 25 December 2026, after `2a02cf60`

**Write instead**

- RaktUI is written for Blood 0.0.22. In your app's folder: name the new commit of RaktUI in `package.blood`, then

      blood toolchain use 0.0.22
      blood pkg update

  The first writes `toolchain: "0.0.22"` in your `workspace.blood`, or in `package.blood` where there is none, and from then on Blood gets that
  version by itself, on macOS and Linux. In a checkout of RaktUI there is nothing to write, only `blood pkg fetch` to run once more.
- What opens SQLite with `provide { sql.sqlite.Open(…) }` outside of `main` says `needs { std.sys.Clock }` too. Without it: "cannot provide layer
  `sql.sqlite.Open` in a non-entry function without holding its service". In a test, `provide { std.sys.Host, sql.sqlite.Memory }`.
- `v.on_key`, `v.on_click`, `v.describe` and `v.decorative` right after a block that has ended, or after a component, now mean that block. They meant the
  last thing in it. This compiles as before, so look for it: keys for a field go right after the field, inside the block.
- A test that reads what a screen reader is told asks `scene.a11y.node(id)` for a thing and `scene.a11y.curr.name_bytes()` for the names; `.nodes` and
  `.bytes` are private now. No package can read the private fields of another any longer; Blood's notes for 0.0.22 list what to call instead.
- With Blood 0.0.19 an app on Blood's own toolkit stops at "no method `.name_bytes` on `ui.engine.SemTree`". One on RaktUI's toolkit still compiles
  there, which nothing here tests any more.

**In the toolkit**

- On Linux letters no longer go missing for a frame once very many different ones have been drawn.
- In a browser every button says its name to a screen reader, out of the words in it. Only those with a label of their own did.

## `2a02cf60`, 25 December 2026, after `a36a2813`

**Write instead**

- A checkout is 20 MB of fonts and no longer 110: `assets/fonts` holds each set of letters once, and the font files of a look are made there out of them
  the first time it is worn, the same as before to the byte. An app whose look came from `tools/pack.py` or `tools/carry.py` has nothing to do. One that
  opens a file of `assets/fonts` itself, without wearing a look that names it, makes it first: `python3 tools/cuts.py barlow_500_-_0_0_-`, or all of them
  where the folder cannot be written to later. After `t.settle_for` say `t.cut_faces()?`.

**Works now**

- The lists of looks, palettes and languages in Bloodpanel go by the arrows, Home, End and letters, and Enter takes what is lit. In a low window they go on in
  a column beside the first.
- The arrows and other icons that Ichor draws in squares point the right way on a page read from the right.

**Looks different**

- Bloodpanel's full view names its pickers only where all of them fit beside the search; they were cut in a window 1200 to 1500 wide.

## `a36a2813`, 25 December 2026, after `6ed918d0`

**New**

- `MeterSpec.stacked` puts a meter's figure under its label, for meters side by side; one alone does so where both do not fit in a line.
- `@weekdays narrow` in a language's words, and `Tongue.weekday_narrow`: a calendar says those where its short names are wider than its days, as in Arabic.
- `index.html?app=showcase` goes on to `showcase.html`.
- `bloodpanel.run_drawing` also sees what the pointer and the keys do in the story's window beside its controls. `Panel.ready` and `Panel.heard` are the
  halves of `Panel.show` for it.
- Words that are only read are taken with a finger as well: one that rests on a word takes it, two handles go further, and a small bar copies. A pull
  past the edge of a page that scrolls takes the page along, with a finger and with the pointer. Both work in the stories of Bloodpanel too. In a
  window loop of your own that calls `Theme.marked` by itself, `Theme.pull` goes before it; `Theme.after` does both. After either,
  what `Theme.owed` answers goes to `Scene.input`: a pull turns a `raktui.scroll_area` by it, and a submenu opens after its moment.
- Bloodpanel's window is turned over with its stories where `Library.leftward` says that their language is read from the right.
- `ButtonSpec.also` names what else a button comes to say, such as "Copied": it is as wide as the widest, and nothing beside it moves.
- The arrow keys, Home and End go along a `raktui.navigation_group` and the entries of a `raktui.navigation_menu`.
- `raktui.navigation_menu` opens a panel as the pointer rests on its entry and closes it once the pointer has left both, and stands `upright` at a
  page's side, one entry under the other. An app changes nothing for the first.

**Write instead**

- `raktui.DeckEvent`: `Drag` also has `x`, `y` and `w`, the place of the slide's picture under the pointer. Only an app that makes this event itself has to give it.

**Works now**

- Enter in a combobox or another field with an open list takes what is lit; in a `raktui.form` it sent the form instead. A form leaves Enter alone where a
  field has one of its own.
- The list of a `split_view` is one stop for Tab and the focus goes along with the choice, so Enter opens the ringed item and not the first.
- `t.show("page")` brings a new page to its top in an app whose own page is keyed `page`, as the frame's scrolling box is.
- Jobs of a `schedule_board` at the same time stand side by side; one covered the other.
- The day the arrows are on is ringed in the calendar of `date_field`.
- The panel of a `filter_bar` stays where it opened as the first option is ticked, and its list is seen to go on.

**Looks different**

- On a phone a small button is 36 points high at the least, and segments that break into rows are as many in each.
- A `data_table` with more columns than it has room for has a shade at the side they are on.
- Cards of a `kanban_board`: the date, the figure and what the app adds go to a line of their own where they do not fit; no date is cut. The cards of every lane
  begin at one height.
- `schedule_board`: no line runs through the hours of a free time, and two jobs that follow each other have a gap between them.
- Riso's bars beside those of another series have a second print in a paler tone of their own; it was in the other series' colour.
- The words of a framed combobox begin where a select's do. `columns` on a phone has as much room between its fields as the form around them.
- Brimstone by day: the words of the navigation are darker, for its warm ground.
- A `block` button that is too narrow for its words draws in its sides, and then breaks them over two lines; they were cut.
- Buttons that say "Copied", "Saved" or "Saving…" for a moment are always as wide as with the longest of their words.
- In a paragraph of `raktui.rich` that has words read from the left and from the right in one line, each run stands where a browser puts it. One
  that begins from the right and has mostly such words is read from there, also on an English page.
- A slide that is dragged to another place in a deck's strip goes along with the pointer.

## `6ed918d0`, 24 December 2026, after `64a34a93`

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
