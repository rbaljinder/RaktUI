#!/usr/bin/env python3
"""Draws the stickers of a whiteboard, and writes them down as triangles in raktui/easel/stickers.blood.

    python3 tools/stickers.py              writes the file
    python3 tools/stickers.py --check      whether it is as it should be
    python3 tools/stickers.py --svg FILE   all of them on one sheet, to look at

Needs `pip install fonttools mapbox_earcut skia-pathops`. Each is drawn in a square of 100 with y downwards: a list of paths as SVG writes them, each
with what it is filled with, or the stroke it is drawn with. The white rim around all of it is worked out here.
"""
import os, sys
import mapbox_earcut, numpy, pathops
from fontTools.svgLib.path import parse_path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import letters

letters.NEAR = 1

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "raktui/easel/stickers.blood")

INK, WHITE, RED, DEEP, BLUSH, GOLD, AMBER, GREEN, BLUE, SKY, BROWN, CREAM, VIOLET, PALE = (
    "2b1614", "ffffff", "dc1f3a", "a81229", "ff8f94", "ffc93c", "f58a1f", "2f9e58", "2f6fd6", "a9d8f5", "8a5232", "f6e3c5", "8a4fc4", "eadcf7")

BODY = "M50 10 C58 26 80 42 80 63 C80 81 67 91 50 91 C33 91 20 81 20 63 C20 42 42 26 50 10 Z"
HEART = "M50 86 C26 68 12 54 12 36 C12 22 22 14 33 14 C41 14 47 18 50 25 C53 18 59 14 67 14 C78 14 88 22 88 36 C88 54 74 68 50 86 Z"


def ring(x, y, r, s=None):
    s, k = s or r, 0.5523
    return (f"M{x - r} {y} C{x - r} {y - s * k} {x - r * k} {y - s} {x} {y - s} C{x + r * k} {y - s} {x + r} {y - s * k} {x + r} {y} "
            f"C{x + r} {y + s * k} {x + r * k} {y + s} {x} {y + s} C{x - r * k} {y + s} {x - r} {y + s * k} {x - r} {y} Z")


def eyes(y, apart=13, r=4.2):
    return [(ring(50 - apart, y, r, r * 1.25), INK, 0), (ring(50 + apart, y, r, r * 1.25), INK, 0), (ring(50 - apart + 1.4, y - 1.8, 1.5), WHITE, 0), (ring(50 + apart + 1.4, y - 1.8, 1.5), WHITE, 0)]


def star(x, y, far, near, n=5, turn=0.0):
    from math import cos, pi, sin
    at = [(x + (far if i % 2 == 0 else near) * sin(pi * i / n + turn), y - (far if i % 2 == 0 else near) * cos(pi * i / n + turn)) for i in range(2 * n)]
    return "M" + " L".join(f"{a:.1f} {b:.1f}" for a, b in at) + " Z"


# A path, its colour, and how thick it is drawn, or 0 for one that is filled. `lined` is one that is filled and has the dark line around it.
def lined(path, fill, thick=4.5):
    return [(path, INK, -thick), (path, fill, 0)]


SHINE = "M31 60 C31 50 36 43 41 37"
STICKERS = {
    "drop": ("Happy drop", [*lined(BODY, RED), (SHINE, BLUSH, 4.5), *eyes(62), (ring(27.5, 71, 4, 2.6), BLUSH, 0), (ring(72.5, 71, 4, 2.6), BLUSH, 0),
        ("M42 70 C44 79 56 79 58 70 Z", INK, 0), ("M46 75.4 C48 73.6 52 73.6 54 75.4 C52 77.2 48 77.2 46 75.4 Z", BLUSH, 0)]),
    "sleepy": ("Sleepy drop", [*lined("M46 20 C54 35 74 48 74 67 C74 83 62 92 46 92 C30 92 18 83 18 67 C18 48 38 35 46 20 Z", RED), ("M28 64 C28 55 33 48 38 43", BLUSH, 4.5),
        ("M29 67 C32 71 37 71 40 67", INK, 3.4), ("M52 67 C55 71 60 71 63 67", INK, 3.4), (ring(46, 79, 3.4, 4), INK, 0),
        ("M71 27 L82 27 L71 39 L82 39", INK, 4.4), ("M85 7 L93 7 L85 16 L93 16", INK, 3.8)]),
    "love": ("Heart", [*lined(HEART, RED), ("M23 37 C22 30 26 25 32 24", BLUSH, 5.5)]),
    "yes": ("Yes", [*lined(ring(50, 50, 38), GREEN), ("M32 52 L45 65 L69 37", WHITE, 10)]),
    "no": ("No", [*lined(ring(50, 50, 38), RED), ("M36 36 L64 64 M64 36 L36 64", WHITE, 10)]),
    "star": ("Star", [*lined(star(50, 53, 43, 21), GOLD, 5.5), (ring(42, 53, 3, 4), INK, 0), (ring(58, 53, 3, 4), INK, 0), ("M44 62 C47 66 53 66 56 62", INK, 3)]),
    "question": ("Question", [*lined("M50 12 C74 12 90 26 90 45 C90 64 74 78 50 78 C46 78 42 77.6 38 76.8 L20 90 L23 70 C14 64 10 55 10 45 C10 26 26 12 50 12 Z", VIOLET),
        ("M39 36 C39 28 44 25 50 25 C57 25 62 29 62 35 C62 43 50 43 50 53", WHITE, 7.5), (ring(50, 64.5, 4.6), WHITE, 0)]),
    "alert": ("Careful", [*lined("M50 13 C54 13 56 15 58 18 L89 74 C92 80 89 86 82 86 L18 86 C11 86 8 80 11 74 L42 18 C44 15 46 13 50 13 Z", GOLD), ("M50 36 L50 58", INK, 8.5), (ring(50, 72.5, 5), INK, 0)]),
    "idea": ("Idea", [("M50 3 L50 10 M15 17 L20 22 M85 17 L80 22 M5 48 L12 48 M95 48 L88 48", INK, 4.4),
        *lined("M50 17 C66 17 77 29 77 43 C77 55 69 60 65 69 L35 69 C31 60 23 55 23 43 C23 29 34 17 50 17 Z", GOLD),
        *lined("M37 69 L63 69 L63 80 C63 87 57 91 50 91 C43 91 37 87 37 80 Z", "d9cfc4"), ("M38 78 L62 78", INK, 3), ("M42 67 L42 52 L50 58 L58 52 L58 67", AMBER, 3.6), ("M32 42 C32 34 37 28 43 26", WHITE, 4.5)]),
    "fire": ("Fire", [*lined("M53 6 C56 22 82 34 82 62 C82 80 68 92 50 92 C32 92 18 80 18 62 C18 48 27 41 30 29 C36 32 39 37 40 43 C47 34 53 22 53 6 Z", AMBER),
        ("M51 40 C54 51 68 56 68 70 C68 80 60 86 50 86 C40 86 32 80 32 70 C32 62 38 59 40 52 C44 54 46 57 46 60 C49 55 51 48 51 40 Z", GOLD, 0),
        (ring(43, 71, 3, 4), INK, 0), (ring(57, 71, 3, 4), INK, 0), ("M46 79 C48 81 52 81 54 79", INK, 2.6)]),
    "coffee": ("Coffee", [("M36 24 C31 18 41 14 36 7 M52 24 C47 18 57 14 52 7", INK, 4), ("M70 45 C90 40 92 68 69 68", INK, 14), ("M70 45 C90 40 92 68 69 68", CREAM, 6),
        *lined("M16 33 L72 33 L70 74 C69 83 63 88 55 88 L33 88 C25 88 19 83 18 74 Z", CREAM), *lined(ring(44, 34, 28, 6.5), BROWN), ("M44 78 C36 72 32 68 32 62 C32 57 36 55 39 55 C41.500 55 43 56 44 59 C45 56 46.500 55 49 55 C52 55 56 57 56 62 C56 68 52 72 44 78 Z", RED, 0)]),
    "biscuit": ("Biscuit", [*lined("M50 11 C54 11 57 11.600 60 12.400 C59 19 63 24 69 24 C69 31 75 36 82 34 C86 38 89 44 89 50 C89 72 72 89 50 89 C28 89 11 72 11 50 C11 28 28 11 50 11 Z", "d9974f"),
        ("M22 44 C24 34 30 27 38 24", "f0bf83", 4.5), (ring(37, 42, 6), BROWN, 0), (ring(58, 38, 4.5), BROWN, 0), (ring(62, 60, 7), BROWN, 0), (ring(40, 66, 5.5), BROWN, 0), (ring(24, 58, 3.6), BROWN, 0), (ring(55, 78, 3.6), BROWN, 0), (ring(77, 50, 3.6), BROWN, 0)]),
    "plaster": ("Plaster", [*lined("M65.500 14.500 C71 9 79 9 84.500 14.500 L85.500 15.500 C91 21 91 29 85.500 34.500 L34.500 85.500 C29 91 21 91 15.500 85.500 L14.500 84.500 C9 79 9 71 14.500 65.500 Z", "efb98d"),
        ("M37.500 42.500 L57.500 62.500 L62.500 57.500 L42.500 37.500 Z", CREAM, 5), ("M37.500 42.500 L57.500 62.500 L62.500 57.500 L42.500 37.500 Z", CREAM, 0), ("M50 57.500 C43.500 53 41.500 49.500 43 46.500 C44.500 44 48 44.500 50 47.500 C52 44.500 55.500 44 57 46.500 C58.500 49.500 56.500 53 50 57.500 Z", RED, 0),
        *[(ring(x, y, 1.900), BROWN, 0) for x, y in [(73, 19), (81, 27), (71, 29), (19, 73), (27, 81), (29, 71)]]]),
    "party": ("Hooray", [*lined("M12 90 L34 36 C46 40 60 54 65 67 Z", VIOLET), ("M27.500 53 L49 74 M20 71 L32 82", GOLD, 5.5), *lined("M34 36 C31 42 57 71 65 67 C70 62 41 31 34 36 Z", PALE),
        ("M52 38 C48 26 60 24 56 11", RED, 5), ("M62 50 C72 42 78 54 91 46", BLUE, 5), (star(77, 22, 10, 4.6, turn=0.3), GOLD, 0), (ring(35, 18, 4.5), GREEN, 0), (ring(83, 68, 4.5), AMBER, 0), (ring(68, 33, 3.6), RED, 0), (ring(20, 30, 3.4), BLUE, 0)]),
    "eyes": ("Eyes", [*lined(ring(30, 50, 20, 28), WHITE), *lined(ring(70, 50, 20, 28), WHITE), (ring(37, 55, 9, 12), INK, 0), (ring(77, 55, 9, 12), INK, 0), (ring(40, 50, 3, 3.800), WHITE, 0), (ring(80, 50, 3, 3.800), WHITE, 0)]),
    "bug": ("Bug", [("M24 40 L10 32 M22 58 L7 58 M26 74 L13 84 M76 40 L90 32 M78 58 L93 58 M74 74 L87 84 M41 20 C40 12 36 9 31 9 M59 20 C60 12 64 9 69 9", INK, 4.6),
        *lined("M50 16 C61 16 68 23 68 33 L32 33 C32 23 39 16 50 16 Z", INK, 3), *lined("M50 30 C70 30 80 43 80 60 C80 79 67 91 50 91 C33 91 20 79 20 60 C20 43 30 30 50 30 Z", RED), ("M50 31 L50 90", INK, 4),
        (ring(35, 49, 5.5), INK, 0), (ring(65, 49, 5.5), INK, 0), (ring(34, 69, 5.5), INK, 0), (ring(66, 69, 5.5), INK, 0), (ring(43, 25, 2.600), WHITE, 0), (ring(57, 25, 2.600), WHITE, 0)]),
}
# How thick the white rim is.
RIM = 5.0


def path(said, thick):
    p = pathops.Path()
    parse_path(said, p.getPen(glyphSet=None))
    if thick:
        line = pathops.Path(p)
        line.stroke(abs(thick) if thick > 0 else 2 * -thick, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
        line.convertConicsToQuads(0.02)
        # The line around what is filled lies outside it, and under it.
        p = line if thick > 0 else pathops.op(line, p, pathops.PathOp.UNION)
    p.convertConicsToQuads(0.02)
    p.simplify(fix_winding=True, keep_starting_points=False)
    return p


class One:
    """What `letters.letter` asks of a glyph."""
    def __init__(self, p): self.p = p
    def draw(self, pen): self.p.draw(pen)


def layers(name):
    made = [(path(said, thick), hue) for said, hue, thick in STICKERS[name][1]]
    all_of = pathops.Path()
    pathops.union([p for p, _ in made], all_of.getPen(glyphSet=None))
    rim = pathops.Path(all_of)
    rim.stroke(2 * RIM, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    rim.convertConicsToQuads(0.02)
    rim = pathops.op(rim, all_of, pathops.PathOp.UNION)
    rim.convertConicsToQuads(0.02)
    rim.simplify(fix_winding=True, keep_starting_points=False)
    # What is left open within the rim is white too.
    solid = pathops.Path()
    for c in rim.contours:
        if abs(c.area) == max(abs(d.area) for d in rim.contours) or not any(holds(d, c) for d in rim.contours if d is not c):
            c.draw(solid.getPen(glyphSet=None))
    return [(solid, WHITE), *made]


def holds(outer, inner):
    a, b = outer.bounds, inner.bounds
    return a[0] <= b[0] and a[1] <= b[1] and a[2] >= b[2] and a[3] >= b[3] and abs(outer.area) > abs(inner.area)


def sheet(to):
    names, out = list(STICKERS), []
    for i, name in enumerate(names):
        body = ""
        for p, hue in layers(name):
            pen_said = svg(p)
            body += f'<path d="{pen_said}" fill="#{hue}" fill-rule="nonzero"/>'
        out.append(f'<g transform="translate({20 + i % 8 * 130} {20 + i // 8 * 150})">{body}<text x="50" y="128" font-size="12" text-anchor="middle" font-family="sans-serif">{name}</text></g>')
    open(to, "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" width="1060" height="310"><rect width="1060" height="310" fill="#e9dccb"/>{"".join(out)}</svg>')


def svg(p):
    from fontTools.pens.svgPathPen import SVGPathPen
    pen = SVGPathPen(None)
    p.draw(pen)
    return pen.getCommands()


def written():
    out = ["""/// The stickers there are, as `tools/stickers.py` draws them and writes them down here: do not change this by hand. Each has its layers
/// from the back, one to a line: its colour, its points in thousandths of its side, two signs each for across and down, and its
/// triangles, as in `raktui.Letters`.
namespace raktui.easel

"""]
    rows = []
    for name, (said, _) in STICKERS.items():
        lines = []
        for p, hue in layers(name):
            points, threes = letters.letter({0: One(p)}, 0, 10)
            long = 2 if len(points) > 94 else 1
            assert len(points) < 94 * 94
            text = f"{int(hue, 16)} " + "".join(letters.signs(x + 1000, 2) + letters.signs(1000 - y, 2) for x, y in points) + f" {long}" + "".join("".join(letters.signs(n, long) for n in three) + str(inner) for three, inner in threes)
            lines.append('"' + text.replace("\\", "\\\\").replace('"', '\\"').replace("$", "$$") + '"')
        rows.append((name, said, lines))
    for name, _, lines in rows:
        out.append(f"const {name.upper()}: [str; {len(lines)}] = [\n    " + "\n    ".join(lines) + "\n]\n")
    out.append("/// How many there are.\npub const STICKERS: [(str, str); " + str(len(rows)) + "] = [\n    " + "\n    ".join(f'("{name}", "{said}")' for name, said, _ in rows) + "\n]\n")
    out.append("/// The layers of the sticker `name`; none of one there is not.\npub fn sticker_layers(name: str) -> Vec<str> {\n    match name {\n" + "".join(f'        "{name}" => {name.upper()}.to_vec()\n' for name, _, _ in rows) + "        _ => []\n    }\n}\n")
    return "\n".join(out)


if __name__ == "__main__":
    if "--svg" in sys.argv:
        sheet(sys.argv[sys.argv.index("--svg") + 1])
    elif "--check" in sys.argv:
        sys.exit(0 if open(OUT).read() == written() else "raktui/easel/stickers.blood is not as tools/stickers.py draws it")
    else:
        open(OUT, "w").write(written())
        print(f"{len(STICKERS)} stickers, {os.path.getsize(OUT) // 1024} KB")
