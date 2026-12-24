#!/usr/bin/env python3
"""Gathers what an app has to ship: the tables of the looks it wears, the faces they name, and the fonts' licences.

    python3 tools/pack.py ../app/assets workshop            one look, light and dark, every palette
    python3 tools/pack.py ../app/assets workshop parlor
    python3 tools/pack.py ../app/assets workshop --mode light

All the looks together are 80 MB; one is a few. The folder is what the app hands to `raktui.Theme.load`. Files already in it
stay, so a second look can be added later.
"""
import argparse, os, shutil, sys

ASSETS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets")
LOOKS = sorted({name.rsplit("-", 1)[0] for name in os.listdir(f"{ASSETS}/themes")})


def faces(folder):
    """The font files the tables in `folder` name."""
    out = set()
    for name in os.listdir(folder):
        with open(f"{folder}/{name}") as table:
            out.update(face(line[2:].strip()) for line in table if line.startswith("f "))
    return out


def face(spec):
    return spec.replace("/", "_").replace("sys.", "sys-").replace("+", "") + ".ttf"


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("to")
    ask.add_argument("look", nargs="+", choices=LOOKS)
    ask.add_argument("--mode", choices=["light", "dark"])
    want = ask.parse_args()
    fonts = {name for name in os.listdir(f"{ASSETS}/fonts") if name.startswith("rakt-icons")}
    for look in want.look:
        for mode in [want.mode] if want.mode else ["light", "dark"]:
            folder = f"{ASSETS}/themes/{look}-{mode}"
            shutil.copytree(folder, f"{want.to}/themes/{look}-{mode}", dirs_exist_ok=True)
            fonts |= faces(folder)
    os.makedirs(f"{want.to}/fonts", exist_ok=True)
    missing = [name for name in sorted(fonts) if not os.path.exists(f"{ASSETS}/fonts/{name}")]
    if missing:
        sys.exit(f"not cut yet, run tools/fonts.py: {', '.join(missing[:5])}")
    for name in fonts:
        shutil.copyfile(f"{ASSETS}/fonts/{name}", f"{want.to}/fonts/{name}")
    shutil.copytree(f"{ASSETS}/fonts/licenses", f"{want.to}/fonts/licenses", dirs_exist_ok=True)
    shutil.copyfile(f"{ASSETS}/emoji.rgba", f"{want.to}/emoji.rgba")
    size = sum(os.path.getsize(os.path.join(root, name)) for root, _, names in os.walk(want.to) for name in names)
    print(f"{want.to}: {len(fonts)} faces, {size / 1e6:.1f} MB")


main()
