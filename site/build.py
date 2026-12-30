#!/usr/bin/env python3
"""Builds the complete RaktUI.dev static site into `site/out`.

Generates the landing page, 17-guide documentation portal (`/docs/*`), looks gallery (`/looks`),
examples & starters catalog (`/examples`), changelog (`/changelog`), branded Open Graph SVG cards
(`/og/*.svg`), RSS/Atom feeds, `sitemap.xml`, `robots.txt`, and `404.html` directly from the pure
Blood `raktui.ssr` binary (`site/app`, built into `.artifacts/raktui_dev`).

When WebAssembly bundles (`web/build.py centre ask showcase`) or generated component pages
(`site/parts.py`, `site/draw.py`) are present, layers `dropinn.html`, `assistant.html`,
`bloodpanel.html`, compressed `.wasm.br` modules, `/components/`, and Cloudflare Pages headers
right alongside the Blood SSR/SSG output.
"""
import concurrent.futures, json, pathlib, shutil, subprocess, sys
import components, looks

root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'site/out'
web = root / '.artifacts/web'
bin_path = root / '.artifacts/raktui_dev'

if not bin_path.exists():
    print('Building native RaktUI.dev Blood generator (.artifacts/raktui_dev)...')
    bin_path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['blood', 'build', 'raktui_dev.main', '-o', str(bin_path)], cwd=root, check=True)

# Generate the complete RaktUI.dev site via pure Blood StaticSite SSG.
subprocess.run([str(bin_path), '--build', str(out)], cwd=root, check=True)

(out / '_headers').write_text(
    '/pictures/*\n  Cache-Control: public, max-age=86400\n'
    '/docs/pictures/*\n  Cache-Control: public, max-age=86400\n'
    '/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n'
    '/styles/*\n  Cache-Control: public, max-age=3600\n'
    '/og/*\n  Cache-Control: public, max-age=86400\n'
    '/app/assets/fonts/*.woff2\n  Cache-Control: public, max-age=31536000, immutable\n'
)

# Optional generated component reference pages when site/parts.py has run.
book = root / '.artifacts/book.json'
if book.exists() and (out / 'pictures/parts').exists():
    mark = (root / 'site/brand/raktui-white.svg').read_text().strip().replace('<svg ', '<svg height="32" role="img" ', 1)
    icon = '/brand/raktui-icon.svg'
    legacy_tpl = (root / 'site/index.src.html').read_text() if (root / 'site/index.src.html').exists() else ''
    if legacy_tpl:
        print(components.make(out, legacy_tpl, book, mark, icon), 'component pages')


def pressed(name):
    source, kept = web / f'{name}.wasm', web.parent / f'{name}.wasm.br'
    shutil.copy(source, out / 'app')
    try:
        import brotli
    except ImportError:
        return
    if not kept.exists() or kept.stat().st_mtime < source.stat().st_mtime:
        kept.write_bytes(brotli.compress(source.read_bytes(), quality=11, lgwin=24))
    shutil.copy(kept, out / 'app')


def whole(source, name, module, *turns):
    turns = (('const SIZE = 0', f'const SIZE = {(web / module).stat().st_size}'), *turns)
    text = (web / source).read_text()
    for was, now in turns:
        assert was in text, was
        text = text.replace(was, now, 1)
    text = text.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<link rel="icon" type="image/svg+xml" href="/brand/raktui-icon.svg">\n<base href="app/">', 1)
    (out / name).write_text(text)


panel, live, asks = [(web / f'{name}.wasm').exists() for name in ('showcase', 'centre', 'ask')]
if live:
    shutil.rmtree(out / 'app', ignore_errors=True)
    (out / 'app').mkdir()
    apps = ['centre', *['ask'] * asks, *['showcase'] * panel]
    with concurrent.futures.ProcessPoolExecutor(3) as at_once:
        list(at_once.map(pressed, apps))
    (out / '_routes.json').write_text(json.dumps({
        'version': 1,
        'include': ['/api/*', *(f'/app/{a}.wasm' for a in apps)],
        'exclude': [],
    }))
    for part in ('js', 'assets'):
        shutil.copytree(web / part, out / 'app' / part)
    whole('index.html', 'dropinn.html', 'centre.wasm')
    if asks:
        whole(
            'index.html', 'assistant.html', 'ask.wasm',
            ("asked.get('app') ?? 'centre'", "'ask'"),
            ('<title>Drop Inn</title>', "<title>Drop Inn's assistant, a demo</title>"),
        )
    if panel:
        whole('showcase.html', 'bloodpanel.html', 'showcase.wasm')
