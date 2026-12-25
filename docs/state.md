# State and data

An app holds its values, draws from them, and changes them when a message comes. Nothing else holds state. What the app wants from
a database, an API or a file it asks for by a value of its own type, and the answer comes back as a message.

The code here is from three small apps: `examples/counter`, `examples/list` and `examples/records`.

## Where state lives

In one struct of yours. `draw` reads it, `on` changes it, and the window is drawn again after each message.

```blood
struct Counter { count: u64 }
enum Msg { More }

impl raktui.App<Msg> for Counter {
    fn draw(s: Counter, t: raktui.Theme, mut v: ui.View<Msg>) { .. }
    fn on(mut s: Counter, mut _t: raktui.Theme, _msg: Msg, mut _cmds: ui.Cmds<Msg>) { s.count += 1 }
}
```

A control never keeps a value. A text box is drawn with its text and sends the whole new text:

```blood
raktui.input(mut v, t, "next", "What to buy", s.next, raktui.InputSpec { placeholder: "Milk" }, { move said => .Typed { said: move said } })
```

```blood
.Typed { said } => { s.next = said.clone() }
```

## Many small controls

A select, a combobox, a date box and their like open and are typed in, and the app holds that too: a `ListState`, a `DateState`. For more
than a few of them, one field keeps them all, by what each control is:

```blood
struct Page { stages: Vec<Option<u64>>, due: str, kept: raktui.Kept = raktui.Kept {} }

fn stage(i: u64) -> ui.Id { ui.key("page").child("row$i").child("stage") }
```

```blood
raktui.select(mut v, t, "stage", "Stage", all, s.stages[i], s.kept.list(stage(i)), raktui.SelectSpec {}) { move p => .Stage(i, move p) }
```

```blood
.Stage(i, p) => { s.stages[i] = s.kept.take(stage(i), p.clone()).pick.one(s.stages[i]) }
.Due(p) => { s.due = s.kept.take(ui.key("page").child("due"), p.clone()).day(s.due) }
```

`take` puts the new state back and hands on what was chosen. There are `list`, `date`, `moment`, `time`, `color` and `tree`; what was never
touched starts empty. `s.kept.left(from)` in `App.left` forgets those that are shut once the keyboard has gone.

## Large components

A table, a board or a tree has more state than one value: which column sorts, what is ticked, what is open. The library has a struct
for each, which you keep in yours, and one message carries all its events. `take` does with an event what is always the same, and
returns what is left for you: to save an edit, to delete the ticked rows.

```blood
raktui.data_table(mut v, t, "orders", columns(), s.orders.table, s.orders.spec(spec()), { row, col => cell(s.orders.row(row), col) }, { move ev => .Table { ev: move ev } }) { _, move _ => }
```

```blood
.Table { ev } => if s.orders.take(t, columns(), spec(), ev.clone()) is .Edit { row, col, said } { .. }
```

## Wanting something from outside

Four parts:

1. `Want`, a type of yours: one variant for each thing that can be asked for.
2. `Got`, a type of yours: what each of them gives.
3. `on` gets `wants` as well, and says there what it needs. `came` turns the answer into a message.
4. `work`, given to `raktui.live.run`, does what is wanted on another thread. The window never waits for it.

```blood
@derive(std.Json)
enum Want { Open, Keep { all: Saved } }

@derive(std.Json)
enum Got { Opened { all: Saved }, Kept }
```

```blood
.Start => {
    s.trouble = .None
    wants.read("list", .Open)
    return
}
```

```blood
raktui.live.run("Shopping", 640.0, 480.0, move t, List.new(), Msg.Start) { want => work(want) }
```

`work` returns `Got` and not a message, because in a browser it runs in another thread that shares no memory with the page, so the
answer is written down as JSON on the way. A message often holds what cannot be written down, such as a table's event; `Got` holds
only your data.

An app that needs none of this uses `raktui.App` and `raktui.run`, and has no threads, no network and no database in it.

### Reads and writes

`wants.read(key, want)` looks something up. Only the newest read under a key is answered, so an old answer never replaces a new one.
With a third argument it waits that long for a newer one: typing in a search asks once, not at each letter.

`wants.write(key, want)` changes something. Writes under one key are made one after another, each is answered, and none is dropped. A
read that was under way during a write is made again, as it may hold what was there before.

`wants.forget(key)` gives up a read. `wants.forget_all()` gives up every answer, for an app that turns to another account.

When a window closes, reads are given up and the writes asked for are still made. A browser gives a page no time for that: what was
not written when the tab closes is lost.

`raktui.live.retry(tries, first, op)` in `work` asks again when a source does not answer. Use it for reads, not for payments.

To look again now and then, let `on` send itself a message with `cmds.after(delay, msg)`, and ask when it comes.

## Loading, empty, failed

`raktui.Remote<T>` holds a value from elsewhere: not here yet, here, being asked for again, or refused. `raktui.remote(..)` draws each:
placeholders, the value, or what went wrong with a button to try again. `raktui.trouble(..)` is only the last of these:

```blood
raktui.trouble(mut v, t, "trouble", s.orders.page.trouble, .Again)
```

A value that was here stays when asking again fails, and the trouble is shown above it.

## A table at its source

`raktui.RemoteTable<T>` holds one page of a long list. Sorting, paging and searching ask the source, which is given a `raktui.PageAsk`: a
plain value with the page, its size, the field to sort by and the text to look for. At the end of `on`:

```blood
if s.orders.due(spec()) is .Some((ask, after)) { wants.read("orders", Want { from: s.from, ask: .Page { ask } }, after) }
```

and when the page has come:

```blood
s.orders.got(t, spec(), .Ok(page.clone()))
```

Your record says what tells it from every other, so that a ticked row stays ticked on whatever line it comes back:

```blood
impl raktui.Keyed for Order { fn key(o: Order) -> str { "${o.id}" } }
```

`raktui.sql.page` answers a `PageAsk` from a table in a database, and `ask.of(..)` from a list in memory.

## Changing data

Show the change at once and ask for it to be saved:

```blood
wants.write("order ${now.id}", Want { from: s.from, ask: .Save { order: now.clone() } })
s.orders.edit(move now)
```

`saved` ends it. With a record, that is what shows from now on. With none, the source refused, and the row goes back to what it was:

```blood
.Save { order } => {
    s.orders.saved(order, .None)
    let _ = s.toasts.show(raktui.Toast { kind: .Error, title: "Not saved", said: why.clone(), stay_ms: 0 })
}
```

Away from a table, `raktui.Edits<T>` does the same for any list.

## The source is a service

Say what the screen needs of its source, and write a layer for each place it can be. The screen's code does not change.

```blood
pub service Orders {
    fn page(ask: raktui.PageAsk) -> raktui.Page<Order> fails { Refused }
    fn save(order: Order) -> Order fails { Refused }
    fn note() -> str
}
```

`examples/records/orders.blood` has three: `Orders.Sql` over any database Blood's `sql` speaks to, `Orders.Http` over an API, and
`Orders.Memory` for tests. The switch at the top of its window goes from one to the other while it runs.

```blood
.Memory => provide { Orders.Memory(kept) } { work(want.ask) }
.Sqlite => provide { sql.sqlite.Open("orders.db", .{}) } { provide { Orders.Sql("") } { work(want.ask) } } catch { e => .Err(refused(e).why) }
.Api => provide { http.Call.FromClient } { provide { Orders.Http(api) } { work(want.ask) } }
```

**Blood's TLS is pre-alpha and has not been audited. Do not send anything over `https` from a native app that others may not read,
and do not use it in production.** In a browser the requests are the browser's own, and so is their TLS.

## Undo and redo

`raktui.History<T>` holds the states a value went through. `record` adds one with the words for it, `undo` and `redo` walk, `now` is
the value to draw. The bar shows where you are:

```blood
let bar = raktui.UndoRedoSpec { can_undo: s.items.can_undo(), can_redo: s.items.can_redo(), step: s.items.step, total: s.items.total(), latest: s.items.latest() }
raktui.undo_redo_bar(mut v, t, "undo", bar, { ev => .Undo { ev } })
```

```blood
s.items.record(items, "Added ${s.next}", 0)
```

The last argument is the time in milliseconds. The same words again within a third of a second are one change, so that typing is not
undone letter by letter; with 0 always, the same words in a row are always one.

## Saving preferences

A preference is data like any other: read it at the start, write it when it changes. `examples/list` compares what is to be kept
before and after each message, so no place that changes it can forget to save:

```blood
let now = s.saved()
if now.dark != was.dark { t.ask(t.look.clone(), t.palette.clone(), if now.dark { .Dark } else { .Light }) }
if now != was { wants.write("list", .Keep { all: move now }) }
```

## Files, and the clipboard

A file field and a drop area take files that are dropped on them, light up while some are held over them, and open the system's dialog
when they are pressed. One line in `on` does all of it, and says why a file was left out:

```blood
.File(edit) => { s.why = RULES.take(mut t, mut s.files, edit) }

const RULES: raktui.FileRules = raktui.FileRules { accept: "image/*, .pdf", max_size: 10000000, max_files: 5 }
```

`s.files` is a list of `raktui.FileRow`. Each has a name, a size and `at`, where `std.sys.Fs` can read it. In a browser that is a path of
the page's own: the file is in the page's memory, up to 256 MB in all, and nothing is sent anywhere.

- `raktui.takes_files(mut v) { move files => .Dropped(move files) }` makes the box just closed take files. `t.live.held` is its id while some are over it.
- `t.open_picture("donor", bytes)` shows a PNG or JPEG file as the picture `donor`: `t.picture("donor")` has it from the next frame on.
- `t.choose(id, ["csv"], false)` opens the dialog for that box. With `ui.Id.none()` the files come to `App.files`, as do those dropped
  where nothing takes them.
- `t.save("donors.csv", bytes)` asks where to put a file, and in a browser downloads it.
- `t.save_svg("donations", "donations.svg")` keeps a picture of what has the key `donations`, a chart or a card or a whole page, as an SVG file.
  It is sharp at any size and its words are words: they name their fonts and do not bring them along, so where a font is missing the nearest is
  taken, as wide as the words were; a whiteboard brings its handwriting along. The app's pictures are in it where `t.keeps_pictures` was set
  before they were handed over. The icons need `assets/icons` of RaktUI beside the looks. `raktui.svg` gives
  the text of such a file for any part of a window, and `raktui.picture` writes one when the file it is given ends in `.svg`.
- `t.print(raktui.Pages { name: "Spring", count: 4 })` prints pages, or keeps them as a PDF, which the dialog of every browser offers. The app draws
  each in `App.page(s, t, ix, v)`, as it draws its window, in a box of `width` by `height` points; `examples/deck` prints its slides so. A page in a
  browser prints itself. A window writes the pages to a file with their fonts in it and has the reader's browser open it, which then prints. They are
  made as an SVG is, so `t.keeps_pictures` holds for them too. `raktui.paper` writes that file without a window. On Blood's own toolkit
  `t.print` does nothing.
- What is only read can be taken with the pointer and copied, without a line of the app's: two presses take a word, three all that stands
  in one piece, and Shift goes on from where one began; a pull past the edge of a page that scrolls takes the page along. A finger that rests
  on a word takes it: two handles then go further, and a small bar copies. A press on a button, a link or a field is theirs as ever. What stands side by side
  is copied with a tab between, so that it falls into the cells of a sheet.
- `t.clip(text)` copies. The button of a component that shows that text says "Copied" for a moment by itself; for a button of your own,
  `t.clipped(text)` is true for as long.

On Linux the dialog is `zenity` or `kdialog`, whichever the desktop has; without either, `t.choose` does nothing. On Windows it
is the system's own.

## In a browser

The same app runs on a page. `web/records` is `examples/records` as a WebAssembly module: the page draws with one instance of it, and
a worker runs `work` in another. `raktui.page.http` sends requests as the browser does, and `raktui.page.sql` is SQLite's own build for
WebAssembly, loaded only when it is first used. It keeps the database in the site's private files, where one tab at a time can have
it open; a browser without such files keeps it in memory, and the app is told.

A request under way in the worker cannot be broken off, and one thing is done at a time. The page can do the work itself instead, and
tell the app of changes its server sends: see "With a server of its own" in [web](web.md).

`python3 web/build.py records` builds it into `.artifacts/web`, and `node web/records/check.mjs` tries it in Chromium. Its API is
`site/functions/api/orders`: made-up orders that are never stored, so an edit is accepted and then forgotten.

## Testing

`raktui.Trial` is for what an app does, `raktui.picture` for how it looks.


`raktui.Trial` runs an app with no window and no source. The test reads what was asked for and answers it when, and in what order, it
likes:

```blood
let x = trial()?
x.send(Msg.Start)
serve(mut x)
rename(mut x, " ")
assert shown(x)[0] == " "
serve(mut x)
assert shown(x)[0] == "Customer 1"
```

Run a folder's tests with `blood test examples/records`.

`raktui.picture` draws an app to a file without a window, after what someone does in it. Everything goes as in `raktui.run`: messages,
a look changed by a press, the keyboard's place.

```blood
let got = raktui.picture("orders.png", 1360.0, 880.0, move t, move app, [
    .Press { on: "New order" }
    .Type { text: "heron" }
    .Key { key: .Enter }
])
if got.why() is .Some(why) { std.sys.Stdio.eprintln(why) }
```

`Press` finds a button, a switch or a field by the name a screen reader says, so a step goes on working in another look; where nothing
has that name, the answer lists the names there are. A list that is one stop of the Tab key has one name, and its rows none: for those,
and for a drag, `Click`, `Down`, `Move` and `Up` take a point of the picture. `raktui.Did.read` makes a step of words such as
`press Save`, for a command, as in `examples/nightwatch`:

    nightwatch --shot night.png "press A line for the log" "type Heard one" "press Write"
