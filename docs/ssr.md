# Server-Rendered HTML & Static Sites (`raktui.ssr`)

`raktui.ssr` brings RaktUI's 24-look design system and ergonomic Blood DSL to **SEO-first public websites, documentation portals, blogs, and SaaS pages** — emitting real semantic HTML5, CSS custom properties, progressive partial swaps, and optional RaktUI WASM canvas islands over Blood's `pkg/html` and `pkg/http`.

## When to use `raktui.ssr` vs. GPU RaktUI

- **Use GPU `raktui`** (native desktop or browser canvas) for dense, stateful applications: editors, node graphs, whiteboards, timelines, and studio workbenches.
- **Use `raktui.ssr`** for public/content sites and web pages that benefit from instant HTML5 first paint, search-engine indexing, Open Graph previews, browser reader mode, and minimal client payload — while sharing the exact same RaktUI `Theme` looks and `.rakt` screen markup.
- **Combine both** with `wasm_island`: serve crawlable semantic HTML inside a `<figure>`, and upgrade only the interactive canvas island to RaktUI WASM on click or scroll.

## Quick start

Run the flagship multi-page demo site (`examples/ssr_site`):

```bash
# Live Blood HTTP SSR server (partial swaps, live search, SSE, signed sessions, Markdown docs)
blood run ssr_site.main -- --port 8080

# Zero-server Static Site Generation (SSG) for Cloudflare Pages / GitHub Pages / CDN
blood run ssr_site.main -- --build ./dist --look lumen

# Scaffold standalone public-web starters outside this repo
python3 tools/start.py ../my-site --from site --look lumen
python3 tools/start.py ../my-blog --from blog --look lumen
python3 tools/start.py ../my-docs --from docs --look lumen
python3 tools/start.py ../my-shop --from storefront --look lumen
```

## Core building blocks

### 1. RaktUI `Theme` -> CSS Custom Properties

Extract colors, semantic tones, radii, shadows, and typography from any loaded `raktui.Theme` (all 24 looks × 15 palettes × light/dark) or use built-in zero-file presets:

```blood
let (light, dark) = raktui.ssr.load_look_tokens("assets", "lumen", "cobalt")?
let css = raktui.ssr.theme_css(light, dark)
```

`theme_css` emits `:root`, `@media (prefers-color-scheme: dark)`, and explicit `:root[data-mode="dark"]` variables alongside a clean, accessible, zero-dependency semantic stylesheet (`base_css()`).

### 2. Scoped Semantic HTML DSL (`HtmlUi`) & Markdown + Syntax Highlighting

Mirroring `raktui.Ui<Msg>`, `build_html` streams directly into Blood's security-hardened `html.Buffer` — every text node, attribute, URL, CSS value, and JSON-LD block is context-escaped automatically:

```blood
let body = raktui.ssr.build_html({ mut h =>
    h.main({ mut h =>
        h.hero("Blood SSR", "Semantic HTML at native speed.", "Zero SPA tax.", false, { mut h =>
            h.link_button("Components", "/components", .Primary)
            h.button("Quickstart", .Ghost, false, "button", raktui.ssr.with_dialog_open(html.Attrs.new(), "qs"))
        })
    })
})
```

For docs and blogs, `render_markdown(source)` uses Blood's `pkg/md` + `pkg/syntax` (13 languages) to emit `.rkt-prose` HTML with syntax-highlighted code blocks and an automatically extracted `toc: Vec<TocEntry>`:

```blood
let doc = raktui.ssr.render_markdown(markdown_source)
```

### 3. Progressive Hypermedia Partials, SSE & Live WASM Islands

Attach typed attributes (`with_get`, `with_post`, `with_input_get`, `with_sse`, `with_dialog_open`, `with_mode_toggle`) to ordinary `<a href>`, `<form>`, and `<input>` elements. On the server, `respond_page` or `is_partial(req)` checks `X-Rakt-Partial` (and `HX-Request`) to return either just the updated HTML fragment or the complete `<!DOCTYPE html>` shell.

For live server-pushed updates, `respond_sse_patches` wraps Blood's `http.sse_patch_elements` (`datastar-patch-elements`) to replace elements by `id` over `text/event-stream`.

For heavy interactive widgets, `wasm_island` renders crawlable semantic fallback HTML inside `<figure>` and progressively boots RaktUI's `web/js/page.js` WASM canvas on `.Click`, `.Visible` (`IntersectionObserver`), or `.Immediate` load — keeping the fallback active whenever WebAssembly isn't mounted.

### 4. Bidirectional HTML ↔ WASM Bridge (Zero Hand-Written JS)

`raktui/ssr/bridge.blood` pairs RaktUI's WASM exports (`page_told`, `page_post`, `page_dress`) with semantic HTML attributes and Blood HTTP/SSE responses so HTML and GPU WASM stay in lockstep without writing JavaScript:

- **Typed initial props (`IslandProps`)**: serialize structured state safely to JSON and deliver it to the WASM app via `app.tell("props", json)` on boot.
- **HTML → WASM (`with_island_tell`)**: attach `data-rkt-tell`, `data-rkt-topic`, and `data-rkt-payload` to any button, link, or form to call `app.tell(topic, payload)` (auto-booting or queuing until ready).
- **WASM → HTML DOM (`with_island_bind`)**: mirror any `Theme.post(topic, payload)` call directly into matching HTML badges, labels, or inputs (`data-rkt-bind="island-id:topic"`).
- **WASM → Blood server → HTML (`IslandSpec.action_url` + `parse_island_event`)**: forward `Theme.post` events to a Blood POST endpoint and swap the returned HTML fragment into `action_target`.
- **Server → HTML + WASM (`with_island_tell_header`, `with_look_header`, `respond_sse_tell`)**: push `X-Rakt-Tell`, `X-Rakt-Look`, or SSE `rakt-island-tell` frames from any Blood route straight into live WASM canvases.
- **Live theme sync (`sync_mode: true`)**: toggling dark/light mode in the HTML navbar automatically calls `app.dress({ dark })` on every mounted WASM island in the same click.
- **Nested static asset serving (`serve_static_dirs`)**: serve `web/build.py` bundles (`*.wasm`, `js/page.js`, `assets/looks/*.txt`, `assets/fonts/*`) safely behind `/wasm/*path`.

```blood
// Build the WASM island bundle once, then run the SSR server:
// python3 web/build.py dispatch
// blood run ssr_site.main -- --port 8080
```

### 5. Signed Cookie Sessions, CSRF & Security Middleware

Built directly on Blood's `http.Cookie.sign`/`verify` (keyed BLAKE3) and constant-time `std.crypto.ct_eq`:

```blood
if raktui.ssr.require_auth(req, cfg, "/login") is .Some(guard) { return guard }
if !raktui.ssr.check_csrf(req, fields, cfg.secret, scope) { return http.Response.status(403u16) }
raktui.ssr.with_security_headers(raktui.ssr.with_header(res, raktui.ssr.set_session_header(cfg, email)))
```

### 6. One `.rakt` Markup -> Desktop, WASM, and Semantic HTML

Compile the same `.rakt` declarative screen markup (`hero`, `stats`, `bars`, `table`, `form`, `callout`, `progress`, `code`, `buttons`, `lines` SVG chart, `timeline`, `kanban`) directly to semantic HTML:

```blood
let html_fragment = raktui.ssr.render_rakt_html(source)
```

### 7. SEO, Static Site Generation (`StaticSite`) & Zero-Socket Tests

`PageHead` emits canonical links, Open Graph, Twitter Cards, and Schema.org JSON-LD (`application/ld+json`). Built-in `sitemap_xml`, `robots_txt`, `rss_xml`, and `StaticSite.write_to(out_dir)` export a complete static bundle ready for any CDN.

Every route, partial swap, island bridge endpoint, SSE stream, signed session, and CSRF check can be unit-tested in-process with `http.call(...)`:

```bash
blood test raktui/ssr
blood test examples/ssr_site
```

### 8. Using `raktui.ssr` with `rbaljinder/rakt`

`raktui.ssr` is designed as the **UI, design-token, and HTML ↔ WASM island rendering layer** — independent of any specific full-stack router or database:

- **In `RaktUI` (`raktui.ssr`)**: Theme -> CSS tokens, semantic `HtmlUi` components, Markdown + syntax highlighting, `.rakt` -> HTML/SVG, `IslandProps` + `wasm_island` + `live_runtime_js`, `X-Rakt-Partial` / `X-Rakt-Tell` / `X-Rakt-Look` / `rakt-island-tell` protocol helpers, and `StaticSite`.
- **In `rakt`**: file-based / typed routing, nested layouts + loaders/actions, middleware pipelines, database/auth/caching integration, dev server / live reload, and deployment adapters — rendering `raktui.ssr` pages and islands directly into Blood `http.Response` values.

### 9. Public-Web Style Profiles & Component Kits

Layer curated typographic and surface profiles over any RaktUI look via `theme_css_with(light, dark, profile)` (`StyleProfile.Editorial`, `.Publication`, `.Studio`, `.Docs`), paired with first-class `HtmlUi` kits:

- **Storefront & Commerce**: `media_hero`, `product_card`, `drawer` (native `<dialog>` slide-over), `swatch_picker`, `quantity_stepper`, `spec_table`, `gallery`, `picture`, and `json_ld_product`. See `examples/storefront`.
- **Blog, Magazine & Publication**: `render_article` (YAML frontmatter + reading time + heading anchors + Copy buttons + GitHub admonitions + inline ` ```rakt ` HTML & ` ```mermaid ` SVG diagrams), `reading_progress`, `article_header`, `byline`, `post_card`, `tag_bar`, `newsletter_box`, `prev_next_nav`, `json_ld_article`, `og_card_svg`, `atom_xml`, and `with_etag` (`304 Not Modified`). See `examples/journal`.
- **Docs Portal, SaaS Landing & Changelog**: `docs_shell` (3-column responsive layout + scrollspy TOC), `command_search_dialog` (`Cmd+K` / `/`), `code_tabs`, `announcement_bar`, `mobile_nav_drawer`, `feature_bento`, `logo_strip`, `testimonial_card`, `faq_list` + `json_ld_faq`, `changelog_entry`, `filter_bar`, and `json_ld_breadcrumb`. See `examples/docs_portal`.


