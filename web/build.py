#!/usr/bin/env python3
"""Builds the browser version: web/build.py [app ...] [--out DIR] [--no-wasm] [--names]

Each app is the package `web.<app>`, a WebAssembly module; `centre` where none is named. What else it needs beside it is
put there by its own `web/<app>/files.py DIR`, if it has one. Beside them go the page, its
scripts, the looks as one table file for each mode, the words of each language, and the fonts, which a page fetches only as it draws with them.

With --names every module and asset is there once more under a name that says what is in it, `centre.1a2b3c4d5e.wasm`, which a
server may let browsers keep for good; `names.json` has that name for every path, for `where` in js/page.js.

Many cuts of a letter differ in nothing but how high their lines are. Here each distinct one is there once, and
`fonts/index.json` says for every name which it is and how high it stands. With fontTools and brotli installed they are WOFF2
and in two files each: the letters most text is made of, and the rest. The letters a family has beyond those (tools/more.py) are
one file for all the cuts of a weight, which the page spaces out as the cut is.
"""

import argparse
import hashlib
import io
import json
import logging
import os
import pathlib
import shutil
import struct
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
WEB = ROOT / "web"
sys.path.insert(0, str(ROOT / "tools"))
import cuts

# Where the looks and fonts are: RaktUI's, or the few an app of one's own has gathered with tools/pack.py.
ASSETS = ROOT / "assets"

# The letters of a font's first file.
CORE = {*range(0x20, 0x7F), *map(ord, "\u00a0–—‘’“”…•·×−→←↑↓⌘⇧⌥⌃↵€£©°«»‹›✓✕")}
# Changed when the files are to be made anew.
CUT = "2" + "".join(map(chr, sorted(CORE)))


def areas():
    text = (ROOT / "raktui/parts/areas.blood").read_text()
    return [w.strip().strip('"') for w in text.split("= [", 1)[1].split("]", 1)[0].split(",") if w.strip()]


def pack(look, out):
    """One look's tables: each area's after a line `=<area>`, and the palettes and the manner of a look of one's own,
    or the tokens the roots are counted from."""
    parts = []
    for area in ["palettes", "manner", "given", *areas()]:
        file = look / f"{area}.txt"
        if file.exists():
            parts.append(f"={area}\n{file.read_text().rstrip()}\n")
    out.write_text("".join(parts))


def tables_of(data):
    at = {}
    for i in range(struct.unpack(">H", data[4:6])[0]):
        tag, _, start, length = struct.unpack(">4sIII", data[12 + i * 16:28 + i * 16])
        at[tag.decode()] = data[start:start + length]
    return at


def heights(t, name):
    """Of a font's lines, in ems, what FreeType makes of its tables: above and below the baseline, line to line, the box
    a letter is set in, a capital; and whether an installed font stands in for it, whose box rounds otherwise."""
    short = lambda table, at, kind="h": struct.unpack(">" + kind, t[table][at:at + 2])[0]
    em = short("head", 18, "H")
    os2 = "OS/2" in t
    up, down, gap = [short("OS/2", at) for at in (68, 70, 72)] if os2 and short("OS/2", 62, "H") & 128 else [short("hhea", at) for at in (4, 6, 8)]
    win = short("OS/2", 74, "H") if os2 else 0
    cap = short("OS/2", 88) if os2 and short("OS/2", 0, "H") >= 2 else 0
    over, under = (win, short("OS/2", 76, "H")) if win else (up, -down)
    installed = name.startswith("sys-") and not name.startswith("sys-helvetica_")
    return [round(n / em, 6) for n in (up, -down, max(up - down + gap, up - down), over, under, cap)] + [int(installed)]


def ranges(codes):
    """Code points as CSS writes them in `unicode-range`."""
    out = []
    for c in sorted(codes):
        if out and out[-1][1] == c - 1:
            out[-1][1] = c
        else:
            out.append([c, c])
    return ",".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in out)


def split(data):
    """A font's files by what is added to its name, and the letters of the second: what most text is made of, and the rest,
    which a page fetches once a letter asks for it."""
    try:
        from fontTools import subset
    except ImportError:
        return {".ttf": data}, ""
    logging.getLogger("fontTools").setLevel(logging.ERROR)
    options = subset.Options(layout_features=["*"], flavor="woff2", hinting=False, notdef_outline=True, name_IDs=[])
    has = {c for c in subset.load_font(io.BytesIO(data), options).getBestCmap() if c >= 0x20}

    def cut(codes):
        font = subset.load_font(io.BytesIO(data), options)
        s = subset.Subsetter(options)
        s.populate(unicodes=codes)
        s.subset(font)
        out = io.BytesIO()
        subset.save_font(font, out, options)
        return out.getvalue()

    if not has >= set(range(0x21, 0x7F)):
        return {".woff2": cut(has)}, ""
    return {".woff2": cut(has & CORE), "-more.woff2": cut(has - CORE)}, ranges(has - CORE)


def wider(out, name, far, more):
    """Where in `far` the file with the other letters of the cut called `name` is, or -1. As `part_more` in
    pkg/ui/linux/parts_linux.h finds it."""
    parts = name.split("_")
    if len(parts) != 6:
        return -1
    family, weight, features, _, _, slant = parts
    file = f"{family}_{weight}_{'alt' if family == 'inter' and 'cv11' in features else '-'}_{slant}.ttf"
    source = ASSETS / "fonts/more" / file
    if not source.exists():
        return -1
    files = [f for f, _ in far]
    if file not in files:
        try:
            from fontTools.ttLib import TTFont
        except ImportError:
            return -1
        (out / "more").mkdir(exist_ok=True)
        shutil.copy(source, out / "more" / file)
        letters = ranges(TTFont(source, lazy=True).getBestCmap())
        if letters not in more:
            more.append(letters)
        far.append([file, more.index(letters)])
        return len(far) - 1
    return files.index(file)


def fonts(out, kept):
    """Splits every distinct font once; `kept` is where the pieces stay for the next time."""
    kept.mkdir(parents=True, exist_ok=True)
    shutil.rmtree(out, ignore_errors=True)
    out.mkdir()
    index, made, more, far = {}, {}, [], []
    every = cuts.Cuts(ASSETS / "fonts")
    for name in every.names():
        data = every.read(name)
        t = tables_of(data)
        key = hashlib.sha256(CUT.encode())
        for tag in sorted(t):
            if tag not in ("head", "hhea", "OS/2", "name", "post"):
                key.update(tag.encode() + t[tag])
        key = key.hexdigest()[:16]
        if key not in made:
            note = kept / f"{key}.json"
            if not note.exists():
                files, rest = split(data)
                for end, part in files.items():
                    (kept / (key + end)).write_bytes(part)
                note.write_text(json.dumps([[key + end for end in files], rest]))
            files, rest = json.loads(note.read_text())
            for part in files:
                shutil.copy(kept / part, out)
            if rest and rest not in more:
                more.append(rest)
            made[key] = [files[0], more.index(rest) if rest else -1]
        index[name] = [*made[key], *heights(t, f"{name}.ttf"), wider(out, name, far, more)]
    (out / "index.json").write_text(json.dumps({"core": ranges(CORE), "more": more, "far": far, "fonts": index}, separators=(",", ":")))
    shutil.copytree(ASSETS / "fonts/licenses", out / "licenses")


def named(out):
    """Copies the modules and assets to names with their content's hash in them, and says in names.json which is which."""
    before = json.loads((out / "names.json").read_text()) if (out / "names.json").exists() else {}
    for name in before.values():
        (out / name).unlink(missing_ok=True)
    names = {}
    for file in sorted([*out.glob("*.wasm"), *(out / "assets").rglob("*")]):
        if file.is_file() and "licenses" not in file.parts:
            to = file.with_name(f"{file.stem}.{hashlib.sha256(file.read_bytes()).hexdigest()[:10]}{file.suffix}")
            shutil.copy(file, to)
            names[file.relative_to(out).as_posix()] = to.relative_to(out).as_posix()
    (out / "names.json").write_text(json.dumps(names, separators=(",", ":")))


def around(out, given=ASSETS):
    """Puts the scripts, the looks in `given` and their fonts in `out`."""
    global ASSETS
    ASSETS = given
    shutil.copytree(WEB / "js", out / "js", dirs_exist_ok=True)
    assets = out / "assets"
    (assets / "looks").mkdir(parents=True, exist_ok=True)
    for look in sorted((ASSETS / "themes").iterdir()):
        pack(look, assets / "looks" / f"{look.name}.txt")
    # What a look made on the spot is worked out from.
    for base in sorted((ASSETS / "roots").glob("lumen-*")):
        pack(base, assets / "looks" / f"roots-{base.name}.txt")
    shutil.copy(ASSETS / "emoji.rgba", assets)
    for more in ("samples", "words", "icons", "letters"):
        if (ASSETS / more).exists():
            shutil.copytree(ASSETS / more, assets / more, dirs_exist_ok=True)
    fonts(assets / "fonts", ROOT / ".artifacts/web-fonts" if given != ROOT / "assets" else out.parent / "web-fonts")


def has_blood():
    """Says what to do where the compiler is not found."""
    if not shutil.which("blood"):
        sys.exit("There is no `blood` on the path. README.md says under \"Try it\" how to get it, and where it lies once installed.")


def module(package, to, root=ROOT):
    """Builds the package of a page into one WebAssembly module."""
    has_blood()
    env = dict(os.environ)
    if shutil.which("clang-20"):
        env.setdefault("BLOOD_CC", "clang-20")
    subprocess.run(["blood", "build", package, "--emit", "cdylib", "--target", "wasm32-unknown-unknown", "--opt", "z", "-o", str(to)], cwd=root, env=env, check=True)


def main():
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("apps", nargs="*", default=["centre"])
    args.add_argument("--out", type=pathlib.Path, default=ROOT / ".artifacts/web")
    args.add_argument("--no-wasm", action="store_true", help="only the files around the modules")
    args.add_argument("--names", action="store_true", help="also under names that say what is in them")
    a = args.parse_args()
    a.out.mkdir(parents=True, exist_ok=True)

    for page in WEB.glob("*.html"):
        shutil.copy(page, a.out)
    around(a.out)
    assets = a.out / "assets"
    (assets / "cells.txt").write_text("".join(f"={f.stem}\n{f.read_text().rstrip()}\n" for f in sorted((ROOT / "assets/cells").glob("*.txt"))))
    shutil.copy(ROOT / "assets/fonts/faces.txt", assets / "fonts")
    if a.no_wasm:
        if a.names:
            named(a.out)
        return

    for app in a.apps:
        module(f"web.{app}", a.out / f"{app}.wasm")
        more = WEB / app / "files.py"
        if more.exists():
            subprocess.run([sys.executable, str(more), str(a.out)], cwd=ROOT, check=True)
    if a.names:
        named(a.out)


if __name__ == "__main__":
    main()
