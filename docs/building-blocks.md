# Building your own component

The library's components have a look. Its behaviours, in `raktui/behaviors/`, have none: each does the work of one kind of
component, with the pointer, the keyboard and what assistive technology is told, and leaves all the drawing to you. Whatever can
be dragged can be done with the keys.

Four things make one, with the same names in every behaviour. For `sortable`, a list put in order by hand:

| | |
| --- | --- |
| `SortableState` | what the app keeps, besides its own list |
| `SortableState.take(ev)` | follows an event and answers what it asks of the app, a `SortableChange` |
| `sortable_group(v, live, key, name, members, state, spec)` | the list as it is to be drawn now, `g`: its `order`, and `g.stance(id)` for how a member stands |
| `sortable(mut v, live, g, box, send) { v => ... }` | the box that hears for the list; inside, `sortable_item(mut v, g, id, box) { v, it => ... }` round each member you draw |

`it` answers `over()`, `focused()`, `carried()`, `shut()`, `picked()` and `open()`; for a list of `transfer` also `takes()`, and for
a day `outside()`, one of the month beside. `it.state()` is the same as one of the theme's states, for `t.part_in`. `live` is
`t.live`.

## A playlist

From `examples/blocks/playlist.blood`. The rows, their colours and the gap are the app's own; `t` only lends its tokens.

```blood
pub fn playlist<Msg>(mut v: ui.View<Msg>, t: raktui.Theme, key: str, tracks: Vec<Track>, playing: u64, state: raktui.SortableState, send: |move raktui.SortableEvent| -> Msg) {
    let members: Vec<raktui.Member> = [raktui.Member { id: x.id, name: x.title.clone() } for x in tracks]
    let g = raktui.sortable_group(v, t.live, key, "Playlist", members, state, raktui.SortableSpec {})
    raktui.sortable(mut v, t.live, g, ui.Box { h: .Hug }, { move ev => send(move ev) }) { v =>
        v.col("rows", ui.Box { h: .Hug, gap: 4.0 }) { v =>
            for i in 0..g.order.len() {
                let id = g.order[i]
                raktui.sortable_item(mut v, g, id, ui.Box { h: .Fixed { pt: ROW } }) { v, it =>
                    // The place it would be put down in, while the pointer has the row itself.
                    if it.carried() && g.lifted() is .Some(_) { gap(mut v, t) } else { row(mut v, t, track(tracks, id), i + 1, id == playing, it) }
                }
            }
        }
        if g.lifted() is .Some((id, hand)) {
            raktui.afloat(mut v, t.live, hand) { v => row(mut v, t, track(tracks, id), 0, id == playing, g.stance(id)) }
        }
    }
}
```

The app keeps the state and does what is asked:

```blood
.List { ev } => match s.list.take(ev.clone()) {
    .Some(.Moved { from, to, .. }) => raktui.moved(mut s.tracks, from, to)
    .Some(.Pressed { id }) => { s.playing = id }
    .None => {}
}
```

A change is a question. To refuse one, do nothing: the list is drawn from what the app has. To do something else, do that. `take`
needs no window, so what your component does can be tested as a plain function.

`examples/blocks/planner.blood` is a crew's day made the same way from `spans`, with its own ground, hours and closed times.

    blood build blocks.main -o .artifacts/blocks
    .artifacts/blocks

## The behaviours

All of one is a single stop of the Tab key. Every event type also has `At` (the keys go to one) or `Over` (the pointer does), or
both, which `take` only keeps.

| | For | Changes | Keys |
| --- | --- | --- | --- |
| `sortable` | a list, a row or a grid put in order, by the member or by a `sortable_handle` | `Moved`, `Pressed` | arrows, Home, End, letters; Space takes up and puts down, arrows move, Escape puts back; Enter presses |
| `transfer` | cards that go from list to list | `Moved`, `Pressed` | the same; Left and Right go to another list |
| `spans` | shifts and bars on tracks along a line, moved and lengthened | `Moved`, `Pressed` | arrows; Space takes up and puts down, arrows move, Shift+arrows move the end, Escape puts back; Alt+arrow is one step at once |
| `widths` | columns made wider by their edges | `Sized` | Left and Right; Alt with them sizes, with Shift by five steps; Alt+Backspace gives its own width back |
| `scrub` | a place on a track: a chart's crosshair, or with `hold` a slider | `Read`, `Pressed` | arrows, Page Up, Page Down, Home, End; Escape stops reading |
| `days` | a month's grid | `Turned`, `Pressed` | arrows, Home and End of the week, Page Up and Page Down for the month; Enter or Space |
| `pick` | a list with a pane beside it, to go into and back | `Picked`, `Left` | arrows, letters; Enter goes into the pane, Escape comes back |
| `editable` | values edited where they stand | `Kept` | arrows; Enter, F2, Space or typing starts; Enter keeps, Tab keeps and goes on, Escape puts back |
| `turns` | one of several at a time: a carousel, steps, a queue | `Reached`, `Finished`, `Pressed` | Left, Right, Home, End; Enter |
| `rove` | anything the arrows go round in: a toolbar, tabs, a menu | `Reached`, `Pressed` | arrows, Home, End, letters; Enter or Space |
| `popup` | a panel that something opens | `Opened`, `Closed` | Down, Enter or Space opens; Escape closes, as does a press outside |

Each is drawn inside its own box, with these:

| | Round each part | And |
| --- | --- | --- |
| `sortable` | `sortable_item` | `sortable_handle`, `g.order`, `g.lifted()` |
| `transfer` | `transfer_list`, in it `transfer_item` | `transfer_handle`, `g.order(list)`, `g.lifted()` |
| `spans` | `spans_track`, in it `spans_item`, or `spans_part` in a box of your own | `g.order(track)`, `g.span(id)`, `g.along(x)`, `g.size(id)` |
| `widths` | `widths_item`, a column's head and its edge | `g.width(id)`, `g.widths` |
| `scrub` | nothing: draw what you like | `g.at`, `g.share`, `g.focused` |
| `days` | `days_item` | `g.month`, `g.weeks`, `g.month_said()`, `g.turn(by)` |
| `pick` | `pick_item`, and `pick_pane` beside them | `g.order` |
| `editable` | `editable_item`, in the open one `editable_field` | `g.order` |
| `turns` | nothing: draw the one at `g.at` | `g.place`, `g.go(by)`, `g.finish()` |
| `rove` | `rove_item` | `g.order` |
| `popup` | `popup` round what opens it, then `popup_panel` | |

`raktui.afloat` draws what the pointer has taken up, over the page, and `raktui.moved` puts a list in its new order.

`pick` and `editable` move the keyboard between boxes: after `take`, call `t.live.aim(state.goal)`. An `editable` value that will
not do is given back with `state.refuse()`, which leaves its field open.

## A card with a foot

`raktui.card_frame` is a card for you to fill. With `flush` it has no room of its own, for parts that reach its edges:

```blood
let day = raktui.CardSpec { title: "Market day", said: "Town hall" }
raktui.card_frame(mut v, t, "day", raktui.CardSpec { flush: true }) { v =>
    raktui.card_top(mut v, t, day) { _ => }
    raktui.card_body(mut v, t, false) { v => raktui.prose(mut v, "words", t.part(raktui.parts.layout.CARD_MADE_BODY), "Ours from eight until six.") }
    raktui.card_foot(mut v, t) { v => raktui.button(mut v, t, "open", "Open", raktui.ButtonSpec {}, .Open) }
}
```

## To know

- A component takes its lists as `Vec`, which it only reads, so `[raktui.Fact { .. } for x in rows]` can be written where it is needed; a list
  given a name first wants its type, `let tabs: Vec<raktui.Tab> = [..]`. Two take a slice, `draft_wizard` and `reading`.
- What a component tells you is lent where it is a small value, `{ ev => .. }`, and handed over where it holds text or a list, `{ move ev => .. }`.

- Lift nothing out of `body`: `it` and `g` are for drawing now.
- The parts find one another by where they were last drawn. A stretch of `spans` stands by its track's size, so it comes with the
  second frame, which `raktui.run` draws at once.
- Give an empty `transfer_list` a size, or nothing can be dropped on it.
- A button inside a member is a stop of the Tab key like any other. `v.tab_skip()` right after it leaves it to the pointer.
- A list that scrolls does not yet follow what is dragged past its end.
