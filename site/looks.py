"""The looks, and the page that shows them side by side. This is the one list of them for the site: `site/draw.py` draws them,
`site/index.src.html` offers them, and `make` writes the page. A look is left out until its tables are in assets/themes."""
import html, pathlib
from PIL import Image
from components import page

root = pathlib.Path(__file__).resolve().parent.parent
GROUPS = [
    ('loud', 'Loud and odd', 'For an app that would like to be remembered. Everything still works, and every word can still be read.'),
    ('familiar', 'Familiar', 'In the spirit of interfaces many people use every day. Drawn from scratch, and not made or endorsed by the companies named.'),
    ('everyday', 'Everyday', 'They differ in type, corners, lines and shadows, not only in colour.'),
]
# id, group, palette and mode it is shown in first, what it is
ALL = [
    ('workshop', 'everyday', 'blood', 'light', 'A plain workbench: narrow titles, small corners and a warm side.'),
    ('lumen', 'everyday', 'blood', 'light', 'Cool and clear, with soft corners and quiet shadows.'),
    ('mono', 'everyday', 'blood', 'light', 'Black lines on white, one colour, and nothing rounded.'),
    ('ledger', 'everyday', 'moss', 'light', 'A dark side, and fine ruled rows like those of a kept book.'),
    ('atelier', 'everyday', 'plum', 'light', 'Large serif titles on ivory paper.'),
    ('graphite', 'everyday', 'sky', 'dark', 'Dense and dark, for a screen that stays on all day.'),
    ('gallery', 'everyday', 'ink', 'light', 'Warm grey walls, serif titles and round buttons.'),
    ('parlor', 'everyday', 'rose', 'light', 'Warm, rounded and unhurried.'),
    ('signal', 'everyday', 'cobalt', 'light', 'Titles in teleprinter letters, and one colour that means it.'),
    ('porcelain', 'everyday', 'teal', 'light', 'A deep blue side beside a white, glazed page.'),
    ('storefront', 'everyday', 'emerald', 'light', 'Serif titles, a white page and buttons as black as print.'),
    ('vein', 'everyday', 'bone', 'dark', 'Small type and hairlines on near-black, for long hours in one tool.'),
    ('ichor', 'loud', 'blood', 'dark', 'A terminal that glows. By day it is what a teletype printed.'),
    ('brimstone', 'loud', 'brimstone', 'dark', 'Iron over a fire. The charts burn.'),
    ('plain', 'familiar', 'soot', 'light', 'Neutral greys, a near-black button and the faintest shadow. After shadcn/ui.'),
    ('meridian', 'familiar', 'dusk', 'dark', 'Cold near-black, hairlines and tight small type. After Linear.'),
    ('leaf', 'familiar', 'ribbon', 'light', 'A white page with a warm grey side and almost no borders. After Notion.'),
    ('delta', 'familiar', 'onyx', 'dark', 'Black, white and one-pixel frames. After Vercel.'),
    ('floppy', 'loud', 'desktop', 'light', 'Grey keys that press in, navy title bars and a teal desk, from when software came in a box.'),
    ('riso', 'loud', 'bubblegum', 'light', 'Two inks on cream paper, printed a little out of register. Where they meet there is a third.'),
    ('blueprint', 'loud', 'cyanotype', 'dark', 'White lines on drafting blue, with crossed corners and a faint grid.'),
    ('arcade', 'loud', 'neon', 'dark', 'Neon on deep violet, meters built of lit blocks, and figures like high scores.'),
    ('gumdrop', 'loud', 'strawberry', 'light', 'Big round letters, and buttons that go down when you press them.'),
    ('blood', 'loud', 'blood', 'dark', 'One typewriter face on near-black, and one red, stamped by hand. After the site of Blood, the language.'),
]
LOOKS = [l for l in ALL if (root / f'assets/themes/{l[0]}-light').exists()]
IDS = [l[0] for l in LOOKS]
# Those for the app on the front page: all of them would push it off a phone's screen
FRONT = [i for i in ['lumen', 'workshop', 'plain', 'meridian', 'leaf', 'graphite', 'parlor', 'vein', 'ichor', 'brimstone', 'riso', 'arcade', 'gumdrop', 'blood'] if i in IDS]
# The palettes only one look has: name, the colour of its dot, the look
OWN = [o for o in [
    ('brimstone', '#ff6a1f', 'brimstone'), ('bile', '#a6d61c', 'brimstone'), ('bone', '#d8d3cb', 'vein'),
    ('soot', '#8a8a8a', 'plain'), ('dusk', '#5e6ad2', 'meridian'), ('ribbon', '#1f7ae0', 'leaf'), ('onyx', '#111111', 'delta'),
    ('desktop', '#000080', 'floppy'), ('bubblegum', '#ff48b0', 'riso'), ('citrus', '#ff8f3a', 'riso'), ('cyanotype', '#1f4e9c', 'blueprint'), ('neon', '#ff2fd0', 'arcade'),
    ('strawberry', '#ff7ab8', 'gumdrop'), ('blueberry', '#6aa9f0', 'gumdrop'),
] if o[2] in IDS]

CSS = '''
.day{display:flex;flex-wrap:wrap;gap:6px;margin-top:24px}.day button{min-height:44px;padding:0 18px;border:1px solid var(--line);border-radius:6px;background:none;color:inherit;font:inherit;font-weight:500;cursor:pointer}.day button:hover{border-color:var(--mark)}.day button[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
section{margin-top:clamp(48px,6vw,80px)}section>h2{font-size:clamp(28px,3vw,38px)}section>.lead{margin-top:8px;font-size:18px}
ul{list-style:none;margin:32px 0 0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(36px,4vw,56px) clamp(20px,2.6vw,36px)}
li{display:grid;gap:14px;align-content:start}
li>a{display:block;border-radius:10px;overflow:hidden;border:1px solid var(--line)}li>a img{display:block;width:100%;height:auto;aspect-ratio:16/10}li>a:hover{border-color:var(--mark)}
li h3{font-size:26px}li p{margin-top:4px;color:var(--soft)}
.ways{display:flex;flex-wrap:wrap;gap:4px 20px}.ways a{display:inline-flex;align-items:center;min-height:40px;font-weight:600}
.last{margin-top:clamp(56px,7vw,96px)}.last .press{margin-top:20px}
@media(max-width:720px){ul{grid-template-columns:minmax(0,1fr)}}
'''
esc = lambda s: html.escape(s, quote=True)


def shot(look, palette, mode): return f'/pictures/window/{look}-{palette}-{mode}.webp'


def make(out, home, mark, icon):
    """Writes looks.html into `out`. Needs what site/draw.py draws."""
    rows = []
    for group, title, said in GROUPS:
        own = [l for l in LOOKS if l[1] == group]
        if not own: continue
        cards = []
        for id, _, palette, mode, what in own:
            name = id.capitalize()
            cards.append(f'''<li><a href="/dropinn?look={id}&amp;palette={palette}&amp;mode={mode}" data-look="{id}" data-palette="{palette}" data-own="{mode}"><img src="{shot(id, palette, mode)}" width="1920" height="1200" loading="lazy" alt="Drop Inn, the sample app, in {name}"></a>
<div><h3>{name}</h3><p>{esc(what)}</p></div>
<div class="ways"><a data-app href="/dropinn?look={id}&amp;palette={palette}&amp;mode={mode}">Open the app in it</a><a data-panel href="/bloodpanel#start/welcome?look={id}&amp;palette={palette}&amp;mode={mode}">See the components</a></div></li>''')
        rows.append(f'<section id="{group}"><h2>{title}</h2><p class="lead">{esc(said)}</p><ul>{"".join(cards)}</ul></section>')
    count = len(LOOKS)
    body = f'''<h1>One app, {count} looks</h1>
<p class="lead">The same screen of the same app each time. Only the look is another, and nothing in the app's own code says which. Press one to use the app in it.</p>
<div class="day" role="group" aria-label="Light or dark"><button data-mode="own" aria-pressed="true">Each at its best</button><button data-mode="light" aria-pressed="false">Light</button><button data-mode="dark" aria-pressed="false">Dark</button></div>
{"".join(rows)}
<div class="last"><h2>None of these?</h2><p class="lead">Pick a colour, a paper, corners and letters, and all of the library follows. You can take the look with you as a file.</p><a class="press" href="/bloodpanel#maker/look">Make your own</a></div>'''
    script = '''
<script>for(const b of document.querySelectorAll('.day button'))b.addEventListener('click',()=>{for(const o of document.querySelectorAll('.day button'))o.setAttribute('aria-pressed',o===b);
for(const a of document.querySelectorAll('[data-look]')){const{look,palette,own}=a.dataset,mode=b.dataset.mode==='own'?own:b.dataset.mode;a.firstChild.src=`/pictures/window/${look}-${palette}-${mode}.webp`;
for(const l of a.parentElement.querySelectorAll('a'))l.href=l.href.replace(/mode=\\w+/,`mode=${mode}`)}})</script>'''
    (out / 'looks.html').write_text(page(home, f'{count} looks · RaktUI', f'One app in {count} looks for the Blood language: our own, some in the spirit of well-known interfaces, and some that are loud and odd.', '/looks', CSS, body, mark, icon, script))
    return count
