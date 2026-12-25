#!/usr/bin/env python3
"""Cuts the faces the theme tables name.

CSS sets a face, a weight, OpenType features, letter spacing and a line height on each element. Blood's toolkit sets a
face and a size. So every combination the tables use is cut once here as a static font: the variable face at its
weight, the single-substitution features (tabular figures, a slashed zero, Inter's alternates) written into the cmap,
the tracking added to every advance, and for wrapped text the line height written into the ascent and descent. Tracking
and line height are kept in ems, so one cut is right at every size.

Most cuts share their letters with others. What is kept of them is each set of letters once, in assets/fonts/outlines, and a line
there in index.txt for every cut, out of which tools/cuts.py and raktui/core/cuts.blood make the same file again.

    python3 tools/fonts.py            cut what is missing and remove what no table names
    python3 tools/fonts.py --only-add leave the others (while an area is being worked on alone)
    python3 tools/fonts.py --files    take in cuts that lie in assets/fonts as files and are not in the index, and cut nothing
"""
import glob, io, json, math, os, re, sys
from concurrent.futures import ProcessPoolExecutor
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables
from fontTools.varLib import instancer
import cuts

HERE = os.path.dirname(os.path.abspath(__file__))
RAKT = os.path.dirname(HERE)
MISTRI = os.environ.get("MISTRI_DIR", os.path.join(RAKT, "../rbaljinder/mistri"))
SRC = os.path.join(MISTRI, "packages/kit/src/client/fonts")
OUT = os.path.join(RAKT, "assets/fonts")
SYSTEM = {
    "sys.sans": ["{src}/inter-latin.woff2"],
    "sys.helvetica": ["/usr/share/fonts/truetype/liberation/LiberationSans-{style}.ttf"],
    "sys.mono": ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono{dstyle}.ttf"],
    # The code stack of the looks that name no JetBrains Mono.
    "sys.menlo": ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono{dstyle}.ttf"],
}
VARIABLE = {"inter": "inter-latin", "manrope": "manrope-latin", "newsreader": "newsreader-latin", "onest": "onest-latin",
            "gabarito": "gabarito-latin", "geistmono": "geist-mono-latin"}
# What mistri's code stack (ui-monospace, "SF Mono", "JetBrains Mono", ...) comes to here, as in the reference's browser.
JETBRAINS = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-{style}.ttf"
# And its text stack (ui-sans-serif, system-ui, ...): the installed files, whose spacing is not quite the web font's.
INTER = "/usr/share/fonts/opentype/inter/Inter-{style}.otf"
# The files a theme of one's own brings (tools/extract.mjs --theme), by family and weight.
OWN = json.load(open(f"{OUT}/own.json")) if os.path.exists(f"{OUT}/own.json") else {}
WEIGHTS = {400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold"}
STATIC = {"barlow": {400: "barlow-400", 600: "barlow-600"}, "barlowsc": {700: "barlow-semi-condensed-700"},
          "plexmono": {400: "ibm-plex-mono-400", 500: "ibm-plex-mono-500"}}

# Display faces of one weight that a look here brings, from the npm packages of the same names, @fontsource/new-rocker and so on.
FACES = os.path.join(HERE, "faces")
DISPLAY = {"rocker": "new-rocker-latin-400-normal", "blackops": "black-ops-one-latin-400-normal", "bowlby": "bowlby-one-latin-400-normal",
           "sharetech": "share-tech-mono-latin-400-normal", "pressstart": "press-start-2p-latin-400-normal", "jersey": "jersey-15-latin-400-normal"}
# Those of several weights, each in a file of its own, and those that vary (@fontsource-variable/...).
WEIGHED = {"saira": {400: "saira-semi-condensed-latin-400-normal", 600: "saira-semi-condensed-latin-600-normal"},
           "chakra": {400: "chakra-petch-latin-400-normal", 600: "chakra-petch-latin-600-normal"}}
VARIED = {"bricolage": "bricolage-grotesque-latin-wght-normal",
          "fredoka": "fredoka-latin-wght-normal", "nunito": "nunito-latin-wght-normal"}
# A cut goes by a name of its own where the font's is reserved.
RESERVED = {"plexmono": "mono", "rocker": "scorch", "bowlby": "poster", "sharetech": "drafting", "pressstart": "cabinet", "saira": "plan"}

# Variable faces from npm that a look here brings: @fontsource-variable/geist.
OWN_VARIABLE = {"geist": "geist-latin-wght-normal"}

# The scripts and symbols kept of the two faces taken from the system, which cover far more than an interface says.
KEEP = [(0x20, 0x24F), (0x2B0, 0x4FF), (0x1E00, 0x1EFF), (0x2000, 0x22FF), (0x2300, 0x23FF), (0x2500, 0x27BF), (0xFFFD, 0xFFFD)]


def nearest(weights, want):
    """The face CSS picks for a weight (Fonts 4, font matching)."""
    if want in weights:
        return want
    below, above = sorted((w for w in weights if w < want), reverse=True), sorted(w for w in weights if w > want)
    if 400 <= want <= 500:
        upto = [w for w in above if w <= 500]
        order = upto + below + [w for w in above if w > 500]
    elif want < 400:
        order = below + above
    else:
        order = above + below
    return order[0]


def source(family, weight, italic=False):
    if family in OWN:
        files = {int(w): path for w, path in OWN[family].items()}
        return files[nearest(list(files), weight)], weight
    installed = {"sys.mono": JETBRAINS, "sys.sans": INTER}.get(family)
    if installed and os.path.exists(installed.format(style="Regular")):
        # The system's matching is not CSS's: of the weights halfway, 450 and 550 go to Medium and 650 to Bold.
        style = WEIGHTS[min(WEIGHTS, key=lambda w: (abs(w - weight), abs(w - (500 if weight < 600 else 700))))]
        return installed.format(style=("Italic" if style == "Regular" else style + "Italic") if italic else style), None
    if family in VARIABLE:
        return f"{SRC}/{VARIABLE[family]}.woff2", weight
    if family in OWN_VARIABLE:
        return f"{FACES}/{OWN_VARIABLE[family]}.woff2", weight
    if family in DISPLAY:
        return f"{FACES}/{DISPLAY[family]}.woff2", None
    if family in VARIED:
        return f"{FACES}/{VARIED[family]}.woff2", weight
    if family in WEIGHED:
        return f"{FACES}/{WEIGHED[family][nearest(list(WEIGHED[family]), weight)]}.woff2", None
    if family in STATIC:
        return f"{SRC}/{STATIC[family][nearest(list(STATIC[family]), weight)]}.woff2", None
    if family == "sys.sans":
        return f"{SRC}/inter-latin.woff2", weight
    # Where the reference's browser goes over to the bold file: the first name of the stack decides, not the file it comes to.
    bold = weight >= (600 if family == "sys.helvetica" else 550)
    lean = ("Italic", "Oblique") if italic else ("", "")
    path = SYSTEM[family][0].format(style=("Bold" if bold else "") + lean[0] or "Regular", dstyle=("-Bold" if bold else "-" if italic else "") + lean[1])
    return path, None


# The marks shortcuts are written with, which the two code faces mistri ships lack, and the installed one in part; the browser takes them from Menlo's stand-in.
KEYS = [0x2303, 0x2318, 0x2325, 0x21E7, 0x232B, 0x23CE, 0x21B5, 0x2190, 0x2191, 0x2192, 0x2193]


# Marks the text faces lack. The reference's browser takes the tick from the installed Inter, and the arrows from the stand-in
# mistri declares for each web font: a Liberation face at a size of its own (`size-adjust`), up to weight 500 and from 600 on.
TICKS = [0x2713]
ARROWS = [0x2190, 0x2191, 0x2192, 0x2193]
STAND_INS = {"inter": (1.061, 1.016), "barlow": (0.923, 0.895), "barlowsc": (0.821, 0.821), "gabarito": (0.936, 0.936), "manrope": (1.02, 1.004),
             "onest": (1.044, 1.016), "newsreader": (0.996, 0.996)}


def borrow(font, path, codes, size=1.0):
    """Copies into `font` the glyphs of `codes` it lacks, from the face at `path`, at `size` to the em."""
    from fontTools.misc.transform import Scale
    from fontTools.pens.cu2quPen import Cu2QuPen
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    from fontTools.pens.transformPen import TransformPen
    from fontTools.pens.ttGlyphPen import TTGlyphPen
    other = TTFont(path)
    there, here, k = other.getBestCmap(), font.getBestCmap(), size * font["head"].unitsPerEm / other["head"].unitsPerEm
    order = font.getGlyphOrder()
    for code in codes:
        if code in here or code not in there or "glyf" not in font:
            continue
        drawn = DecomposingRecordingPen(other.getGlyphSet())
        other.getGlyphSet()[there[code]].draw(drawn)
        pen = TTGlyphPen(None)
        # TrueType's curves are quadratic, an OpenType face's cubic. This pen passes the first through as they are.
        drawn.replay(TransformPen(Cu2QuPen(pen, 1.0), Scale(k)))
        name = f"key{code:04X}"
        order = order + [name]
        font.setGlyphOrder(order)
        font["glyf"][name] = pen.glyph()
        font["glyf"].glyphOrder = order
        advance, bearing = other["hmtx"][there[code]]
        font["hmtx"][name] = (round(advance * k), round(bearing * k))
        for table in font["cmap"].tables:
            if table.isUnicode():
                table.cmap[code] = name


def trim(font, keep):
    """Drops what is never drawn: hints (every host here draws unhinted), and the letter forms of features not asked for,
    now that those asked for are the letters themselves. `keep` is None for a web font, which is already only what is needed."""
    options = subset.Options(drop_tables=["FFTM", "STAT", "DSIG", "meta"], name_IDs=["*"], notdef_outline=True, glyph_names=False, hinting=False, legacy_kern=True,
                             layout_features=["ccmp", "locl", "kern", "mark", "mkmk", "calt", "liga", "clig", "rlig"])
    cutter = subset.Subsetter(options)
    cutter.populate(unicodes=keep if keep is not None else font.getBestCmap().keys())
    cutter.subset(font)


def slant(font):
    """Leans the letters as a browser does where a family has no italic of its own: a quarter of a unit across for each unit up."""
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
            advance, _ = font["hmtx"].metrics[name]
            font["hmtx"].metrics[name] = (advance, glyph.xMin)


# Faces that raise a sign between figures or capitals ("9:41", "99+") by the letters beside it, and only know their first
# forms: with tabular figures put in their place in the cmap, nothing was raised.
RAISES = ("sys.sans", "onest")


def ask(table, want):
    """Turns the features of `want` on for good: their lookups join `ccmp`, which every shaper applies, in the font's own order."""
    records = table.FeatureList.FeatureRecord
    found = lambda langsys, tags: sorted({k for i in langsys.FeatureIndex if records[i].FeatureTag in tags for k in records[i].Feature.LookupListIndex})
    for script in table.ScriptList.ScriptRecord:
        for langsys in [script.Script.DefaultLangSys] + [x.LangSys for x in script.Script.LangSysRecord]:
            if langsys is None or not found(langsys, want):
                continue
            own = [i for i in langsys.FeatureIndex if records[i].FeatureTag == "ccmp"]
            record = otTables.FeatureRecord()
            record.FeatureTag, record.Feature = "ccmp", otTables.Feature()
            record.Feature.FeatureParams = None
            record.Feature.LookupListIndex = found(langsys, [*want, "ccmp"])
            record.Feature.LookupCount = len(record.Feature.LookupListIndex)
            records.append(record)
            langsys.FeatureIndex = [i for i in langsys.FeatureIndex if i not in own] + [len(records) - 1]
            langsys.FeatureCount = len(langsys.FeatureIndex)
    # In the order of their names, as the format has them.
    order = sorted(range(len(records)), key=lambda i: records[i].FeatureTag)
    place = {old: new for new, old in enumerate(order)}
    table.FeatureList.FeatureRecord = [records[i] for i in order]
    for script in table.ScriptList.ScriptRecord:
        for langsys in [script.Script.DefaultLangSys] + [x.LangSys for x in script.Script.LangSysRecord]:
            if langsys is not None:
                langsys.FeatureIndex = sorted(place[i] for i in langsys.FeatureIndex)
    table.FeatureList.FeatureCount = len(records)


def cut(spec):
    family, weight, features, track, lead, italic = spec.split("/")
    path, wght = source(family, int(weight), italic == "i")
    font = TTFont(path, recalcTimestamp=False)
    if "fvar" in font:
        limits = {a.axisTag: a.defaultValue for a in font["fvar"].axes}
        axis = {a.axisTag: a for a in font["fvar"].axes}
        if wght and "wght" in axis:
            limits["wght"] = max(axis["wght"].minValue, min(axis["wght"].maxValue, wght))
        font = instancer.instantiateVariableFont(font, limits, inplace=False)
    font.flavor = None
    if family in ("geistmono", "plexmono", "sys.mono"):
        borrow(font, SYSTEM["sys.menlo"][0].format(dstyle="-Bold" if int(weight) >= 600 else ""), KEYS)
    heavy = int(weight) >= 600
    ticks = INTER.format(style="Bold" if heavy else "Regular")
    if os.path.exists(ticks):
        borrow(font, ticks, TICKS)
    arrows = SYSTEM["sys.helvetica"][0].format(style="Bold" if heavy or family in ("barlowsc", "gabarito") else "Regular")
    if family == "newsreader":
        arrows = arrows.replace("Sans", "Serif")
    borrow(font, arrows, ARROWS, STAND_INS.get(family, (1.0, 1.0))[heavy])
    # A face without a minus writes it as a dash.
    for table in font["cmap"].tables:
        if table.isUnicode() and 0x2212 not in table.cmap and 0x2013 in table.cmap:
            table.cmap[0x2212] = table.cmap[0x2013]
    upm = font["head"].unitsPerEm
    want = [] if features == "-" else features.split("+")
    if want and "GSUB" in font and family in RAISES:
        # Asked for the way a browser asks, so that the font still sees its own letters round a sign when it raises it.
        ask(font["GSUB"].table, want)
    elif want and "GSUB" in font:
        table = font["GSUB"].table
        swaps = {}
        for tag in want:
            for record in table.FeatureList.FeatureRecord:
                if record.FeatureTag != tag:
                    continue
                for index in record.Feature.LookupListIndex:
                    for sub in table.LookupList.Lookup[index].SubTable:
                        sub = getattr(sub, "ExtSubTable", sub)
                        if sub.LookupType == 1:
                            for a, b in sub.mapping.items():
                                swaps.setdefault(a, b)
        for sub in font["cmap"].tables:
            if sub.isUnicode():
                for code, glyph in list(sub.cmap.items()):
                    seen = set()
                    while glyph in swaps and glyph not in seen:
                        seen.add(glyph)
                        glyph = swaps[glyph]
                    sub.cmap[code] = glyph
    if italic == "i" and "Italic" not in path and "Oblique" not in path and "glyf" in font:
        slant(font)
    track = int(track)
    if track:
        add = round(track * upm / 1000)
        for name, (advance, bearing) in list(font["hmtx"].metrics.items()):
            if advance:
                font["hmtx"].metrics[name] = (max(0, advance + add), bearing)
        for tag in ("HVAR", "hdmx", "VDMX", "LTSH"):
            if tag in font:
                del font[tag]
        if "GSUB" in font:
            for record in font["GSUB"].table.FeatureList.FeatureRecord:
                if record.FeatureTag in ("liga", "clig", "calt"):
                    record.Feature.LookupListIndex = []
                    record.Feature.LookupCount = 0
    hhea, os2 = font["hhea"], font["OS/2"]
    if (os2.fsSelection >> 7) & 1 or not (hhea.ascent or hhea.descent):
        asc, desc, gap = os2.sTypoAscender, -os2.sTypoDescender, os2.sTypoLineGap
    else:
        asc, desc, gap = hhea.ascent, -hhea.descent, hhea.lineGap
    natural = (asc, desc)
    lead = int(lead)
    if lead:
        # Never less than the line height, which the spec rounds to a thousandth: a hair short, and the host, which rounds
        # the leading above a line down to a whole pixel, draws the line one higher than a browser.
        whole = math.ceil((lead + 0.5) * upm / 1000)
        asc = round(asc + (whole - asc - desc) / 2)
        desc, gap = whole - asc, 0
    else:
        gap = 0
    hhea.ascent, hhea.descent, hhea.lineGap = asc, -desc, gap
    os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap = asc, -desc, gap
    # The letters' own height stays here, where the Linux host looks for it to share the leading out as a browser does.
    os2.usWinAscent, os2.usWinDescent = max(natural[0], 0), max(natural[1], 0)
    if os2.version < 4:
        for field in ("ulCodePageRange1", "ulCodePageRange2", "sxHeight", "sCapHeight", "usDefaultChar", "usMaxContext"):
            if not hasattr(os2, field):
                setattr(os2, field, 0)
        os2.usBreakChar = getattr(os2, "usBreakChar", 32)
        os2.version = 4
    os2.fsSelection |= 1 << 7
    name = "Rakt " + spec.replace(family, RESERVED.get(family, family)).replace("/", " ")
    for record in list(font["name"].names):
        if record.nameID in (1, 4, 16):
            record.string = name
        elif record.nameID == 6:
            record.string = re.sub(r"[^A-Za-z0-9-]", "", name)
        elif record.nameID in (3, 17, 21, 22, 25):
            font["name"].names.remove(record)
    font["name"].setName(name, 3, 3, 1, 0x409)
    trim(font, None if path.startswith((SRC, FACES)) else [c for a, b in KEEP for c in range(a, b + 1)])
    out = io.BytesIO()
    font.save(out)
    return out.getvalue()


def lying():
    """The cuts that lie in assets/fonts as files, by what the tables call them, which is in them."""
    out = {}
    for path in glob.glob(f"{OUT}/*_*_*_*_*_*.ttf"):
        with open(path, "rb") as f:
            font = f.read()
        family = os.path.basename(path).split("_")[0].replace("sys-", "sys.")
        spec = "/".join([family, *cuts.called(cuts.tables(font)[0][b"name"])[2:]])
        assert cuts.file_name(spec) + ".ttf" == os.path.basename(path), path
        out[spec] = font
    return out


def keep(made, have):
    """Puts the cuts `made` into the index `have` holds, and their letters beside it where those are not there."""
    folder = f"{OUT}/outlines"
    os.makedirs(folder, exist_ok=True)
    known = {}
    for path in glob.glob(f"{folder}/*.ttf"):
        with open(path, "rb") as f:
            known[f.read()] = os.path.basename(path)[:-4]
    for spec, font in sorted(made.items()):
        letters, right = cuts.letters(font, spec)
        if cuts.cut(letters, spec, right) != font:
            sys.exit(f"{spec} does not come out of its letters as it was")
        if letters not in known:
            family, weight, features, track, _, slant = spec.split("/")
            # With tracking a font has no ligatures.
            name = cuts.file_name(f"{family}/{weight}/{features}/{slant}") + ("_spaced" if int(track) else "")
            while name in known.values():
                name += "x"
            with open(f"{folder}/{name}.ttf", "wb") as f:
                f.write(letters)
            known[letters] = name
        have[cuts.file_name(spec)] = (spec, known[letters], right, cuts.told(font))


def main():
    specs = set()
    for path in glob.glob(f"{RAKT}/assets/themes/*/*.txt"):
        with open(path) as f:
            specs.update(line[2:].strip() for line in f if line.startswith("f "))
    have = cuts.Cuts(OUT).rows
    if "--files" in sys.argv:
        made = {spec: font for spec, font in lying().items() if have.get(cuts.file_name(spec), [0] * 4)[3] != cuts.told(font)}
    else:
        if "--only-add" not in sys.argv:
            have = {name: row for name, row in have.items() if row[0] in specs}
        todo = [s for s in sorted(specs) if cuts.file_name(s) not in have or "--force" in sys.argv]
        with ProcessPoolExecutor() as pool:
            made = dict(zip(todo, pool.map(cut, todo)))
    keep(made, have)
    used = {row[1] for row in have.values()}
    for path in glob.glob(f"{OUT}/outlines/*.ttf"):
        if os.path.basename(path)[:-4] not in used:
            os.remove(path)
    with open(f"{OUT}/outlines/index.txt", "w") as f:
        f.write("".join(f"{spec} {outline} {right} {told}\n" for _, (spec, outline, right, told) in sorted(have.items())))
    # What there is, for a look made on the spot to be set in the nearest of (raktui/core/sketch.blood).
    with open(f"{OUT}/faces.txt", "w") as f:
        f.write("".join(f"{name}\n" for name in sorted(have)))
    print(f"{len(have)} faces out of {len(used)} outlines, {len(made)} cut")


main()
