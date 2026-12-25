#!/usr/bin/env python3
"""Draws RaktUI's mark into site/brand: the word, the R alone, and the app icon, as SVG.

The R is ours, with a drop for its eye. The letters after it are Barlow Semi Condensed Bold (SIL Open Font License),
kept as outlines, so the files need no font. Needs fontTools."""
import io, math, pathlib, sys
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

here = pathlib.Path(__file__).resolve().parent
RED = '#dc1f3a'  # blood-lang.org's
sys.path.insert(0, str(here.parent.parent / 'tools'))
import cuts
font = TTFont(io.BytesIO(cuts.Cuts().read('barlowsc_700_-_0_0_-')))
SOFT = 2.2       # how round Barlow cuts a corner, at this size
STEM = 20.5      # and how thick it draws an upright


def num(v): return f'{v:.2f}'.rstrip('0').rstrip('.')


def letters(text, height, x):
    """`text` as one path, its capitals `height` tall, from `x`; and where it ends."""
    glyphs, scale, d = font.getGlyphSet(), height / font['OS/2'].sCapHeight, ''
    for name in (font.getBestCmap()[ord(c)] for c in text):
        pen = SVGPathPen(glyphs, num)
        glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, x, height)))
        d += pen.getCommands()
        end = x + (font['hmtx'][name][1] + font['glyf'][name].xMax - font['glyf'][name].xMin) * scale
        x += font['hmtx'][name][0] * scale
    return d, end


def soft(points):
    """A closed outline through `points`, each corner rounded, or a curve where a point is an arc `(x, y, radius)`."""
    d = ''
    for i, p in enumerate(points):
        (ax, ay), (bx, by) = points[i - 1][:2], points[(i + 1) % len(points)][:2]
        x, y = p[:2]
        if len(p) == 3:
            d += f'A{num(p[2])} {num(p[2])} 0 0 1 {num(x)} {num(y)}'
            continue
        def toward(tx, ty):
            n = math.hypot(tx - x, ty - y)
            return f'{num(x + (tx - x) / n * SOFT)} {num(y + (ty - y) / n * SOFT)}'
        after = points[(i + 1) % len(points)]
        into, out = toward(ax, ay), f'{num(x)} {num(y)}' if len(after) == 3 else toward(bx, by)
        d += f'{"M" if not d else "L"}{into}' + ('' if len(after) == 3 else f'Q{num(x)} {num(y)} {out}')
        if len(after) == 3: d += f'L{num(x)} {num(y)}'
    return d + 'Z'


def drop(cx, cy, r, h):
    """A drop of radius `r` whose tip stands `h` above its centre, with the straight shoulders of Blood's."""
    a = math.asin(r / h)
    tx, ty = r * math.cos(a), -r * math.sin(a)
    ax, ay = tx * .13, -h + (ty + h) * .13
    return (f'M{num(cx - ax)} {num(cy + ay)}Q{num(cx)} {num(cy - h + (ay + h) * .2)} {num(cx + ax)} {num(cy + ay)}'
            f'L{num(cx + tx)} {num(cy + ty)}A{r} {r} 0 1 1 {num(cx - tx)} {num(cy + ty)}Z')


R = soft([(0, 0), (37, 0), (51.5, 62.6, 33), (72, 100), (47.5, 100), (31.2, 67), (STEM + 2, 67), (STEM + 2, 100), (0, 100)]) + drop(38.5, 37.5, 11.5, 24.5)
rest, end = letters('aktUI', 100, 73)

if __name__ == '__main__':
    def save(name, w, h, body, fill): (here / name).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {num(w)} {num(h)}" fill="{fill}"><title>RaktUI</title>{body}</svg>\n')
    word = f'<path fill-rule="evenodd" d="{R}"/><path d="{rest}"/>'
    whole = f'<g transform="translate(2 2)">{word}</g>'
    save('raktui.svg', end + 4, 105, whole, RED)
    save('raktui-white.svg', end + 4, 105, whole, '#fff')
    save('raktui-r.svg', 76, 104, f'<path transform="translate(2 2)" fill-rule="evenodd" d="{R}"/>', RED)
    save('raktui-icon.svg', 100, 100, f'<rect width="100" height="100" rx="22" fill="{RED}"/><path transform="translate(27.5 18.5) scale(.63)" fill-rule="evenodd" d="{R}"/>', '#fff')
