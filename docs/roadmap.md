# Roadmap

What comes next, in order. There are no dates: a step is done when everything under it is. What is ported
today, how close it is and what is missing stands in [status](status.md). Something you need sooner? Open an issue; what people ask
for moves up.

## Always: the craft

Type, spacing, pixels, use by keyboard and finger, movement and speed: what is there gets better in every round, before and beside
anything new. What is known to be off stands in [status](status.md).

## Done lately

- **Looks.** A look of your own is made on the site and taken along as a Blood file. Ichor, Vein and Brimstone are whole, and
  nine more are there: five quiet ones and quirky ones.
- **A start.** One command makes an app; small examples show a form, a list with undo, records over an API, whole pages.
- **Every component on a page of its own** on the site, with its code, its options and its keys.
- **Answers that are screens.** What a model writes is drawn with the library's parts, and an app adds blocks of its own.
- **Files and clipboard.** Choosing, dropping, saving and copying are done by the library instead of by each app.
- **Only the story.** Bloodpanel gives a component the whole window, with one ribbon to go on to the next.
- **Every script.** Hindi, Punjabi, Arabic, Hebrew, Chinese, Japanese, Korean and Thai are drawn on Linux too, joined and in the
  direction they are read, and a name such as Łukasz, Şahin or Hương is all in the look's own letters.
- **Languages.** The library's own words in Arabic, German, Spanish, French, Hindi, Punjabi and Japanese, an app's beside them, with
  plurals, dates, numbers and sorting, changed while the app runs. In Arabic and Hebrew the page is turned over, to be read from the
  right. See [languages](languages.md).
- **One file to hand over.** An app can have its look and letters inside the program: 5.1 MB for one with a chart, a table and a drawn answer.
  See [what an app ships](theming.md#what-an-app-ships).
- **Your own controls, kept.** A test holds a component against a picture of the control you have, and names the parts of the look that are
  still off.
- **Smaller downloads.** Bloodpanel comes to a browser in 2.1 MB instead of 4.9, Drop Inn in 0.7 instead of 1.1.
- **Text, diagrams and a whiteboard.** Markdown as it is written, Mermaid's diagrams in the look, and a board to draw on, for people and models.
- **Data that lasts.** Tables read their rows as they are scrolled to, changes made without a connection are kept and sent later, and a desktop
  app hears what others change as one in a browser does. See [state and data](state.md#a-table-at-its-source).
- **Bloodpanel & tooling.** Built-in GPU DevTools overlay inspector, live RTL layout flip toggle (`--rtl`), per-story WCAG contrast audit badge, and viewport width presets.
- **Rich editors, charts & answers.** Code editor Find & Replace + bracket matching + minimap, spreadsheet formulas & custom cell renderers in `range_grid`, chart range zoom + locale formatting + squarified `treemap_chart`, whiteboard alignment guides + peer cursors + expanded Mermaid bridge, and `diagram`/`diff`/`code` blocks with structured self-repair prompts in `DrawnAnswer`.
- **Studio workbench & Visual Page Builder.** Recursive `dock_layout`, interactive `node_graph`, studio `property_grid`, virtualized multi-column `tree_table`, multi-track `track_timeline`, cross-pane drag-and-drop + `floating_window`, live `log_stream`, and Puck-style `page_builder` (exporting idiomatic Scoped Blood, `.rakt`, and JSONL) — with semantic ARIA roles and 360pt narrow-viewport ergonomics.
- **Scoped DSL, Two-Way Binding & Procedural Textures.** Idiomatic `Ui<Msg>` and `Form<Msg>` builders (`docs/dsl.md`), three pure-TEA two-way binding modes (`f.values`, zero-`impl` enum-keyed `f.values_of`, and `BindModel<K>` `f.bind`), responsive `u.grid_auto` / `u.responsive` / auto-stacking `Form.columns`, `History<T>` undo/redo (`u.undo_bar`), `u.crud_drawer`, GPU procedural surface textures (`docs/textures.md`), `examples/dispatch` + `web/dispatch` WASM starter (`--from dispatch`), and incremental `.rakt` streaming (`lines`, `kanban`, `timeline`) + Blood export in `examples/ask`.
- **Live multiplayer whiteboard & two-way WASM bridge.** Outbound host event queue (`Theme.post` / `Theme.posted`, `Page.take_post`, `page_post` WASM export, JS `onpost`), transport-agnostic JSON wire protocol and LWW room reconciler (`raktui/whiteboard_sync.blood`), browser `BroadcastChannel` + SSE bridge (`web/js/sync.js`), zero-dependency Python relay (`tools/whiteboard_relay.py`), and the full-bleed `examples/board` + `web/board` live multi-tab collaborative demo.
- **Block editor, streaming telemetry, diff/merge & data export.** GPU Notion/Linear-style `doc_editor` with `/` slash-command picker and lossless Markdown round-trip, real-time ring-buffer `live_chart` with warning/critical threshold bands and P95 readouts, native LCS `merge_diff_viewer` (Split/Unified toggle, collapsible context, per-hunk Accept New / Keep Old merge resolution), RFC-4180 CSV/TSV/JSON/Markdown `data_export` toolkit + `Ui.export_bar` + declarative `Ui.command_bar`, flagship reactive `examples/studio` + `web/studio` + `--from studio` workbench, and modern UI defaults with composable `Dress` presets, `hover_tray`, and collaborator `peers`.
- **Server-rendered HTML, SSG & HTML ↔ GPU WASM bridge (`raktui.ssr`).** Semantic HTML5 `HtmlUi` builder over Blood's `pkg/html` and `pkg/http`, RaktUI `Theme` -> CSS custom properties across all 24 looks, Markdown + 13-language syntax highlighting + auto TOC, progressive partial swaps, `datastar-patch-elements` SSE + OOB toasts, keyed BLAKE3 signed sessions + CSRF, `.rakt` -> HTML5/SVG compilation, zero-server `StaticSite` SSG + WASM asset bundling, bidirectional `IslandProps` / `with_island_tell` / `with_island_bind` / `X-Rakt-Tell` / synchronized Dark-Light `app.dress` bridge, `examples/ssr_site`, and `--from site` starter. See [docs/ssr.md](ssr.md).

## Now

- **Drawn answers with a real model.** `examples/ask` can ask one (teaching both `DrawnAnswer` JSONL and concise `.rakt` screen markup). How well it keeps to the guide has to be seen, and the guide to be bettered.
- **Languages, the rest.** The translations read through by people who speak them.
- **Screen readers.** The names and roles are there (including studio workbench `TabList`, `Tab`, `TabPanel`, `Tree`, `TreeItem`, `ListBox`, `Option`, `Slider`); nobody has listened yet, with VoiceOver, NVDA or Orca.

## Then: for real apps

- **Windows and Linux as good as the Mac.** Windows is drawn and used on GitHub's machines: a graphics card, a screen with small dots, typing with an input
  method and a screen reader are still to be tried there. Wayland and input methods on Linux.
- **Names that stay.** Versions `0.0.1` through `0.0.3` are tagged; names may still change until they settle. What changes is written down in [CHANGES.md](../CHANGES.md) already, and a
  check sees to it that no public name goes or changes without being in there.

## After that

- A package anyone can add by name, once Blood has a place for them.
- More whole apps to start from, and looks by other people.
- Bloodpanel as a project of its own, for any library built on Blood's toolkit.
- The changes to Blood's toolkit offered back to Blood, one by one, so that RaktUI needs no copy of it.
- Phones as native apps. The toolkit has the beginnings of iOS.

## Not planned

- A web view underneath desktop apps. GPU `raktui` draws every pixel itself on desktop and in browser canvases; public SEO sites that want semantic HTML5 use the separate opt-in `raktui.ssr` package sharing the same `Theme` tokens and `.rakt` specs.
- A second set of components per platform. An app looks the same everywhere; only keys and windows follow the system.
