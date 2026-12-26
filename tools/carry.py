#!/usr/bin/env python3
"""Writes a look down as Blood source, so that an app has it inside its program and needs no folder beside it.

    python3 tools/carry.py ../app workshop                 light and dark, every palette
    python3 tools/carry.py ../app workshop --mode light
    python3 tools/carry.py ../app workshop --words de,fr   RaktUI's own words in those languages
    python3 tools/carry.py ../app workshop --more          the letters of Polish, Turkish, Russian and their like, where the look has them
    python3 tools/carry.py ../app lumen --base             to put a look of the app's own on with `raktui.dress`
    python3 tools/carry.py ../app lumen --base --family newsreader     and a family that look is set in and its base is not

It writes `carried.blood` into the app's folder. In place of `raktui.Theme.load("assets", …)` the app says

    raktui.Theme.load(carried.folder()?, "workshop", "cobalt", .Light)?

`folder` lays the look out in the reader's cache folder, the first time only, since Blood's toolkit opens letters from files. The app's
package needs `caps: [.Env, .Fs]` for that. Letters the look has none of come from the system, as they always do.
"""
import argparse, hashlib, pathlib, re, struct, sys, zlib

import pack

ASSETS = pathlib.Path(pack.ASSETS)


def pieces(face):
    """A font file cut up at its tables: the cuts of a letter differ in a few of them only."""
    tables = sorted(struct.unpack(">4sIII", face[12 + 16 * i:28 + 16 * i])[2:] + (face[12 + 16 * i:16 + 16 * i],) for i in range(struct.unpack(">H", face[4:6])[0]))
    out, at = [(b"", face[:tables[0][0]])], tables[0][0]
    for i, (start, size, tag) in enumerate(tables):
        end = tables[i + 1][0] if i + 1 < len(tables) else len(face)
        # `head` has a sum of the whole file in it, which nobody here reads.
        body = face[at:end]
        out.append((tag, body[:8] + bytes(4) + body[12:] if tag == b"head" else body))
        at = end
    return out


def files(want):
    """What the app has to have, by name, each as its pieces with what kind they are."""
    out, faces = {}, set(p.name for p in (ASSETS / "fonts").glob("rakt-*.ttf"))
    for look in want.look:
        for mode in [want.mode] if want.mode else ["light", "dark"]:
            for kind in ["themes", "roots"] if want.base else ["themes"]:
                folder = ASSETS / kind / f"{look}-{mode}"
                if kind == "roots":
                    pack.roots(look, mode)
                for file in sorted(folder.iterdir()):
                    out[f"{kind}/{folder.name}/{file.name}"] = [(kind.encode(), file.read_bytes())]
            faces |= pack.faces(ASSETS / "themes" / f"{look}-{mode}")
    for name in want.family:
        faces |= pack.family(name)
    for name in sorted(faces | (pack.more(faces) if want.more else set())):
        out[f"fonts/{name}"] = pieces(pack.read(name))
    for code in want.words.split(",") if want.words else []:
        file = ASSETS / "words" / f"{code}.json"
        if not file.exists():
            sys.exit(f"RaktUI has no words in {code}.")
        out[f"words/{file.name}"] = [(b"words", file.read_bytes())]
    for name in pack.slanted(faces):
        out[f"letters/{name}"] = [(b"letters", (ASSETS / "letters" / name).read_bytes())]
    out["emoji.rgba"] = [(b"emoji", (ASSETS / "emoji.rgba").read_bytes())]
    for file in sorted((ASSETS / "fonts/licenses").iterdir()):
        out[f"fonts/licenses/{file.name}"] = [(b"licence", file.read_bytes())]
    return out


# Blood holds no more than a mebibyte in one constant.
MOST = 1 << 20


def literal(body):
    """These bytes as Blood writes them: letters as they are, the rest by its number."""
    said = {ord('"'): '\\"', ord("\\"): "\\\\", ord("$"): "\\x24"}
    return 'b"' + "".join(said.get(b) or (chr(b) if 32 <= b < 127 else f"\\x{b:02x}") for b in body) + '"'


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("app", type=pathlib.Path)
    ask.add_argument("look", nargs="+", choices=pack.LOOKS, metavar="look")
    ask.add_argument("--mode", choices=["light", "dark"])
    ask.add_argument("--words", metavar="de,fr")
    ask.add_argument("--more", action="store_true")
    ask.add_argument("--base", action="store_true")
    ask.add_argument("--family", action="append", default=[])
    want = ask.parse_args()
    told = want.app / "package.blood"
    if not told.exists():
        sys.exit(f"{want.app} is no Blood package: there is no package.blood in it.")
    name = re.search(r'name: "([\w.]+)"', told.read_text())[1]

    have = files(want)
    # Alike beside alike: they pack much smaller so.
    every = sorted({piece for parts in have.values() for piece in parts})
    place = {piece: i for i, piece in enumerate(every)}
    head = [" ".join(str(len(body)) for _, body in every)] + [f"f {file} " + " ".join(str(place[p]) for p in parts) for file, parts in have.items()]
    plain = "\n".join(head).encode() + b"\n\n" + b"".join(body for _, body in every)
    squeeze = zlib.compressobj(9, zlib.DEFLATED, -15)
    packed = squeeze.compress(plain) + squeeze.flush()
    called = f"{'-'.join(want.look)}-{hashlib.sha256(plain).hexdigest()[:12]}"
    said = " ".join(sys.argv[2:])
    cuts = [packed[i:i + MOST] for i in range(0, len(packed), MOST)]
    consts = "\n".join(f"const PACK_{i + 1}: [u8; {len(c)}] = {literal(c)}" for i, c in enumerate(cuts))
    joined = "\n".join(f"    pack.push_bytes(PACK_{i + 1})" for i in range(len(cuts)))
    (want.app / "carried.blood").write_text(f'''/// The look of this app, inside the program. Written by RaktUI's tools/carry.py ({said}); do not edit.
namespace {name}.carried

{consts}

/// Where the look lies as files: what `raktui.Theme.load` takes for `assets`.
pub fn folder() -> str needs {{ std.sys.Env, std.sys.Fs }} fails {{ std.sys.IoError, std.Malformed }} {{
    let pack: Vec<u8> = Vec.with_capacity<u8>({len(packed)})
{joined}
    raktui.unpack_bytes(pack, "{called}", std.sys.cache_dir() ?? std.sys.temp_dir())?
}}
''')
    laid = sum(len(body) for parts in have.values() for _, body in parts)
    print(f"{want.app}/carried.blood: {len(have)} files, {laid / 1e6:.1f} MB, {len(packed) / 1e6:.2f} MB packed")


main()
