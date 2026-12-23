#!/usr/bin/env python3
"""Fills site/index.src.html with what belongs to the example app: its code; and with the mark. Writes site/out, which is the whole
site. What `web/build.py centre` made goes to site/out/app, so that the app runs on the page; without it the page shows pictures."""
import base64, html, pathlib, re, shutil
from PIL import Image
root = pathlib.Path(__file__).resolve().parent.parent
app = (root / 'examples/centre/stock.blood').read_text()
at = app.index('fn flow_card(')
mark = (root / 'site/brand/raktui-white.svg').read_text().strip().replace('<svg ', '<svg height="32" role="img" ', 1)
icon = 'data:image/svg+xml;base64,' + base64.b64encode((root / 'site/brand/raktui-icon.svg').read_bytes()).decode()
page = (root / 'site/index.src.html').read_text().replace('@@MARK@@', mark).replace('@@ICON@@', icon).replace('@@ORDERS@@', str(Image.open(root / 'site/pictures/orders.webp').height)).replace('@@CODE@@', html.escape(app[at:app.index('\n}\n', at) + 2]))
web = root / '.artifacts/web'
looks = len(re.search(r'LOOKS=\[(.*?)\]', page)[1].split(','))
panel, live = [(web / f'{name}.wasm').exists() for name in ('showcase', 'centre')]
page = page.replace('@@LOOKS@@', str(looks)).replace('@@PANEL@@', 'true' if panel else 'false').replace('@@APP@@', 'true' if live else 'false')
out = root / 'site/out'
(out / 'pictures').mkdir(parents=True, exist_ok=True)
(out / 'index.html').write_text(page)
(out / '_headers').write_text('/pictures/*\n  Cache-Control: public, max-age=86400\n/app/assets/fonts/*.woff2\n  Cache-Control: public, max-age=31536000, immutable\n')
for picture in (root / 'site/pictures').glob('*.webp'): shutil.copy(picture, out / 'pictures')
shutil.copy(root / 'site/pictures/share.png', out / 'pictures')
# A page that has the window to itself stands beside the site's own, so what it names is in app/.
def whole(source, name):
    text = (web / source).read_text().replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="app/">', 1)
    (out / name).write_text(text)
if live:
    shutil.rmtree(out / 'app', ignore_errors=True)
    (out / 'app').mkdir()
    shutil.copy(web / 'centre.wasm', out / 'app')
    for part in ('js', 'assets'): shutil.copytree(web / part, out / 'app' / part)
    whole('index.html', 'dropinn.html')
    if panel:
        shutil.copy(web / 'showcase.wasm', out / 'app')
        whole('showcase.html', 'bloodpanel.html')
