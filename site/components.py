"""The page of all components and one for each, made of Bloodpanel's own stories: what a component is, how it looks, what can be
set, and the code that makes it. `site/build.py` calls `make` where `site/parts.py` has drawn them."""
import html, json, pathlib, re
from PIL import Image

HOME = 'https://raktui.dev'
esc = lambda s: html.escape(s, quote=True)
words = lambda s: re.sub(r'`([^`]+)`', r'<code>\1</code>', esc(s))

CSS = '''
header{display:flex;align-items:center;gap:8px 28px;padding-block:20px}
header>a:first-child{margin-right:auto;display:flex}header a{text-decoration:none;font-weight:500;padding-block:10px}header a:hover{text-decoration:underline}
.bar{background:var(--red);color:var(--on);padding-inline:max(5vw,16px)}.bar>*{max-width:1240px;margin-inline:auto}
main{padding:clamp(28px,4vw,56px) max(5vw,16px) clamp(56px,8vw,110px)}main>*{max-width:1240px;margin-inline:auto}
.lead{margin-top:12px;color:var(--soft);font-size:19px}
.shown{display:grid;place-items:center;border:1px solid var(--line);border-radius:10px;background:light-dark(@@DAY@@,@@NIGHT@@);overflow:hidden}
.press{display:inline-flex;align-items:center;min-height:48px;padding:0 24px;border-radius:6px;background:var(--red);color:#fff;font-weight:600;text-decoration:none}.press:hover{background:#c0162f}
footer{border-top:1px solid var(--line);padding:28px max(5vw,16px);color:var(--soft)}footer p{max-width:1240px;margin-inline:auto}
main>pre{margin-block:0}pre{padding:22px;border-radius:8px;background:#2a0710;color:#ffe9ec;overflow-x:auto;font:14px/1.6 "JetBrains Mono",ui-monospace,monospace}pre code{font:inherit}
@media(max-width:620px){header{gap:0 18px;font-size:16px}header .more{display:none}}
'''
LIST = '''
.find{display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px;margin-top:28px}
.find input{flex:0 1 380px;min-height:48px;padding:0 16px;border:1px solid var(--mark);border-radius:6px;background:none;color:inherit}
.find span{color:var(--soft)}.find span:empty{display:none}
nav.to{display:flex;flex-wrap:wrap;gap:6px;margin-top:22px}nav.to a{display:inline-flex;align-items:center;min-height:40px;padding:0 13px;border:1px solid var(--line);border-radius:6px;font-weight:500;font-size:16px;text-decoration:none}nav.to a:hover{border-color:var(--mark)}
section{scroll-margin-top:20px;margin-top:clamp(40px,5vw,64px)}
section>h2{font-size:clamp(24px,2.6vw,32px)}
ul{list-style:none;margin:20px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:28px 24px}
li a{display:grid;gap:10px;text-decoration:none}
li .shown{height:170px;padding:14px;place-items:center}li .shown.top{place-items:start center;padding-bottom:0}
li img{max-height:none}li .top img{align-self:start}
li a:hover .shown{border-color:var(--mark)}li a:hover b{text-decoration:underline}
li b{font-weight:600}li span{color:var(--soft);font-size:16px;line-height:1.4}li div+div{display:grid;gap:2px}
@media(max-width:620px){ul{grid-template-columns:1fr 1fr;gap:22px 14px}li .shown{height:112px;padding:10px}li .shown.top{padding-bottom:0}li span{display:none}nav.to{flex-wrap:nowrap;overflow-x:auto;margin-inline:-16px;padding-inline:16px;scrollbar-width:none}nav.to a{flex:none}}
'''
ONE = '''
.trail{color:var(--soft);font-size:16px}.trail a{text-decoration:none}.trail a:hover{text-decoration:underline}
main>h1{margin-inline:auto;margin-top:10px;font-size:clamp(34px,4.4vw,54px);max-width:1240px}
.shown{margin-top:32px;padding:clamp(16px,3vw,40px)}
.go{display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px;margin-top:20px;color:var(--soft)}
main>h2{margin-top:48px;margin-inline:auto;margin-bottom:16px;font-size:26px}
.wide-table{overflow-x:auto}table{border-collapse:collapse;width:100%}th,td{text-align:left;vertical-align:baseline;padding:11px 24px 11px 0;border-bottom:1px solid var(--line)}th{font-weight:600}
td:first-child,td:nth-child(2){font:15px/1.6 "JetBrains Mono",ui-monospace,monospace}td:last-child{color:var(--soft)}
.notes p+p{margin-top:12px}.notes code{font:15px/1.4 "JetBrains Mono",ui-monospace,monospace}
nav.near{display:flex;flex-wrap:wrap;justify-content:space-between;gap:16px;margin-top:56px;padding-top:20px;border-top:1px solid var(--line)}
nav.near a{text-decoration:none}nav.near a:hover b{text-decoration:underline}nav.near span{display:block;color:var(--soft);font-size:15px}nav.near a:last-child{margin-left:auto;text-align:right}
'''


def page(home, title, about, path, css, body, mark, icon, script=''):
    """A whole page in the site's own clothes: `home` is its page, for its fonts and colours."""
    fonts = home[home.index('<link rel="preconnect"'):home.index('<style>')]
    base = home[home.index('<style>') + 7:home.index('\n.band{')]
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" type="image/svg+xml" href="{icon}">
<title>{esc(title)}</title>
<meta name="description" content="{esc(about)}">
<link rel="canonical" href="{HOME}{path}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(about)}">
<meta property="og:url" content="{HOME}{path}">
<meta property="og:image" content="{HOME}/pictures/share.png">
<meta name="twitter:card" content="summary_large_image">
{fonts}<style>{base}{CSS}{css}</style>
</head>
<body>
<div class="bar"><header><a href="/" aria-label="RaktUI, the start page">{mark}</a><a href="/docs/building-blocks">Docs</a><a href="/components">Components</a><a href="/looks">Looks</a><a class="more" href="/examples">Examples</a><a class="more" href="/bloodpanel">Bloodpanel</a><a class="more" href="https://github.com/rbaljinder/RaktUI">GitHub</a></header></div>
<main>
{body}
</main>
<footer><p>The people, places and figures in the pictures are made up. Every picture is drawn by RaktUI itself.</p></footer>{script}
</body>
</html>
'''


def picture(out, story, alt, most=None, lazy=True):
    """A story by day or by night, as the reader has it, at the size it was drawn for."""
    name = story['id'].replace('/', '-')
    w, h = (n // 2 for n in Image.open(out / f'pictures/parts/{name}-light.webp').size)
    if most and w > most:
        w, h = most, round(h * most / w)
    lazy = ' loading="lazy"' if lazy else ''
    return f'<picture><source srcset="/pictures/parts/{name}-dark.webp" media="(prefers-color-scheme:dark)"><img src="/pictures/parts/{name}-light.webp" width="{w}" height="{h}"{lazy} alt="{esc(alt)}"></picture>', h


def setting(c):
    first = {'toggle': {'true': 'on', 'false': 'off'}.get(c['first'], c['first'])}.get(c['kind'], c['first'])
    number = lambda x: f'{x:g}'
    can = {'toggle': 'On or off', 'choice': ', '.join(c['options']), 'number': f"{number(c['least'])} to {number(c['most'])}", 'text': 'Any words'}[c['kind']]
    return f"<tr><td>{esc(c['name'])}</td><td>{esc(first) or '-'}</td><td>{esc(can)}</td></tr>"


def make(out, home, book, mark, icon):
    """Writes the pages into `out`; gives how many components there are."""
    stories = [s for s in json.loads(book.read_text()) if not s['bare'] and (out / f"pictures/parts/{s['id'].replace('/', '-')}-light.webp").exists()]
    sections = {}
    ground = lambda mode: '#%02x%02x%02x' % Image.open(out / f'pictures/parts/button-button-{mode}.webp').convert('RGB').getpixel((1, 1))
    global CSS
    CSS = CSS.replace('@@DAY@@', ground('light')).replace('@@NIGHT@@', ground('dark'))
    for s in stories:
        sections.setdefault(s['section'], []).append(s)
    rows = []
    for name, own in sections.items():
        cards = []
        for s in own:
            shown, tall = picture(out, s, '', most=420)
            cards.append(f'''<li><a href="/components/{s['id']}"><div class="shown{' top' if tall > 150 else ''}">{shown}</div><div><b>{esc(s['title'])}</b><span>{esc(s['about'])}</span></div></a></li>''')
        rows.append(f'<section id="{own[0]["id"].split("/")[0]}"><h2>{esc(name)}</h2><ul>{"".join(cards)}</ul></section>')
    looks = len(list((pathlib.Path(__file__).resolve().parent.parent / 'assets/themes').glob('*-light')))
    about = f'All {len(stories)} components of RaktUI for the Blood language, with a picture, the settings and the code of each.'
    body = f'''<h1>Every component</h1>
<p class="lead">{len(stories)} of them, from a button to a whole workspace, each with its settings and its code. They are drawn here in one look of {looks}. In Bloodpanel you can press them and put on the others.</p>
<p class="find"><input type="search" id="find" placeholder="Find a component" aria-label="Find a component" autocomplete="off"><span id="found" role="status"></span><a class="press" href="/bloodpanel">Open Bloodpanel</a></p>
<nav class="to" aria-label="Kinds of component">{"".join(f'<a href="#{own[0]["id"].split("/")[0]}">{esc(name)}</a>' for name, own in sections.items())}</nav>
{"".join(rows)}'''
    script = '''
<script>{const all=[...document.querySelectorAll('li')].map(e=>[e,(e.textContent+' '+e.closest('section').firstChild.textContent).toLowerCase()]),say=document.getElementById('found');
const find=q=>{const w=q.toLowerCase().split(/\\s+/).filter(Boolean);let n=0;for(const[e,t]of all)n+=!(e.hidden=!w.every(x=>t.includes(x)));for(const s of document.querySelectorAll('section'))s.hidden=!s.querySelector('li:not([hidden])');say.textContent=w.length?n?n+' found':'Nothing is called that.':''};
document.getElementById('find').addEventListener('input',e=>find(e.target.value))}</script>'''
    (out / 'components.html').write_text(page(home, 'Every component · RaktUI', about, '/components', LIST + '[hidden]{display:none!important}', body, mark, icon, script))
    for i, s in enumerate(stories):
        shown, _ = picture(out, s, f"{s['title']}, drawn by RaktUI", lazy=False)
        parts = [f'''<p class="trail"><a href="/components">Components</a> / {esc(s['section'])}</p>
<h1>{esc(s['title'])}</h1>
<p class="lead">{esc(s['about'])}</p>
<div class="shown">{shown}</div>
<p class="go"><a class="press" href="/bloodpanel#{s['id']}">Try it in Bloodpanel</a>In any look, by day or by night, with its settings to turn.</p>''']
        if s['source']:
            parts.append(f"<h2>Code</h2>\n<pre tabindex=\"0\"><code>{esc(s['source'])}</code></pre>")
        if s['controls']:
            parts.append(f'<h2>Settings</h2>\n<div class="wide-table"><table><thead><tr><th scope="col">Name</th><th scope="col">At first</th><th scope="col">Can be</th></tr></thead><tbody>{"".join(map(setting, s["controls"]))}</tbody></table></div>')
        if s['notes']:
            parts.append('<h2>Notes</h2>\n<div class="notes">' + ''.join(f'<p>{words(p.strip())}</p>' for p in s['notes'].split('\n\n') if p.strip()) + '</div>')
        near = []
        for at, word in ((i - 1, 'Before'), (i + 1, 'Next')):
            if 0 <= at < len(stories):
                near.append(f'''<a href="/components/{stories[at]['id']}"><span>{word}</span><b>{esc(stories[at]['title'])}</b></a>''')
        parts.append(f'<nav class="near" aria-label="Other components">{"".join(near)}</nav>')
        to = out / f"components/{s['id']}.html"
        to.parent.mkdir(parents=True, exist_ok=True)
        to.write_text(page(home, f"{s['title']} · RaktUI", s['about'] or f"{s['title']}, a component of RaktUI for the Blood language.", f"/components/{s['id']}", ONE, '\n'.join(parts), mark, icon))
    comp_urls = ''.join(f'<url><loc>{HOME}{p}</loc></url>\n' for p in ['/components'] + [f"/components/{s['id']}" for s in stories])
    sm_path = out / 'sitemap.xml'
    if sm_path.exists() and '</urlset>' in sm_path.read_text():
        sm_path.write_text(sm_path.read_text().replace('</urlset>', comp_urls + '</urlset>', 1))
    else:
        paths = ['/', '/looks', '/components'] + [f"/components/{s['id']}" for s in stories]
        sm_path.write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{HOME}{p}</loc></url>\n' for p in paths) + '</urlset>\n')
        (out / 'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {HOME}/sitemap.xml\n')
    return len(stories)
