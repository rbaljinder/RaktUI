#!/usr/bin/env python3
"""Cuts mistri's icon glyphs into two fonts (regular and bold), one code point an icon from U+E000, and names them for
Blood. The marks of the services someone can sign in with follow from U+F000, the same in every weight. An icon is then text: any size, any colour, its colour following a hover as the words beside it do.

    python3 tools/icons.py            writes assets/fonts/rakt-icons.ttf, rakt-icons-bold.ttf and raktui/core/icon_names.blood
    python3 tools/icons.py --outlines writes assets/icons/outlines.txt from the fonts, for a drawing kept as a file, and needs no mistri
    python3 tools/icons.py --more     adds the icons of tools/icons_more.txt after mistri's own, and needs no mistri
    python3 tools/icons.py --blocks   writes raktui/core/icon_blocks.blood from tools/icon_blocks.txt, and needs no mistri
"""
import json, os, re, subprocess, sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path

RAKT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def drawn():
    """The icons of tools/icon_blocks.txt by name, nine rows of '#' and '.' each."""
    out = {}
    with open(f"{RAKT}/tools/icon_blocks.txt") as f:
        for band in f.read().split("\n\n")[1:]:
            head, *rows = band.strip().split("\n")
            for at, name in enumerate(head.split()):
                out[name] = [r.split()[at] for r in rows]
                assert len(out[name]) == 9 and all(len(r) == 9 for r in out[name]), name
    return out


def full(rows):
    """The same filled in: all that its lines enclose, but for signs that stand in it by themselves, which are cut out."""
    ink = {(x, y) for y in range(9) for x in range(9) if rows[y][x] == "#"}

    def reach(seen, go, steps):
        todo = list(seen)
        while todo:
            x, y = todo.pop()
            for i, j in steps:
                p = (x + i, y + j)
                if p not in seen and go(p):
                    seen.add(p)
                    todo.append(p)
        return seen

    near = [(0, 1), (0, -1), (1, 0), (-1, 0)]
    out = reach({(-1, -1)}, lambda p: all(-1 <= c <= 9 for c in p) and p not in ink, near)
    edge = {p for p in ink if any((p[0] + i, p[1] + j) in out for i, j in near)}
    line = reach(edge, lambda p: p in ink, near + [(1, 1), (1, -1), (-1, 1), (-1, -1)])
    return ["".join("." if (x, y) in out or (x, y) in ink - line else "#" for x in range(9)) for y in range(9)]


def blocks():
    with open(f"{RAKT}/raktui/core/icon_names.blood") as f:
        names = [n.lower().replace("_", "-") for n in re.findall(r'pub const (\w+): str = "\\u\{e', f.read())]
    have = drawn()
    assert not set(have) - set(names), set(have) - set(names)
    digits = "0123456789ABCDEFGHIJKLMNOPQRSTUV"
    code = lambda rows: "".join(digits[n >> 5] + digits[n & 31] for n in (int(r.replace("#", "1").replace(".", "0"), 2) for r in rows))
    with open(f"{RAKT}/raktui/core/icon_blocks.blood", "w") as f:
        f.write("/// The icons in squares, in the order of their code points: two digits of base 32 for each of nine rows, dashes for one that is\n")
        f.write("/// not drawn so. Written by `tools/icons.py --blocks` from tools/icon_blocks.txt; do not edit.\nnamespace raktui\n\n")
        for what, name, of in [("Their lines.", "ICON_BLOCKS", lambda r: r), ("Filled in.", "ICON_BLOCKS_FULL", full)]:
            f.write(f'/// {what}\npub const {name}: str = "' + "".join(code(of(have[n])) if n in have else "-" * 18 for n in names) + '"\n')
    print(f"{len(have)} of {len(names)} icons in squares")


def more():
    """The icons of tools/icons_more.txt, added to the fonts and to the names after those that are there."""
    from fontTools.ttLib import TTFont
    with open(f"{RAKT}/tools/icons_more.txt") as f:
        rows = [line for line in f.read().split("\n") if line and not line.startswith("#")]
    extra = [(rows[i], rows[i + 1:i + 4]) for i in range(0, len(rows), 4)]
    path = f"{RAKT}/raktui/core/icon_names.blood"
    with open(path) as f:
        said = f.read()
    have = re.findall(r'pub const (\w+): str = "\\u\{e', said)
    const = lambda n: n.upper().replace("-", "_")
    extra = [(n, d) for n, d in extra if const(n) not in have]
    for face, name in enumerate(["rakt-icons", "rakt-icons-bold", "rakt-icons-fill"]):
        font = TTFont(f"{RAKT}/assets/fonts/{name}.ttf", recalcTimestamp=False)
        glyf, hmtx, cmaps = font["glyf"], font["hmtx"], [t for t in font["cmap"].tables if t.isUnicode()]
        for i, (n, d) in enumerate(extra):
            pen = TTGlyphPen(None)
            parse_path(d[face], TransformPen(Cu2QuPen(pen, 0.25, reverse_direction=False), (1, 0, 0, -1, 0, 256)))
            glyf[n] = pen.glyph(dropImpliedOnCurves=False)
            glyf[n].recalcBounds(glyf)
            hmtx[n] = (256, glyf[n].xMin)
            for table in cmaps:
                table.cmap[0xE000 + len(have) + i] = n
        font.save(f"{RAKT}/assets/fonts/{name}.ttf")
    if extra:
        lines = "".join(f'pub const {const(n)}: str = "\\u{{{0xE000 + len(have) + i:x}}}"\n' for i, (n, _) in enumerate(extra))
        arms = "".join(f'        "{n}" => .Some(raktui.icons.{const(n)})\n' for n, _ in extra)
        said = said.replace("\n\npub const GITHUB_MARK", "\n" + lines + "\npub const GITHUB_MARK", 1).replace("        _ => .None\n", arms + "        _ => .None\n", 1)
        with open(path, "w") as f:
            f.write(said)
    print(f"{len(extra)} more icons")


def outlines():
    """Every icon as an SVG path, for drawings kept as files: the font it is in, its code point, its outline. Then the handwriting of the whiteboard
    as a WOFF2 file, which a board that is kept brings along."""
    import base64, io
    from fontTools.pens.svgPathPen import SVGPathPen
    from fontTools.ttLib import TTFont
    os.makedirs(f"{RAKT}/assets/icons", exist_ok=True)
    with open(f"{RAKT}/assets/icons/outlines.txt", "w") as f:
        for face, name in enumerate(["rakt-icons", "rakt-icons-bold", "rakt-icons-fill"]):
            font = TTFont(f"{RAKT}/assets/fonts/{name}.ttf")
            glyphs = font.getGlyphSet()
            for code, glyph in sorted(font.getBestCmap().items()):
                pen = SVGPathPen(glyphs)
                glyphs[glyph].draw(pen)
                f.write(f"{face} {code} {pen.getCommands()}\n")
        hand, out = TTFont(f"{RAKT}/assets/fonts/rakt-hand.ttf", recalcTimestamp=False), io.BytesIO()
        hand.flavor = "woff2"
        hand.save(out)
        f.write(f"hand {base64.b64encode(out.getvalue()).decode()}\n")


if "--outlines" in sys.argv:
    outlines()
    sys.exit()

if "--more" in sys.argv:
    more()
    outlines()
    sys.exit()

if "--blocks" in sys.argv:
    blocks()
    sys.exit()

MISTRI = os.path.abspath(os.environ.get("MISTRI_DIR", os.path.join(RAKT, "../rbaljinder/mistri")))
SCRIPT = f"""
import {{ APP_ICON_GLYPHS as a }} from '{MISTRI}/packages/engine/src/shared/iconGlyphs.ts';
import {{ CHROME_ICON_GLYPHS as c }} from '{MISTRI}/packages/kit/src/client/components/chromeIcons.ts';
import {{ ICON_WEIGHT_GLYPHS as w }} from '{MISTRI}/packages/engine/src/shared/iconWeights.ts';
console.log(JSON.stringify([{{ ...a, ...c }}, w]));
"""
glyphs, weights = json.loads(subprocess.run(["npx", "tsx", "--eval", SCRIPT, "--input-type=module"], cwd=MISTRI, check=True, capture_output=True, text=True).stdout)
names = sorted(glyphs)
# From mistri's sign in card, on a box of 24. Google's is four pieces, as each is drawn at a strength of its own.
marks = {
    "github-mark": "M12 1.75C6.34 1.75 1.75 6.34 1.75 12c0 4.53 2.94 8.37 7.01 9.73.51.09.7-.22.7-.49 0-.24-.01-1.04-.01-1.88-2.85.62-3.45-1.21-3.45-1.21-.47-1.18-1.14-1.5-1.14-1.5-.93-.64.07-.63.07-.63 1.03.07 1.57 1.06 1.57 1.06.91 1.57 2.39 1.12 2.98.85.09-.66.36-1.12.65-1.37-2.28-.26-4.67-1.14-4.67-5.07 0-1.12.4-2.03 1.05-2.75-.11-.26-.46-1.31.1-2.72 0 0 .86-.28 2.82 1.05a9.8 9.8 0 0 1 5.14 0c1.96-1.33 2.82-1.05 2.82-1.05.56 1.41.21 2.46.1 2.72.66.72 1.05 1.63 1.05 2.75 0 3.94-2.4 4.81-4.69 5.06.37.32.7.94.7 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.59.71.49A10.26 10.26 0 0 0 22.25 12c0-5.66-4.59-10.25-10.25-10.25Z",
    "google-mark-1": "M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.24c1.9-1.75 2.98-4.33 2.98-7.35Z",
    "google-mark-2": "M12 22c2.7 0 4.96-.9 6.62-2.42l-3.24-2.5c-.9.6-2.04.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.07v2.58A10 10 0 0 0 12 22Z",
    "google-mark-3": "M6.41 13.92a6.02 6.02 0 0 1 0-3.84V7.5H3.07a10 10 0 0 0 0 9l3.34-2.58Z",
    "google-mark-4": "M12 5.96c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.95 2.98 14.7 2 12 2A10 10 0 0 0 3.07 7.5l3.34 2.58C7.2 7.72 9.4 5.96 12 5.96Z",
}


def cut(path, pick, family):
    order = [".notdef"] + names + list(marks)
    fb = FontBuilder(256, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap({0xE000 + i: n for i, n in enumerate(names)} | {0xF000 + i: n for i, n in enumerate(marks)})
    drawn = {".notdef": TTGlyphPen(None).glyph()}
    for n in names:
        pen = TTGlyphPen(None)
        # SVG's y runs down, a font's up; the box is 256 with its foot at 0. Four times the detail for the curves.
        for d in pick(n):
            parse_path(d, TransformPen(Cu2QuPen(pen, 0.25, reverse_direction=False), (1, 0, 0, -1, 0, 256)))
        drawn[n] = pen.glyph(dropImpliedOnCurves=False)
    for n, d in marks.items():
        pen = TTGlyphPen(None)
        k = 256 / 24
        parse_path(d, TransformPen(Cu2QuPen(pen, 0.25, reverse_direction=False), (k, 0, 0, -k, 0, 256)))
        drawn[n] = pen.glyph(dropImpliedOnCurves=False)
    fb.setupGlyf(drawn)
    fb.setupHorizontalMetrics({n: (256, 0) for n in order})
    glyf = fb.font["glyf"]
    fb.setupHorizontalMetrics({n: (256, getattr(glyf[n], "xMin", 0) or 0) for n in order})
    fb.setupHorizontalHeader(ascent=256, descent=0)
    fb.setupNameTable({"familyName": family, "styleName": "Regular", "uniqueFontIdentifier": family, "fullName": family, "psName": family.replace(" ", "")})
    fb.setupOS2(sTypoAscender=256, sTypoDescender=0, sTypoLineGap=0, usWinAscent=256, usWinDescent=0, sCapHeight=256, fsSelection=0x80 | 0x40)
    fb.setupPost()
    fb.save(path)


os.makedirs(f"{RAKT}/assets/fonts", exist_ok=True)
os.makedirs(f"{RAKT}/raktui/core", exist_ok=True)
cut(f"{RAKT}/assets/fonts/rakt-icons.ttf", lambda n: glyphs[n][0], "Rakt Icons")
cut(f"{RAKT}/assets/fonts/rakt-icons-bold.ttf", lambda n: glyphs[n][1], "Rakt Icons Bold")
cut(f"{RAKT}/assets/fonts/rakt-icons-fill.ttf", lambda n: weights[n][1] if n in weights else glyphs[n][1], "Rakt Icons Fill")
const = lambda n: n.upper().replace("-", "_")
with open(f"{RAKT}/raktui/core/icon_names.blood", "w") as f:
    f.write("/// Mistri's icons (Phosphor's, MIT), one code point each in the icon faces. Written by tools/icons.py; do not edit.\nnamespace raktui.icons\n\n")
    for i, n in enumerate(names):
        f.write(f'pub const {const(n)}: str = "\\u{{{0xE000 + i:x}}}"\n')
    f.write("\n")
    for i, n in enumerate(marks):
        f.write(f'pub const {const(n)}: str = "\\u{{{0xF000 + i:x}}}"\n')
    f.write('/// All four pieces, for a button\'s `leading`.\npub const GOOGLE_MARK: str = "' + "".join(f"\\u{{{0xF000 + i:x}}}" for i in range(1, 5)) + '"\n')
    f.write("\n/// The icon called `name`, as mistri names it (`magnifying-glass`), or none.\npub fn named(name: str) -> Option<str> {\n    match name {\n")
    for n in names:
        f.write(f'        "{n}" => .Some(raktui.icons.{const(n)})\n')
    f.write("        _ => .None\n    }\n}\n")
print(f"{len(names)} icons")
more()
outlines()
