#!/usr/bin/env python3
"""Fills site/index.src.html with what belongs to the example app: its code; and with the mark. Writes site/out, which is the whole
site. What `web/build.py centre ask` made goes to site/out/app, so that the app runs on the page; without it the page shows pictures."""
import textwrap, base64, html, json, pathlib, re, shutil
from PIL import Image
import components, looks
root = pathlib.Path(__file__).resolve().parent.parent
app = (root / 'examples/centre/stock.blood').read_text()
at = app.index('fn flow_card(')
look = root / 'looks/brimstone.blood'
# The part of the look shown on the page stands between two lines of its own.
burning = look.read_text().split('// The page shows from here.\n')[1].split('// To here.\n')[0].strip() if look.exists() else ''
mark = (root / 'site/brand/raktui-white.svg').read_text().strip().replace('<svg ', '<svg height="32" role="img" ', 1)
icon = 'data:image/svg+xml;base64,' + base64.b64encode((root / 'site/brand/raktui-icon.svg').read_bytes()).decode()
page = (root / 'site/index.src.html').read_text().replace('@@MARK@@', mark).replace('@@ICON@@', icon).replace('@@ORDERS@@', str(Image.open(root / 'site/pictures/orders.webp').height)).replace('@@BRIMSTONE@@', html.escape(burning)).replace('@@CODE@@', html.escape(app[at:app.index('\n}\n', at) + 2]))
# The guide shows the pieces of examples/visits that stand between two lines of their own.
visits = '\n'.join((root / 'examples/visits' / f'{name}.blood').read_text() for name in ('main', 'visits', 'visits_tests'))
pieces = {name: html.escape(textwrap.dedent(said).strip()) for name, said in re.findall(r'^ *// Page: (\w+)\n(.*?)^ *// Page: end$', visits, re.S | re.M)}
page = re.sub(r'@@VISITS (\w+)@@', lambda m: pieces[m[1]], page)
web = root / '.artifacts/web'
panel, live, asks = [(web / f'{name}.wasm').exists() for name in ('showcase', 'centre', 'ask')]
page = page.replace('@@LOOKS@@', str(len(looks.IDS))).replace('@@LOOKLIST@@', json.dumps(looks.IDS)).replace('@@FRONT@@', json.dumps(looks.FRONT)).replace('@@OWN@@', json.dumps(looks.OWN)).replace('@@PANEL@@', 'true' if panel else 'false').replace('@@APP@@', 'true' if live else 'false').replace('@@ASK@@', 'true' if live and asks else 'false')
out = root / 'site/out'
(out / 'pictures').mkdir(parents=True, exist_ok=True)
(out / '_headers').write_text('/pictures/*\n  Cache-Control: public, max-age=86400\n/app/assets/fonts/*.woff2\n  Cache-Control: public, max-age=31536000, immutable\n')
for picture in (root / 'site/pictures').iterdir():
    if picture.suffix in ('.webp', '.mp4', '.webm'): shutil.copy(picture, out / 'pictures')
shutil.copy(root / 'site/pictures/share.png', out / 'pictures')
# Every component has a page where site/parts.py has drawn them.
book = root / '.artifacts/book.json'
parts = book.exists() and (out / 'pictures/parts').exists()
if parts:
    print(components.make(out, page, book, mark, icon), 'component pages')
if (out / 'pictures/window').exists():
    print(looks.make(out, page, mark, icon), 'looks')
(out / 'index.html').write_text(page.replace('@@PARTS@@', '' if parts else 'hidden'))
# A page that has the window to itself stands beside the site's own, so what it names is in app/.
def whole(source, name, *turns):
    text = (web / source).read_text()
    for was, now in turns:
        assert was in text, was
        text = text.replace(was, now, 1)
    text = text.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="app/">', 1)
    (out / name).write_text(text)
if live:
    shutil.rmtree(out / 'app', ignore_errors=True)
    (out / 'app').mkdir()
    shutil.copy(web / 'centre.wasm', out / 'app')
    for part in ('js', 'assets'): shutil.copytree(web / part, out / 'app' / part)
    whole('index.html', 'dropinn.html')
    if asks:
        shutil.copy(web / 'ask.wasm', out / 'app')
        whole('index.html', 'assistant.html', ("asked.get('app') ?? 'centre'", "'ask'"), ('<title>Drop Inn</title>', "<title>Drop Inn's assistant, a demo</title>"))
    if panel:
        shutil.copy(web / 'showcase.wasm', out / 'app')
        whole('showcase.html', 'bloodpanel.html')
