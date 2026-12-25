#!/usr/bin/env python3
"""Writes the letters of a board as triangles, for those that stand slanted: the toolkit draws text level only.

    python3 tools/letters.py        writes assets/letters/NAME.txt for the handwriting and for the font each look writes in

Needs `pip install fonttools mapbox_earcut skia-pathops`. A look with another font for its words wants its family and weight in FACES.

Each letter has a line: its number, how wide it is, its points,
two signs each for across and down, and its triangles, a sign each for three points and one for which of the sides lie inside. All in
thousandths of the letters' size; numbers are written with the 94 signs from `!` to `~`, and points are 1000 further on than they are.
"""
import io, os, sys
import mapbox_earcut, numpy
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cuts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FACES = {
    "hand": "rakt-hand", "barlow_500": 0, "bricolage_600": 0, "chakra_600": 0, "geist_500": 0, "inter_500": 0, "manrope_500": 0, "nunito_700": 0,
    "onest_500": 0, "plexmono_500": 0, "saira_400": 0, "sys-helvetica_400": 0, "sys-helvetica_500": 0, "sys-mono_400": 0, "sys-sans_500": 0,
}
# Latin with its accents, the signs around it, and Greek and Cyrillic where there are any.
WANTED = [*range(33, 127), *range(161, 384), *range(880, 1120), *range(0x2010, 0x2045), 0x20AC, 0x2122, *range(0x2190, 0x2194), 0x2212, 0x2248, 0x2260, 0x2264, 0x2265, 0x2713]
# How far a side may be from its curve, in thousandths.
NEAR = 4


def signs(n, long):
    out = ""
    for _ in range(long):
        out = chr(33 + n % 94) + out
        n //= 94
    assert n == 0
    return out


def rims(glyphs, name, k):
    """The outlines of a letter as points, curves cut into sides."""
    pen, out = DecomposingRecordingPen(glyphs), []
    glyphs[name].draw(pen)
    for what, at in pen.value:
        at = [None if p is None else (p[0] * k, -p[1] * k) for p in at]
        if what == "moveTo":
            out.append([at[0]])
        elif what == "lineTo":
            out[-1].append(at[0])
        elif what == "curveTo":
            a, b, c, d = out[-1][-1], *at
            n = max(2, int(numpy.ceil((max(abs(a[i] - b[i] - c[i] + d[i]) for i in (0, 1)) / 4 / NEAR) ** 0.5) * 2))
            for j in range(1, n + 1):
                t = j / n
                out[-1].append(tuple((1 - t) ** 3 * a[i] + 3 * t * (1 - t) ** 2 * b[i] + 3 * t * t * (1 - t) * c[i] + t ** 3 * d[i] for i in (0, 1)))
        elif what == "qCurveTo":
            if at[-1] is None:
                # One without a corner starts between two of its points.
                at[-1] = ((at[0][0] + at[-2][0]) / 2, (at[0][1] + at[-2][1]) / 2)
                out.append([at[-1]])
            a = out[-1][-1]
            for i, by in enumerate(at[:-1]):
                b = at[-1] if i == len(at) - 2 else ((by[0] + at[i + 1][0]) / 2, (by[1] + at[i + 1][1]) / 2)
                off = max(abs(a[0] - 2 * by[0] + b[0]), abs(a[1] - 2 * by[1] + b[1])) / 4
                n = max(1, int(numpy.ceil((off / NEAR) ** 0.5)))
                for j in range(1, n + 1):
                    t = j / n
                    out[-1].append(tuple((1 - t) ** 2 * a[c] + 2 * t * (1 - t) * by[c] + t * t * b[c] for c in (0, 1)))
                a = b
    whole = []
    for rim in out:
        rim = [(round(x), round(y)) for x, y in fewer(rim)]
        rim = [p for i, p in enumerate(rim) if p != rim[i - 1]]
        if len(rim) > 2 and area(rim) != 0:
            whole.append(rim)
    return whole


def fewer(rim):
    """Without the points that a side between two others passes by closely."""
    a, b = rim.index(min(rim)), rim.index(max(rim))
    a, b = min(a, b), max(a, b)
    if a == b:
        return rim

    def cut(some):
        (x, y), (u, v) = some[0], some[-1]
        long = ((u - x) ** 2 + (v - y) ** 2) ** 0.5
        off = [abs((p[0] - x) * (v - y) - (p[1] - y) * (u - x)) / long if long else ((p[0] - x) ** 2 + (p[1] - y) ** 2) ** 0.5 for p in some]
        i = off.index(max(off))
        return cut(some[:i + 1])[:-1] + cut(some[i:]) if off[i] > NEAR * 0.8 else [some[0], some[-1]]

    return cut(rim[a:b + 1])[:-1] + cut(rim[b:] + rim[:a + 1])[:-1]


def area(rim):
    return sum(rim[i - 1][0] * p[1] - p[0] * rim[i - 1][1] for i, p in enumerate(rim)) / 2


def holds(rim, p):
    inside = False
    for i, b in enumerate(rim):
        a = rim[i - 1]
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]:
            inside = not inside
    return inside


def letter(glyphs, name, k):
    """Its points and triangles."""
    every = rims(glyphs, name, k)
    points, threes = [], []
    # What lies in an even number of others is solid, the rest are holes in the one right around them.
    around = [[j for j, r in enumerate(every) if j != i and abs(area(r)) > abs(area(rim)) and sum(holds(r, p) for p in rim) * 2 > len(rim)] for i, rim in enumerate(every)]
    for i, rim in enumerate(every):
        if len(around[i]) % 2:
            continue
        mine = [rim, *[r for j, r in enumerate(every) if i in around[j] and len(around[j]) == len(around[i]) + 1]]
        flat = [p for r in mine for p in r]
        ends = numpy.cumsum([len(r) for r in mine]).astype(numpy.uint32)
        cut = mapbox_earcut.triangulate_float64(numpy.array(flat, dtype=numpy.float64), ends)
        sides, at = set(), 0
        for r in mine:
            sides |= {frozenset((at + j, at + (j + 1) % len(r))) for j in range(len(r))}
            at += len(r)
        whole = abs(area(rim)) - sum(abs(area(r)) for r in mine[1:])
        got = sum(abs(area([flat[n] for n in cut[t:t + 3]])) for t in range(0, len(cut), 3))
        if abs(whole - got) > whole * 0.01 + 2:
            return None
        for t in range(0, len(cut), 3):
            three = [int(n) for n in cut[t:t + 3]]
            inner = sum(1 << j for j in range(3) if frozenset((three[j], three[(j + 1) % 3])) not in sides)
            threes.append(([n + len(points) for n in three], inner))
        points += flat
    return points, threes


def main():
    out = os.path.join(ROOT, "assets/letters")
    os.makedirs(out, exist_ok=True)
    kept = cuts.Cuts()
    for name, file in FACES.items():
        have = [n for n in kept.names() if n.startswith(name + "_-_0_")]
        font = TTFont(io.BytesIO(kept.read(file or sorted(have, key=lambda n: ("_0_0_-" not in n, "_1500_-" not in n, n))[0])))
        k, chart, glyphs = 1000 / font["head"].unitsPerEm, font.getBestCmap(), None
        wanted = {c: chart[c] for c in [32, *WANTED] if c in chart}
        removeOverlaps(font, sorted(set(wanted.values())))
        glyphs = font.getGlyphSet()
        rows = []
        for c, glyph in wanted.items():
            made = letter(glyphs, glyph, k)
            if not made or any(not -1000 <= n < 7800 for p in made[0] for n in p):
                print("  left out:", hex(c))
                continue
            points, threes = made
            long = 1 if len(points) <= 94 else 2
            rows.append(f"{c} {round(font['hmtx'][glyph][0] * k)} " + "".join(signs(n + 1000, 2) for p in points for n in p) + f" {long}" + "".join("".join(signs(n, long) for n in t) + str(m) for t, m in threes))
        with open(os.path.join(out, f"{name}.txt"), "w") as f:
            f.write("\n".join(rows) + "\n")
        print(f"{name}: {len(rows)} letters, {os.path.getsize(os.path.join(out, name + '.txt')) // 1024} KB")


if __name__ == "__main__":
    main()
