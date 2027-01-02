# Layouts

`examples/layouts` is one app with the five pages below. All the code here is from it.

```sh
blood build layouts.main -o .artifacts/layouts
.artifacts/layouts --page settings --look lumen --palette teal
```

## Which piece for what

| You want | Use |
| --- | --- |
| things under each other, or beside each other on one line | the toolkit's `v.col` and `v.row`, with `gap: t.gap(.Md)` |
| things beside each other that go on to another line | `flow` |
| equal columns, as many as fit | `grid` with `least`, or with `columns` for a fixed number |
| columns that are not equal | `columns`, by shares |
| fields of a form in columns | `form_columns` |
| a main part and a rail beside it, under it where it is narrow | `beside` |
| a page with a side that stays while the page scrolls | `split` |
| a bar that stays at the page's foot | `with_foot` around `form_actions` |
| a place as high as what is left of the window | `fill_page` |
| panes with lines to drag | `resizable` |
| lists at the sides of a page, each as wide as it is pulled, or shut | `side_panes` |
| a list and what is chosen in it | `split_view` |
| a readable width in the middle | `container` |
| a box with a ground, a border and corners | `plate`; `card` has a title too |
| a line between things | `separator`, `separator_tall`, `separator_label` |
| to know how wide a place is | `measured` |

Distances have names, `.Tight` to `.Xl`. `t.gap(..)` gives the points between things and `t.pad(..)` the room inside a box. A page
is a `v.col` with one gap, `.Field`, between all its parts.

## What changes in a narrow window

- `flow`, `beside` and a `grid` with `least` go by the room they have: in a narrow pane such a `grid` is one column, however wide the
  window is.
- `columns`, `form_columns` and `split` go by the window.
- A field keeps the keyboard when any of these moves it.
- `split` draws only its main part in a window of 860 points or less. Put a `split_bar` over it that opens the side in a `drawer`, or
  say `stacks: true` to have the side over the main part.
- `resizable` keeps its panes beside each other. Show one at a time where there is no room, as the workspace below does.
- `side_panes` keeps `page_least` for the page: the last panes get narrower first, and are shut where there is no room for their least.
  A pane with `below: true` then comes from below, over the page, when `.Show` asks for it. `side_fits` says whether one has its room, for a
  button to send `.Turn` or `.Show`.
- A `drawer` with `side: .Bottom` comes from below, which is where a phone has what was pressed.
- What a finger opens leaves its first field alone until that is pressed, or a phone's keyboard would be over it. The command palette does not.

`split`, `with_foot` and `fill_page` need to stand in something that scrolls: `app_shell` with `window: true`, or a `v.scroll`.

## A list with its detail

![The inbox, wide and narrow](pictures/layout-inbox.webp)

`fill_page` gives the two what is left of the window, and each scrolls by itself. In a narrow window the letter takes the place of the
list, with a button back.

```blood
raktui.fill_page(mut v, t, "letters", 420.0) { v, w, tall =>
    // With room for both, the newest letter is open until another is chosen.
    let on = raktui.SplitState { chosen: if s.mail.chosen is .None && w > letters().breaks { .Some(0) } else { s.mail.chosen }, ..s.mail.clone() }
    raktui.split_view(mut v, t, "split", letter_items(), on, raktui.SplitViewSpec { tall, ..letters() }, { move e => .Mail(move e) }) { v, move piece =>
        if piece is .Detail { letter(mut v, t, s, LETTERS[on.chosen ?? 0]) }
    }
}
```

The buttons under the letter are a `flow`.

## Settings

![Settings, wide and narrow](pictures/layout-settings.webp)

The side stays while the sections scroll past it. `reading` says which section is at the top of the page, so that its link can be
marked.

```blood
if raktui.split_narrow(mut v) { raktui.split_bar(mut v, t, "open", "Sections", 0, .Sections(true)) }
let spec = raktui.SplitSpec { side: 200.0 }
let list = raktui.split_part_id(v.scope_id(), "split", spec, .Main).child("list")
let at = raktui.reading(v, t, list, SECTIONS[..], s.section)
raktui.split(mut v, t, "split", spec) { v, part =>
    match part {
        .Side => links(mut v, t, at, spec.side)
        .Main => v.col("list", ui.Box { gap: t.gap(.Field) }) { v => for i in 0..SECTIONS.len() { section(mut v, t, s, i) } }
    }
}
```

A link scrolls to its section with `t.show`, given the section's key:

```blood
.Section(ix) => {
    s.section = ix
    s.sections = false
    t.show(SECTIONS[ix])
}
```

## A dashboard

![The overview, wide and narrow](pictures/layout-dashboard.webp)

`even` makes the chart and the rail one height, and a card with `tall: true` fills it. `least` puts the last two cards side by side
where each can have 320 points.

```blood
raktui.beside(mut v, t, "charts", raktui.BesideSpec { rail: 340.0, stack_below: 760.0, gap: .Some(.Field), even: true }) { v, part =>
    match part { .Main => by_month(mut v, t, s), .Side => today(mut v, t, s) }
}
```

```blood
raktui.grid(mut v, t, "more", raktui.GridSpec { least: 320.0, gap: .Field }, 2) { v, i => if i == 0 { places(mut v, t) } else { trips(mut v, t) } }
```

## A form

![A new drive, wide and narrow](pictures/layout-form.webp)

The bar is in sight from the start and comes to rest under the last field.

```blood
raktui.with_foot(mut v, t, "form", { v => drive_fields(mut v, t, s) }) { v =>
    raktui.form_actions(mut v, t, "acts", raktui.FormActionsSpec { sticky: true }) { v =>
        raktui.button(mut v, t, "drop", "Cancel", raktui.ButtonSpec { variant: .Ghost }, .Go("inbox"))
        raktui.button(mut v, t, "keep", "Save draft", raktui.ButtonSpec {}, .Nothing)
        raktui.button(mut v, t, "book", "Book the drive", raktui.ButtonSpec { variant: .Primary }, .Go("dashboard"))
    }
}
```

`form_section` puts a section's words beside its fields, and `form_columns` the fields in columns:

```blood
raktui.form_columns(mut v, t, "fields", raktui.FormColumnsSpec { columns }, which.len) { v, n => said(mut v, t, s, which[n]) }
```

## A workspace

![A drive, wide and narrow](pictures/layout-drive.webp)

Three panes with lines to drag, or to move with the arrow keys, in a `fill_page`. Under 640 points a `segmented_control` chooses which
one is shown. The app holds a `Panes` and gives it each `PaneAct` with `take`.

```blood
raktui.resizable(mut v, t, "panes", s.panes, raktui.PanesSpec {}, { act => .Drag(act) }) { v, i => pane(mut v, t, s, i, h) }
```

Each pane draws what is in it in a `v.scroll`, so that it scrolls by itself.

Where a page has lists at its sides that are to keep their width while the window changes, as in an explorer or an editor, `side_panes`
fits better. Each pane is a `SidePane` with its width in points. Pulled nearly shut it is shut, to icons if `shut_to` leaves room for
them, and a button does the same with `.Turn`.

```blood
raktui.side_panes(mut v, t, "page", s.panes, raktui.SidePanesSpec {}, { i, act => .Side { i, act } }, { v, i, w => pane(mut v, t, s, i, w) }) { v, w => rows(mut v, t, s, w) }
```
