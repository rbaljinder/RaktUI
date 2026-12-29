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
        u.hero_textured(92.0, raktui.TextureSpec.preset("cobalt-glass").with_scrim(0.32), 18.0) { u =>
            u.between { u =>
                u.heading("Regional Dispatch Console", .Md)
                u.actions { u =>
                    u.segmented(["Ready", "Loading", "Error"], s.mode, true) { i => .SetMode(i) }
                    u.primary("Dispatch", .Dispatch, raktui.icons.SPARKLE, s.saving)
                }
            }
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
- **Data workbench**: `u.code_editor`, `u.json_editor`, `u.json_view`, `u.tree`, `u.result_grid`.

See Bloodpanel stories `layout/dsl` and `forms/dsl` to interact with the scoped builders live.

---

## 2. Typed `Form<Msg>` Builder

`u.form` binds directly to a typed Blood draft struct, a `raktui.ValidationBag`, and a `raktui.FormStatus` (tracking dirty/touched fields, inline errors, submit busy state, and saved notices). Use compact `raktui.F` structs for concise field options:

```blood
let bag = s.draft.check() // returns raktui.ValidationBag
u.form("Book a Crew", "Typed Blood struct + Form<Msg>", s.status, bag) { f =>
    f.steps_nav(["1. Crew", "2. Cold-Chain", "3. Dispatch"], s.draft.step) { ix => .Step(ix) }
    f.row { f =>
        f.text("lead", "Crew Lead", s.draft.lead, raktui.F { req: true, ph: "Full name" }) { move v => .Lead(move v) }
        f.email("email", "Contact Email", s.draft.email, raktui.F { req: true }) { move v => .Email(move v) }
    }
    f.row { f =>
        f.select("hub", "Destination Hub", hubs, s.draft.hub, s.draft.hub_list, raktui.F { req: true }) { move p => .Hub(move p) }
        f.money("budget", "Courier Budget", s.draft.budget, "$") { move v => .Budget(move v) }
    }
    if s.draft.shift == 0 {
        f.text("code", "STAT Clearance", s.draft.code, raktui.F { req: true, hint: "Required for STAT shifts" }) { move v => .Code(move v) }
    }
    f.repeater("bags", "BLOOD BAGS", s.draft.bags.len(), "Add Blood Group", .AddBag) { f, i =>
        f.u.between { u =>
            u.badge(s.draft.bags[i].0, .Accent)
            u.ghost("Remove", .RemoveBag(i))
        }
    }
    f.submit("Book Crew", .Save, "Reset", .Reset)
}
```

Available typed field helpers: `f.text`, `f.email`, `f.phone`, `f.password`, `f.textarea`, `f.number`, `f.date`, `f.money`, `f.select`, `f.radio`, `f.check`, `f.switch_`, `f.steps_nav`, `f.wizard_actions`, `f.repeater`, `f.custom`, and `f.submit`.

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
- `raktui.screen_dsl_to_jsonl(src)` and `raktui.screen_dsl_to_blood(src)` export schema-validated `DrawnAnswer` JSONL or runnable Blood code.

From the command line:

```bash
python3 tools/rakt_dsl.py screen.rakt -o screen.blood
python3 tools/rakt_dsl.py screen.rakt --jsonl -o screen.jsonl
```
