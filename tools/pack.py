#!/usr/bin/env python3
"""Gathers what an app has to ship: the tables of the looks it wears, the faces they name, and the fonts' licences.

    python3 tools/pack.py ../app/assets workshop            one look, light and dark, every palette
    python3 tools/pack.py ../app/assets workshop parlor
    python3 tools/pack.py ../app/assets workshop --mode light
    python3 tools/pack.py ../app/assets lumen --base                         to put a look of the app's own on with `raktui.dress`
    python3 tools/pack.py ../app/assets lumen --base --family newsreader     and a family that look is set in and its base is not

All the looks together are 70 MB, and 100 more once every cut of a letter is made (tools/cuts.py); one is a few. To have one inside the program instead: tools/carry.py. The folder is what the app hands to `raktui.Theme.load`. Files already in it
stay, so a second look can be added later.
"""
import argparse, os, shutil, sys

import cuts

ASSETS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets")
LOOKS = sorted({name.rsplit("-", 1)[0] for name in os.listdir(f"{ASSETS}/themes")})


def faces(folder):
    """The font files the tables in `folder` name."""
    out = set()
    for name in os.listdir(folder):
        with open(f"{folder}/{name}") as table:
            out.update(face(line[2:].strip()) for line in table if line.startswith("f "))
    return out


def more(faces):
    """The files with the rest of their letters, those of Polish, Turkish, Russian and their like: a host looks for them in `fonts/more`."""
    out = set()
    for name in faces:
        parts = name[:-4].split("_")
        if len(parts) == 6:
            forms = "alt" if parts[0] == "inter" and "cv11" in parts[2] else "-"
            out.add(f"more/{parts[0]}_{parts[1]}_{forms}_{parts[5]}.ttf")
    return {name for name in out if os.path.exists(f"{ASSETS}/fonts/{name}")}


def face(spec):
    return cuts.file_name(spec) + ".ttf"


def slanted(faces):
    """The files with the letters a whiteboard draws slanted: in handwriting, and in the fonts of a look, at any weight there is."""
    have = sorted(os.listdir(f"{ASSETS}/letters"))
    families = {name.split("_")[0] + "_" for name in faces if not name.startswith("rakt-")}
    return ["hand.txt", *[name for name in have if any(name.startswith(family) for family in families)]]


def roots(look, mode):
    """The folder that says what each number of a base hangs on, for `raktui.dress`."""
    folder = f"{ASSETS}/roots/{look}-{mode}"
    if not os.path.exists(folder):
        sys.exit(f"{look} is not a base. These are: {', '.join(sorted({name.rsplit('-', 1)[0] for name in os.listdir(f'{ASSETS}/roots')}))}.")
    return folder


def family(name):
    """Every cut there is of a family, to set a look's own letters in the nearest."""
    all = [n + ".ttf" for n in HAVE.names()]
    out = {n for n in all if n.startswith(name + "_")}
    if not out:
        sys.exit(f"There is no family {name}. These are: {', '.join(sorted({n.split('_')[0] for n in all if '_' in n}))}.")
    return out


HAVE = cuts.Cuts(f"{ASSETS}/fonts")


def there(name):
    return HAVE.has(name[:-4])


def read(name):
    """The bytes of a font file, which may have to be made first."""
    return HAVE.read(name[:-4])


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("to")
    ask.add_argument("look", nargs="+", choices=LOOKS)
    ask.add_argument("--mode", choices=["light", "dark"])
    ask.add_argument("--base", action="store_true", help="also what `raktui.dress` reads, for a look of the app's own that starts from this one")
    ask.add_argument("--family", action="append", default=[], help="also every cut of this family of letters")
    want = ask.parse_args()
    fonts = {name for name in os.listdir(f"{ASSETS}/fonts") if name.startswith("rakt-")}
    for look in want.look:
        for mode in [want.mode] if want.mode else ["light", "dark"]:
            folder = f"{ASSETS}/themes/{look}-{mode}"
            shutil.copytree(folder, f"{want.to}/themes/{look}-{mode}", dirs_exist_ok=True)
            fonts |= faces(folder)
            if want.base:
                shutil.copytree(roots(look, mode), f"{want.to}/roots/{look}-{mode}", dirs_exist_ok=True)
    for name in want.family:
        fonts |= family(name)
    fonts |= more(fonts)
    os.makedirs(f"{want.to}/fonts/more", exist_ok=True)
    missing = [name for name in sorted(fonts) if not there(name)]
    if missing:
        sys.exit(f"not cut yet, run tools/fonts.py: {', '.join(missing[:5])}")
    for name in fonts:
        with open(f"{want.to}/fonts/{name}", "wb") as f:
            f.write(read(name))
    os.makedirs(f"{want.to}/letters", exist_ok=True)
    for name in slanted(fonts):
        shutil.copyfile(f"{ASSETS}/letters/{name}", f"{want.to}/letters/{name}")
    shutil.copytree(f"{ASSETS}/fonts/licenses", f"{want.to}/fonts/licenses", dirs_exist_ok=True)
    shutil.copyfile(f"{ASSETS}/emoji.rgba", f"{want.to}/emoji.rgba")
    size = sum(os.path.getsize(os.path.join(root, name)) for root, _, names in os.walk(want.to) for name in names)
    print(f"{want.to}: {len(fonts)} faces, {size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
