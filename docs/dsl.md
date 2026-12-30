# Scoped UI, Form, and Screen DSL

RaktUI ships three layered DSLs that cut layout, keying, and form boilerplate by ~60–75% while preserving Blood's full static typing, exhaustive `Msg` enums, and zero-allocation GPU rendering.

| Layer | Best for | Entry points |
| --- | --- | --- |
| **Scoped `Ui<Msg>`** | Full interactive apps, dashboards, multi-screen shells, data workbenches | `raktui.screen`, `raktui.app_screen`, `u.map`, `u.remote`, `u.async_view` |
| **Typed `Form<Msg>`** | Validated forms, wizards, conditional fields, repeaters | `u.form`, `raktui.F`, `raktui.FormStatus`, `raktui.ValidationBag` |
| **Declarative `.rakt`** | Rapid prototyping, visual page builder round-trip, streaming AI screens, codegen | `raktui.screen_dsl_parse`, `tools/rakt_dsl.py`, `workspace/screen-dsl` |

For a complete runnable 3-screen app built entirely with the scoped DSL, see [`examples/dispatch`](../examples/dispatch/main.blood) (or scaffold your own with `python3 tools/start.py ../my-app --from dispatch`).

---

## 1. Scoped `Ui<Msg>` Builder

Instead of threading `(mut v, t, key)` through every call and manually managing `open_*` / `end` pairs, `raktui.screen` and `raktui.app_screen` open a scoped `Ui<Msg>` handle whose keys nest hierarchically and auto-increment per container:

```blood
fn draw_ops(s: OpsApp, t: raktui.Theme, mut v: ui.View<Msg>) {
    raktui.screen(mut v, t, "ops") { u =>
        u.header("Regional Dispatch Console", "US-West Hub · Live cold-chain & courier telemetry") { u =>
            u.segmented(["Ready", "Loading", "Error"], s.mode) { i => .SetMode(i) }
            u.primary("Dispatch", .Dispatch, raktui.icons.SPARKLE, s.saving)
        }
        u.async_view(s.orders, .Retry, "Fetching queue...") { u, rows =>
            u.kpis { u =>
                u.kpi("Active Orders", "${rows.len()}", "US-West", .Good)
                u.kpi("Cold-Chain SLA", "99.4%", "2.1 °C avg", .Info)
            }
            u.sidebar(280.0, { u =>
                u.panel { u =>
                    u.input("Filter", s.query, "Hospital...") { move q => .Query(move q) }
                    for i in 0..rows.len() {
                        u.keyed(rows[i].id) { u =>
                            u.pressable(rows[i].name, .Pick(i), s.picked == i) { u =>
                                u.subheading(rows[i].name)
                                u.muted(rows[i].eta)
                            }
                        }
                    }
                }
            }) { u =>
                u.card("Telemetry", "Live stream") { u =>
                    u.switch_("Live updates", s.live, .ToggleLive)
                    u.meter("Battery", 88.0, .Good)
                    u.raw { v =>
                        // Drop down to any raw RaktUI widget whenever you need full low-level control
                        raktui.badge(mut v, t, "b", "Native GPU", raktui.BadgeSpec { tone: .Accent, pill: true })
                    }
                }
            }
        }
    }
}
```

### Multi-Screen Apps & Typed Composition (`u.shell`, `u.map`)

Use `raktui.app_screen` + `u.shell` for full-bleed application frames, and `u.map` to compose child sub-components that own their own typed message enum (`OrdersMsg -> AppMsg`):

```blood
raktui.app_screen(mut v, t, "app") { u =>
    u.shell("RaktOps", 220.0, { u =>
        u.nav_item(raktui.icons.HOUSE, "Dashboard", s.page == .Dashboard, .Go(.Dashboard))
        u.nav_item(raktui.icons.LIST, "Orders", s.page == .Orders, .Go(.Orders), "${s.count}")
        u.nav_item(raktui.icons.USERS, "Crew", s.page == .Crew, .Go(.Crew))
    }) { u =>
        u.breadcrumbs(["RaktOps", "Orders"]) { ix => .Crumb(ix) }
        u.toast_bar(s.toast, .DismissToast, .Good)
        u.outbox_banner(s.outbox, .RetryOutbox)
        u.remote(s.orders, .Refresh, "Syncing orders...") { u, rows =>
            u.map("orders", |move m: OrdersMsg| -> Msg { .Orders(move m) }) { cu =>
                draw_orders(s.orders_ui, rows, mut cu)
            }
        }
    }
    u.drawer(s.drawer_open, "Order Details", .CloseDrawer) { u => ... }
    u.confirm(s.confirm_open, "Cancel order?", "Releases the courier.", "Cancel Order", .CloseConfirm, .DoCancel)
}
```

### Key `Ui<Msg>` Categories

- **Intent layouts**: `u.col`, `u.row`, `u.between`, `u.actions`, `u.center`, `u.scroll`, `u.sidebar`, `u.split`, `u.grid`, `u.flow`, `u.panel`, `u.card`, `u.keyed`, `u.raw`.
- **Navigation & overlays**: `u.shell`, `u.nav_item`, `u.breadcrumbs`, `u.segmented` (with `frosted: true` for textured heroes), `u.tabs`, `u.dialog`, `u.drawer`, `u.confirm`, `u.toast_bar`.
- **Async data & state**: `u.async_view` (`raktui.AsyncData<T>`), `u.remote` (`raktui.Remote<T>`), `u.outbox_banner` (`raktui.Outbox<T>`), `u.banner_error`, `u.skeleton_panel`, `u.empty`.
- **Tables, charts & content**: `u.table`, `u.table_select`, `u.filter_bar`, `u.search`, `u.chip`, `u.avatar`, `u.bar_chart`, `u.sparkline`, `u.markdown`, `u.kpis`, `u.kpi`, `u.meter`, `u.kv`, `u.code`, `u.callout`.
- **Data & studio workbench**: `u.code_editor`, `u.json_editor`, `u.json_view`, `u.tree`, `u.result_grid`, `u.data_table`, `u.command_palette`, `u.dock`, `u.node_graph`, `u.kanban`, `u.timeline`, `u.property_grid`, `u.tree_table`, `u.log_stream`.

See Bloodpanel stories `layout/dsl`, `workspace/studio-dsl`, and `forms/dsl` to interact with the scoped builders live.

---

## 2. Typed `Form<Msg>` & Two-Way Data Binding

`u.form` pairs with `raktui.FormChecks`, `raktui.FormStatus` (tracking dirty/touched fields, inline errors, submit busy state, and saved notices), and fluent `raktui.F` shorthands (`F.req("Full name")`, `F.ph(...)`, `F.hint(...)`, `F.rows(4)`, `.with_symbol("$")`, `.with_range("1", "12")`).

To avoid writing a `Msg` variant and `on()` match arm per field, RaktUI provides **three pure-TEA two-way binding modes** (`raktui/bind.blood`) — all 100% unidirectional (`draw -> Msg -> on`) and undo-friendly:

### A. Zero-`impl` Enum-Keyed Binding (Recommended for most forms)

Define a tiny `@derive(Copy, Show)` field enum and bind straight to `raktui.FormValues` — **compile-time checked keys, zero `impl` block, zero per-field callbacks, and 1 line in `on()`**:

```blood
@derive(Copy, Show)
enum CrewField { Lead, Email, Hub, Budget, Urgent, Notes }

// Standalone form using built-in `FormMsg<ValueEdit>` (zero wrapper closure):
u.form_values_of_msg<CrewField>(raktui.FormSpec { title: "Book a Crew" }, s.vals, checks, s.status) { b =>
    b.columns { b =>
        b.text(.Lead, "Crew Lead", raktui.F.req("Ada Lovelace"))
        b.email(.Email, "Email", raktui.F.req("ada@mercy.org"))
    }
    b.columns { b =>
        b.select(.Hub, "Destination Hub", ["US-West", "US-Central", "US-East"], raktui.F.req())
        b.money(.Budget, "Courier Budget", raktui.F.ph("1250").with_symbol("$"))
    }
    b.switch_(.Urgent, "Notify on arrival")
    b.textarea(.Notes, "Shift notes", raktui.F.rows(3))
}

// In `App.on` — one line handles every bound field and marks FormStatus touched/dirty:
.Edit(ev) => s.vals.apply(ev, mut s.status)
```

Inside a larger app with its own `Msg` enum, use `u.form_values_of(spec, s.vals, checks, s.status, .Save, .Reset, { move ev => .CrewEdit(move ev) })` (or `f.values_of<Msg, CrewField>` inside `u.form` when mixing with `f.repeater`), and validate with `checks.req_of(CrewField.Lead, s.vals.text_of(CrewField.Lead), "...")`.

### B. Schema-Free String-Keyed Binding (`u.form_values` / `u.values`)

Zero structs and zero field enums — ideal for dynamic forms, filter bars, and prototypes:

```blood
u.values(s.filters, { move ev => .Filter(move ev) }) { b =>
    b.filter_bar { b =>
        b.search("q", "Filter orders...")
        b.segmented("tab", ["All", "Active", "Done"])
        b.chip("stat", "STAT Only")
    }
}

u.form_values(raktui.FormSpec { title: "Quick Intake" }, s.vals, checks, s.status, .Save, .Reset, { move ev => .Val(move ev) }) { b =>
    b.columns { b =>
        b.text("lead", "Crew Lead", raktui.F.req())
        b.email("email", "Email", raktui.F.req())
    }
    b.switch_("urgent", "Priority route")
}

// In `App.on`:
.Filter(ev) => s.filters.take(ev)
.Val(ev) => s.vals.apply(ev, mut s.status)
```

### C. Direct Domain Struct Binding (`BindModel<K>` + `u.form_bind` / `u.bind`)

For large or reused domain structs, implement `raktui.BindModel<K>` once (`field_key` auto-derives from `@derive(Show)` on `K`, and every control getter/setter has a default so you only implement the types you use):

```blood
enum Msg { Edit(raktui.FieldEdit<CrewField>), Save, Reset }

u.form_bind(raktui.FormSpec { title: "Crew Draft" }, s.draft, checks, s.status, .Save, .Reset, { move e => .Edit(move e) }) { b =>
    b.columns { b =>
        b.text(.Lead, "Crew Lead", raktui.F.req("Full name"))
        b.email(.Email, "Email", raktui.F.req())
    }
    b.switch_(.Urgent, "Notify lead")
}

// In `App.on`:
.Edit(e) => e.apply(mut s.draft, mut s.status)
```

Available bound & typed form helpers: `columns` / `row`, `section`, `text`, `email`, `phone`, `masked`, `date`, `money`, `number`, `password`, `textarea`, `select`, `radio`, `check`, `switch_`, `steps_nav`, plus `f.wizard_actions`, `f.repeater`, and `f.custom` on `Form<Msg>`.

---

## 3. Declarative `.rakt` Screen Markup & Codegen

For rapid screen prototyping, lossless Visual Page Builder round-trips (`workspace/page-builder` & `workspace/screen-dsl`), and AI-generated screens, `.rakt` provides concise indentation-based screen markup:

```text
screen "Regional Dispatch"
  hero cobalt-glass "Regional Dispatch" note="US-West live inventory"
  stats
    metric "Active Orders" "4"
    metric "Cold-Chain SLA" "99.4%"
    metric "Avg ETA" "19 min"
  bars info "Units by Blood Group"
    bar "O-" 48
    bar "O+" 72
    bar "A+" 64
  table "Active Orders" columns="Hospital,Group,Units,ETA"
    row "Mercy General" "O- Negative" "12" "14 min"
    row "Harbor Clinic" "A+ Positive" "8" "22 min"
  form "Quick Dispatch" submit="Send Courier"
    field "Hospital" text*
    field "Dispatcher Email" email*
    field "Delivery Date" date
  callout good "All Bays Nominal" "Average container temp 2.1 °C."
  progress info "Shift Goal" 80/100
  buttons primary="Promote" secondary="Hold"
```

### Runtime Parsing & Standalone CLI Compilation

In Blood:
- `raktui.screen_dsl_parse(src)` parses `.rakt` into a `PageBuilderState` with line-numbered diagnostics.
- `page.to_rakt()` / `PageBuilderState.from_rakt(src)` round-trips losslessly with the visual Page Builder.
- `raktui.screen_dsl_to_jsonl(src)`, `raktui.screen_dsl_to_blood(src)`, and `raktui.ssr.render_rakt_html(src)` export schema-validated `DrawnAnswer` JSONL, runnable Scoped Blood, or semantic HTML5 + SVG.

From the command line:

```bash
python3 tools/rakt_dsl.py screen.rakt -o screen.blood
python3 tools/rakt_dsl.py screen.rakt --jsonl -o screen.jsonl
python3 tools/rakt_dsl.py screen.rakt --html -o screen.frag.html
python3 tools/rakt_dsl.py screen.rakt --page -o preview.html
```

