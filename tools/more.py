#!/usr/bin/env python3
"""Cuts the letters the web fonts leave out: those of Polish, Czech, Turkish, Romanian, Vietnamese, Greek, Russian and their like.

The faces a look is set in are the Latin parts of web fonts, as mistri ships them. Where the family has more, this puts the rest into
one file for each family, weight and slant, `assets/fonts/more/geist_500_-.ttf`, which a host reads once a letter in it is wanted. The
parts come from the npm packages the Latin ones are from, at the versions below, and are kept in ~/.cache/raktui.

Some families were never drawn with those letters. In one of `BUILT` they are put together from its own: s and ´ are ś, the circumflex upside
down is the caron, the hyphen aslant the stroke of an ł. So a name is of one kind of letters, and not of two.

    python3 tools/more.py             cut what is missing and remove what no table names
    python3 tools/more.py --force     cut all of it anew
"""
import glob, io, math, os, re, sys, tarfile, unicodedata, urllib.request
from concurrent.futures import ProcessPoolExecutor
from fontTools.fontBuilder import FontBuilder
from fontTools.merge import Merger
from fontTools.merge import Options as MergeOptions
from fontTools import subset
from fontTools.misc.transform import Transform
from fontTools.pens.areaPen import AreaPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.reverseContourPen import ReverseContourPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
import cuts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.path.join(ROOT, "assets/fonts")
OUT = os.path.join(FONTS, "more")
KEPT = os.path.expanduser("~/.cache/raktui/fontsource")
# Family: package, version, and the weights it comes in where it does not vary.
FROM = {
    "inter": ("@fontsource-variable/inter", "5.3.2", None), "manrope": ("@fontsource-variable/manrope", "5.3.2", None),
    "newsreader": ("@fontsource-variable/newsreader", "5.3.1", None), "onest": ("@fontsource-variable/onest", "5.3.2", None),
    "gabarito": ("@fontsource-variable/gabarito", "5.3.1", None), "geist": ("@fontsource-variable/geist", "5.3.1", None),
    "geistmono": ("@fontsource-variable/geist-mono", "5.3.1", None), "bricolage": ("@fontsource-variable/bricolage-grotesque", "5.3.2", None),
    "fredoka": ("@fontsource-variable/fredoka", "5.3.1", None), "nunito": ("@fontsource-variable/nunito", "5.3.1", None),
    "barlow": ("@fontsource/barlow", "5.3.1", (400, 600)), "barlowsc": ("@fontsource/barlow-semi-condensed", "5.3.1", (700,)),
    "plexmono": ("@fontsource/ibm-plex-mono", "5.3.2", (400, 500)), "chakra": ("@fontsource/chakra-petch", "5.3.1", (400, 600)),
    "saira": ("@fontsource/saira-semi-condensed", "5.3.1", (400, 600)), "rocker": ("@fontsource/new-rocker", "5.3.1", (400,)),
    "blackops": ("@fontsource/black-ops-one", "5.3.1", (400,)), "bowlby": ("@fontsource/bowlby-one", "5.3.1", (400,)),
    "sharetech": ("@fontsource/share-tech-mono", "5.3.1", (400,)), "pressstart": ("@fontsource/press-start-2p", "5.3.1", (400,)),
    "jersey": ("@fontsource/jersey-15", "5.3.1", (400,)),
}
# A cut goes by a name of its own where the font's is reserved, as in tools/fonts.py.
RESERVED = {"plexmono": "mono", "rocker": "scorch", "bowlby": "poster", "sharetech": "drafting", "pressstart": "cabinet", "saira": "plan"}
# The families whose missing letters are put together. Not those of pixels, whose letters stand on a grid.
BUILT = ("fredoka", "bowlby", "sharetech", "gabarito", "rocker")
PARTS = ("latin-ext", "vietnamese", "cyrillic", "greek")


def fetched(family):
    """The folder of the family's web fonts."""
    package, version, _ = FROM[family]
    name = package.split("/")[1]
    folder = f"{KEPT}/{name}-{'varies' if 'variable' in package else 'static'}-{version}"
    if not os.path.isdir(folder):
        with urllib.request.urlopen(f"https://registry.npmjs.org/{package}/-/{name}-{version}.tgz") as r:
            tar = tarfile.open(fileobj=io.BytesIO(r.read()))
        os.makedirs(folder + ".part", exist_ok=True)
        for m in tar.getmembers():
            if m.isfile() and m.name.endswith(".woff2"):
                with open(f"{folder}.part/{os.path.basename(m.name)}", "wb") as f:
                    f.write(tar.extractfile(m).read())
        os.replace(folder + ".part", folder)
    return folder


def nearest(weights, want):
    """The weight CSS picks: the Latin file is cut from the same one (tools/fonts.py)."""
    if want in weights:
        return want
    below, above = sorted((w for w in weights if w < want), reverse=True), sorted(w for w in weights if w > want)
    if 400 <= want <= 500:
        order = [w for w in above if w <= 500] + below + [w for w in above if w > 500]
    else:
        order = below + above if want < 400 else above + below
    return order[0]


def key_of(spec):
    """The file for a face of the theme tables. The hosts find it by the same rule: `part_more` in pkg/ui/linux/parts_linux.h,
    `with_more` in pkg/ui/mac/metal_mac.m and `wider` in web/build.py."""
    family, weight, features, _, _, italic = spec.split("/")
    if family not in FROM:
        return None
    forms = "alt" if family == "inter" and "cv11" in features else "-"
    return f"{family}_{weight}_{forms}_{italic}"


def slanted(font):
    glyf = font["glyf"]
    for name in font.getGlyphOrder():
        glyph = glyf[name]
        if glyph.isComposite():
            for part in glyph.components:
                if hasattr(part, "x"):
                    part.x += round(part.y / 4)
        elif glyph.numberOfContours > 0:
            glyph.coordinates = type(glyph.coordinates)([(x + round(y / 4), y) for x, y in glyph.coordinates])
        if glyph.numberOfContours:
            glyph.recalcBounds(glyf)
            font["hmtx"].metrics[name] = (font["hmtx"].metrics[name][0], glyph.xMin)


class Builder:
    """Letters with accents out of a font's own: `letter(code)` draws one, or answers None where a part is not there."""
    BELOW = {"\u0323", "\u0326", "\u0327", "\u0328"}

    def __init__(self, font):
        self.font, self.glyphs, self.cmap = font, font.getGlyphSet(), font.getBestCmap()
        size = lambda ch: self.box(self.whole(ch))
        self.acute, self.small = size("´"), size("x")
        # How far over a capital an accent stands, and how high one is.
        e, tall = size("É"), size("E")
        self.high = self.acute[3] - self.acute[1]
        self.over = max(e[3] - self.high - tall[3], 0)
        self.wide = size("ˆ")[2] - size("ˆ")[0]
        # An l is a stem, with or without feet.
        area, l = AreaPen(None), size("l")
        play(self.whole("l"), area)
        self.stem = abs(area.value) / (l[3] - l[1])

    def whole(self, ch, keep=None):
        pen = DecomposingRecordingPen(self.glyphs)
        self.glyphs[self.cmap[ord(ch)]].draw(pen)
        if keep is None:
            return pen.value
        # One contour of it: the highest or the first from the left.
        parts, now = [], []
        for step in pen.value:
            now.append(step)
            if step[0] in ("closePath", "endPath"):
                parts.append(now)
                now = []
        return max(parts, key=lambda p: self.box(p)[3]) if keep == "top" else min(parts, key=lambda p: self.box(p)[0])

    @staticmethod
    def box(value):
        pen = BoundsPen(None)
        play(value, pen)
        return pen.bounds

    def turned(self, value, how, mirrored=False):
        out = DecomposingRecordingPen({})
        play(value, TransformPen(ReverseContourPen(out) if mirrored else out, how))
        return out.value

    def fitted(self, value, w, h):
        x0, y0, x1, y1 = self.box(value)
        return self.turned(value, Transform(w / (x1 - x0), 0, 0, h / (y1 - y0), -x0 * w / (x1 - x0), -y0 * h / (y1 - y0)))

    def mark(self, m):
        """An accent, wherever it stands."""
        plain = {"\u0301": "´", "\u0300": "`", "\u0302": "ˆ", "\u0303": "˜", "\u0308": "¨", "\u030a": "˚", "\u0327": "¸"}
        if m in plain:
            v = self.whole(plain[m])
            # A grave of its own height is for code, and stands higher: the acute's other hand is as good.
            return self.turned(self.whole("´"), Transform(-1, 0, 0, 1, 0, 0), True) if m == "\u0300" else v
        if m == "\u030c":
            return self.turned(self.whole("ˆ"), Transform(1, 0, 0, -1, 0, 0), True)
        if m == "\u030b":
            one = self.whole("´")
            apart = (self.acute[2] - self.acute[0]) * 0.72
            return self.fitted(one + self.turned(one, Transform(1, 0, 0, 1, apart, 0)), (self.acute[2] - self.acute[0]) * 1.5, self.high)
        if m == "\u0304":
            return self.fitted(self.whole("-"), self.wide * 0.95, self.high * 0.5)
        if m == "\u0306":
            return self.fitted(self.turned(self.whole("("), Transform(0, 1, -1, 0, 0, 0)), self.wide, self.high * 0.85)
        if m == "\u0307":
            v = self.whole("¨", "left")
            return v
        if m == "\u0323":
            return self.whole("¨", "left")
        if m == "\u0326":
            v = self.box(self.whole(","))
            return self.fitted(self.whole(","), (v[2] - v[0]) * 0.8, (v[3] - v[1]) * 0.7)
        if m == "\u0328":
            return self.turned(self.whole("¸"), Transform(-1, 0, 0, 1, 0, 0), True)
        if m == "\u0309":
            v = self.box(self.whole("?", "top"))
            return self.fitted(self.whole("?", "top"), (v[2] - v[0]) * self.high * 1.1 / (v[3] - v[1]), self.high * 1.1)
        return None

    def letter(self, code):
        ch = chr(code)
        strokes = {"Ł": "L", "ł": "l", "đ": "d", "ħ": "h", "Ħ": "H"}
        if ch == "Đ":
            return (self.whole("Ð"), self.font["hmtx"][self.cmap[0xD0]][0]) if 0xD0 in self.cmap else None
        if ch in strokes:
            base, wide = self.whole(strokes[ch]), self.font["hmtx"][self.cmap[ord(strokes[ch])]][0]
            x0, y0, x1, y1 = self.box(base)
            thick = min(self.high * 0.5, self.stem * 0.7)
            if ch in "Łł":
                long = self.stem + self.high * 1.1
                bar = self.turned(self.fitted(self.whole("-"), long, thick), Transform().rotate(math.radians(28)))
                at = ((x0 + self.stem / 2) if ch == "Ł" else (x0 + x1) / 2, y0 + (y1 - y0) * (0.46 if ch == "Ł" else 0.52))
            else:
                long = self.stem + self.high * 0.8 if ch in "đħ" else (x1 - x0) * 1.16
                bar = self.fitted(self.whole("-"), long, thick)
                at = {"đ": (x1 - self.stem * 0.55, y1 - thick * 1.6), "ħ": (x0 + self.stem * 0.55, y1 - thick * 1.6), "Ħ": ((x0 + x1) / 2, y0 + (y1 - y0) * 0.78)}[ch]
            b = self.box(bar)
            return base + self.turned(bar, Transform(1, 0, 0, 1, at[0] - (b[0] + b[2]) / 2, at[1] - (b[1] + b[3]) / 2)), wide
        first, *marks = unicodedata.normalize("NFD", ch)
        if not marks or ord(first) not in self.cmap:
            return None
        above = [m for m in marks if m not in self.BELOW and m != "\u031b"]
        if first == "i" and above:
            first = "ı"
        if first == "j" and above:
            return None
        base, wide = self.whole(first), self.font["hmtx"][self.cmap[ord(first)]][0]
        x0, y0, x1, y1 = self.box(base)
        out, top = list(base), None
        for m in marks:
            if m == "\u030c" and ch in "ďťľĽ":
                v = self.box(self.whole("’"))
                tick = self.fitted(self.whole("’"), (v[2] - v[0]) * 0.8, (v[3] - v[1]) * 0.8)
                b, gap = self.box(tick), 0
                right = x1 if ch != "Ľ" else x0 + self.stem
                if ch == "ť":
                    right = x0 + (x1 - x0) * 0.62
                out += self.turned(tick, Transform(1, 0, 0, 1, right + gap - b[0], max(y1, self.box(self.whole("l"))[3]) - b[3]))
                if ch != "Ľ":
                    wide = max(wide, round(right + gap + b[2] - b[0] + (wide - x1) * 0.5))
                continue
            if m == "\u031b":
                v = self.box(self.whole("’"))
                horn = self.fitted(self.whole("’"), (v[2] - v[0]) * 0.75, (v[3] - v[1]) * 0.75)
                b = self.box(horn)
                out += self.turned(horn, Transform(1, 0, 0, 1, x1 - (b[2] - b[0]) * 0.45, y1 - (b[3] - b[1]) * 0.55))
                wide = round(wide + (b[2] - b[0]) * 0.3)
                continue
            if ch in "ĢĶĻŅŖķļņŗ":
                m = "\u0326"
            if ch == "ģ":
                v = self.box(self.whole("‘"))
                part = self.fitted(self.whole("‘"), (v[2] - v[0]) * 0.8, self.high)
                m = "\u0301"
            else:
                part = self.mark(m)
            if part is None:
                return None
            b = self.box(part)
            middle = (x0 + x1) / 2
            if m in self.BELOW:
                gap = max(self.acute[1] - self.small[3], self.high * 0.2)
                if m == "\u0327":
                    up = 0
                elif m == "\u0328":
                    up, middle = 0, x1 - (b[2] - b[0]) * 0.5 if first in "aAuUeEI" else (x0 + x1) / 2 + self.stem * 0.2
                    if first in "eEuU":
                        middle = (x0 + x1) / 2 + (x1 - x0) * 0.18
                else:
                    up = min(y0, 0) - gap * 0.7 - b[3]
            else:
                tall = first.isupper() or y1 > self.small[3] * 1.12
                foot = (y1 + self.over if tall else max(self.acute[1], y1 + self.over * 0.6)) if top is None else top + self.high * 0.12
                up = foot - b[1]
                top = foot + b[3] - b[1]
            out += self.turned(part, Transform(1, 0, 0, 1, middle - (b[0] + b[2]) / 2, up))
        # Where every letter is as wide as the next, these are too.
        advance = lambda c: self.font["hmtx"][self.cmap[ord(c)]][0]
        return out, advance(first) if advance("i") == advance("m") else wide


def play(value, pen):
    for name, args in value:
        getattr(pen, name)(*args)


# Latin letters with something on them: Extended-A, the horned, the Romanian, the Welsh and the Vietnamese.
ACCENTED = [*range(0x100, 0x180), 0x1A0, 0x1A1, 0x1AF, 0x1B0, *range(0x218, 0x21C), *range(0x1E80, 0x1E86), *range(0x1EA0, 0x1EFA)]


def built(latin, seen):
    """A font of the letters among `ACCENTED` that `seen` lacks, or None."""
    maker, order, glyphs, widths, codes = Builder(latin), [".notdef"], {".notdef": TTGlyphPen(None).glyph()}, {".notdef": (500, 0)}, {}
    for code in ACCENTED:
        made = None if code in seen else maker.letter(code)
        if made is None:
            continue
        pen, name = TTGlyphPen(None), f"uni{code:04X}"
        play(made[0], pen)
        glyphs[name] = pen.glyph()
        glyphs[name].recalcBounds(None)
        order.append(name)
        widths[name], codes[code] = (made[1], glyphs[name].xMin), name
    if not codes:
        return None
    b = FontBuilder(latin["head"].unitsPerEm, isTTF=True)
    b.setupGlyphOrder(order)
    b.setupCharacterMap(codes)
    b.setupGlyf(glyphs)
    b.setupHorizontalMetrics(widths)
    b.setupHorizontalHeader(ascent=latin["hhea"].ascent, descent=latin["hhea"].descent)
    b.setupNameTable({"familyName": "Rakt more", "styleName": "Regular"})
    b.setupOS2(usWeightClass=latin["OS/2"].usWeightClass, sTypoAscender=latin["hhea"].ascent, sTypoDescender=latin["hhea"].descent)
    b.setupPost()
    # What the letters are made of is the font's, and so are its notices.
    for record in latin["name"].names:
        if record.nameID in (0, 7, 8, 9, 13, 14):
            b.font["name"].setName(record.toUnicode(), record.nameID, record.platformID, record.platEncID, record.langID)
    return b.font


def at_weight(font, weight):
    if "fvar" in font:
        limits = {a.axisTag: a.defaultValue for a in font["fvar"].axes}
        axis = {a.axisTag: a for a in font["fvar"].axes}["wght"]
        limits["wght"] = max(axis.minValue, min(axis.maxValue, weight))
        font = instancer.instantiateVariableFont(font, limits)
    font.flavor = None
    return font


def cut(key):
    family, weight, forms, italic = key.split("_")
    folder, weights = fetched(family), FROM[family][2]
    cut_so_far = cuts.Cuts(FONTS)
    latin = next(n for n in cut_so_far.names() if n.startswith(f"{family}_{weight}_") and n.endswith(f"_{italic}"))
    have = set(TTFont(io.BytesIO(cut_so_far.read(latin))).getBestCmap())
    parts, seen = [], set(have)
    for part in PARTS:
        name = f"{os.path.basename(folder).rsplit('-', 2)[0]}-{part}-"
        path = f"{folder}/{name}{'wght' if weights is None else nearest(weights, int(weight))}-normal.woff2"
        if not os.path.exists(path):
            continue
        font = TTFont(path, recalcTimestamp=False)
        font = at_weight(font, int(weight))
        if forms == "alt" and "GSUB" in font:
            swaps, table = {}, font["GSUB"].table
            for record in table.FeatureList.FeatureRecord:
                if record.FeatureTag in ("cv02", "cv03", "cv04", "cv11"):
                    for i in record.Feature.LookupListIndex:
                        for sub in table.LookupList.Lookup[i].SubTable:
                            sub = getattr(sub, "ExtSubTable", sub)
                            if sub.LookupType == 1:
                                swaps.update({a: b for a, b in sub.mapping.items() if a not in swaps})
            for sub in font["cmap"].tables:
                if sub.isUnicode():
                    sub.cmap = {c: swaps.get(g, g) for c, g in sub.cmap.items()}
        # Marks that stand on a letter of the other file could not find their place, so a letter comes whole or not at all.
        codes = {c for c in font.getBestCmap() if c > 0x7F and c not in seen and not 0x300 <= c <= 0x36F}
        if not codes:
            continue
        seen |= codes
        options = subset.Options(hinting=False, layout_features=[], notdef_outline=True, glyph_names=False, name_IDs=["*"],
                                 drop_tables=["FFTM", "STAT", "DSIG", "meta", "GSUB", "GPOS", "GDEF", "kern", "gasp", "MVAR", "HVAR", "avar"])
        cutter = subset.Subsetter(options)
        cutter.populate(unicodes=codes)
        cutter.subset(font)
        if italic == "i":
            slanted(font)
        parts.append(font)
    if family in BUILT:
        name = f"{os.path.basename(folder).rsplit('-', 2)[0]}-latin-"
        path = f"{folder}/{name}{'wght' if weights is None else nearest(weights, int(weight))}-normal.woff2"
        font = built(at_weight(TTFont(path, recalcTimestamp=False), int(weight)), seen)
        if font:
            if italic == "i":
                slanted(font)
            parts.append(font)
    if not parts:
        return key, 0
    if len(parts) > 1:
        paths = []
        for i, font in enumerate(parts):
            paths.append(f"{OUT}/.{key}.{i}")
            font.save(paths[-1])
        font = Merger(options=MergeOptions(drop_tables=["name"])).merge(paths)
        font["name"] = parts[0]["name"]
        for p in paths:
            os.remove(p)
    else:
        font = parts[0]
    name = "Rakt more " + " ".join([RESERVED.get(family, family), weight, forms, italic])
    for record in list(font["name"].names):
        if record.nameID in (1, 4, 16):
            record.string = name
        elif record.nameID == 6:
            record.string = re.sub(r"[^A-Za-z0-9-]", "", name)
        elif record.nameID in (3, 17, 21, 22, 25):
            font["name"].names.remove(record)
    for at in (1, 3, 4):
        font["name"].setName(name, at, 3, 1, 0x409)
    font["name"].setName(re.sub(r"[^A-Za-z0-9-]", "", name), 6, 3, 1, 0x409)
    # The same letters are the same file, whenever they are cut.
    font.recalcTimestamp, font["head"].created, font["head"].modified = False, 3_800_000_000, 3_800_000_000
    font.save(f"{OUT}/{key}.ttf")
    return key, len(font.getBestCmap())


def main():
    specs = set()
    for path in glob.glob(f"{ROOT}/assets/themes/*/*.txt"):
        with open(path) as f:
            specs.update(line[2:].strip() for line in f if line.startswith("f "))
    os.makedirs(OUT, exist_ok=True)
    keys = {k for k in map(key_of, specs) if k}
    for path in glob.glob(f"{OUT}/*.ttf"):
        if os.path.basename(path)[:-4] not in keys:
            os.remove(path)
    todo = [k for k in sorted(keys) if not os.path.exists(f"{OUT}/{k}.ttf") or "--force" in sys.argv]
    for family in sorted({k.split("_")[0] for k in todo}):
        fetched(family)
    with ProcessPoolExecutor(3) as pool:
        none = [k for k, n in pool.map(cut, todo) if not n]
    print(f"{len(keys)} files, {len(todo)} cut" + (f"; nothing more for {', '.join(none)}" if none else ""))


main()
