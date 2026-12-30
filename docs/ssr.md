# Server-Rendered HTML & Static Sites (`raktui.ssr`)

`raktui.ssr` brings RaktUI's 24-look design system and ergonomic Blood DSL to **SEO-first public websites, documentation portals, blogs, and SaaS pages** — emitting real semantic HTML5, CSS custom properties, progressive partial swaps, and optional RaktUI WASM canvas islands over Blood's `pkg/html` and `pkg/http`.

## When to use `raktui.ssr` vs. GPU RaktUI

- **Use GPU `raktui`** (native desktop or browser canvas) for dense, stateful applications: editors, node graphs, whiteboards, timelines, and studio workbenches.
- **Use `raktui.ssr`** for public/content sites and web pages that benefit from instant HTML5 first paint, search-engine indexing, Open Graph previews, browser reader mode, and minimal client payload — while sharing the exact same RaktUI `Theme` looks and `.rakt` screen markup.
- **Combine both** with `wasm_island`: serve crawlable semantic HTML inside a `<figure>`, and upgrade only the interactive canvas island to RaktUI WASM on click or scroll.

## Quick start

Run the flagship multi-page demo site (`examples/ssr_site`):

```bash
# Live Blood HTTP SSR server (partial swaps, live search, theme switcher, forms)
blood run ssr_site.main -- --port 8080

# Zero-server Static Site Generation (SSG) for Cloudflare Pages / GitHub Pages / CDN
blood run ssr_site.main -- --build ./dist --look lumen
```

## Core building blocks

### 1. RaktUI `Theme` -> CSS Custom Properties

Extract colors, semantic tones, radii, shadows, and typography from any loaded `raktui.Theme` (all 24 looks × 15 palettes × light/dark) or use built-in zero-file presets:

```blood
let (light, dark) = raktui.ssr.load_look_tokens("assets", "lumen", "cobalt")?
let css = raktui.ssr.theme_css(light, dark)
```

`theme_css` emits `:root`, `@media (prefers-color-scheme: dark)`, and explicit `:root[data-mode="dark"]` variables alongside a clean, accessible, zero-dependency semantic stylesheet (`base_css()`).

### 2. Scoped Semantic HTML DSL (`HtmlUi`)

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

Included semantic components: `navbar`, `hero`, `section`, `container`, `stack`, `row`, `grid`, `split`, `card`, `stat_card`, `pricing_card`, `callout`, `badge`, `table`, `code_block`, `accordion_item` (`<details>`/`<summary>`), `dialog` (`<dialog>`), `form`, `field`, `text_input`, `textarea`, `select`, `progress`, `breadcrumbs`, `toc`, `footer`, and `wasm_island`.

### 3. Progressive Hypermedia Partials (~3 KB, zero framework)

Attach typed attributes (`with_get`, `with_post`, `with_input_get`, `with_sse`, `with_dialog_open`, `with_mode_toggle`) to ordinary `<a href>`, `<form>`, and `<input>` elements. On the server, `respond_page` or `is_partial(req)` checks `X-Rakt-Partial` (and `HX-Request`) to return either just the updated HTML fragment or the complete `<!DOCTYPE html>` shell:

```blood
if raktui.ssr.is_partial(req) {
    return raktui.ssr.respond_fragment(catalog_results_fragment(q, cat))
}
raktui.ssr.respond_html(200u16, raktui.ssr.document(head, html.Css.empty(), full_page))
```

When JavaScript is disabled, every link, form, look switcher, and `<details>` disclosure continues working over standard HTTP.

### 4. One `.rakt` Markup -> Desktop, WASM, and Semantic HTML

Compile the same `.rakt` declarative screen markup (`hero`, `stats`, `bars`, `table`, `form`, `callout`, `progress`, `code`, `buttons`, `lines` SVG chart, `timeline`, `kanban`) directly to semantic HTML:

```blood
let html_fragment = raktui.ssr.render_rakt_html(source)
```

### 5. SEO & Static Site Generation (`StaticSite`)

`PageHead` emits canonical links, Open Graph, Twitter Cards, and Schema.org JSON-LD (`application/ld+json`). Built-in `sitemap_xml`, `robots_txt`, `rss_xml`, and `StaticSite.write_to(out_dir)` export a complete static bundle ready for any CDN.

### 6. Zero-socket HTTP testing

Because `raktui.ssr` sits directly on Blood's `http.App`, every route, partial swap, form submission, and XML endpoint can be unit-tested in-process with `http.call(...)` and no open sockets:

```bash
blood test raktui/ssr
blood test examples/ssr_site
```
