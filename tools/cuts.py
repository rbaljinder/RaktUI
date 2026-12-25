#!/usr/bin/env python3
"""Makes the cuts a look is drawn with out of the outlines they share.

A cut is a font file for a family, a weight, its features, what is between the letters, the height of a line and the slant, all in its name:
`inter_600_tnum_-11_1300_-.ttf`. Those that differ only in the spacing, the line or the name have the same letters, so the repository holds
the letters once, in `assets/fonts/outlines`, and `index.txt` there says for every cut which they are. A look makes the cuts it wants the
first time it is loaded (raktui/core/cuts.blood); this makes the same files, byte for byte, for the tools and for a folder nothing can be
written to later.

    python3 tools/cuts.py                         all of them, as files in assets/fonts, 100 MB
    python3 tools/cuts.py barlow_500_-_0_0_-      only this one
    python3 tools/cuts.py --check                 whether each comes out as the index says it does

A line of the index: the cut as the theme tables name it, the file of its letters, the least room right of a letter, and the sum in the
font's `head`, which is a sum over the whole file.
"""
import argparse, os, struct, sys

FONTS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets/fonts")


def file_name(spec):
    """The name of a cut's file, without its ending."""
    return spec.replace("/", "_").replace("sys.", "sys-").replace("+", "")


def tables(font):
    """The tables of a font file by name, and its directory: name, sum, place and length."""
    rows = [struct.unpack(">4sIII", font[12 + 16 * i:28 + 16 * i]) for i in range(struct.unpack(">H", font[4:6])[0])]
    return {tag: font[at:at + size] for tag, _, at, size in rows}, rows


def total(data):
    """A font's sum of `data`: of its whole words."""
    data += bytes(-len(data) % 4)
    return sum(struct.unpack(f">{len(data) // 4}I", data)) & 0xFFFFFFFF


def rebuilt(font, changed):
    """`font` with the tables in `changed` in place of its own, in the order they stand in it."""
    have, rows = tables(font)
    have.update(changed)
    have[b"head"] = have[b"head"][:8] + bytes(4) + have[b"head"][12:]
    place, body, at = {}, [], 12 + 16 * len(rows)
    for tag, *_ in sorted(rows, key=lambda r: r[2]):
        place[tag] = at
        body.append(have[tag] + bytes(-len(have[tag]) % 4))
        at += len(body[-1])
    sums = {tag: total(have[tag]) if tag in changed else was for tag, was, *_ in rows}
    top = font[:12] + b"".join(struct.pack(">4sIII", tag, sums[tag], place[tag], len(have[tag])) for tag, *_ in rows)
    left = (0xB1B0AFBA - total(top) - sum(sums.values())) & 0xFFFFFFFF
    whole = top + b"".join(body)
    return whole[:place[b"head"] + 8] + struct.pack(">I", left) + whole[place[b"head"] + 12:]


def called(table):
    """What a font's `name` table calls it, as the words of that name."""
    many, at = struct.unpack(">HH", table[2:6])
    for i in range(many):
        platform, _, _, kind, size, off = struct.unpack(">6H", table[6 + 12 * i:18 + 12 * i])
        if kind == 1:
            return table[at + off:at + off + size].decode("ascii" if platform == 1 else "utf-16-be").split(" ")


def renamed(table, name):
    """The table with the font called `name`."""
    many, at = struct.unpack(">HH", table[2:6])
    plain = "".join(c for c in name if c.isascii() and c.isalnum() or c == "-")
    rows, said, place = b"", b"", {}
    for i in range(many):
        platform, coding, tongue, kind, size, off = struct.unpack(">6H", table[6 + 12 * i:18 + 12 * i])
        words = table[at + off:at + off + size]
        if kind in (1, 3, 4, 6, 16):
            words = (plain if kind == 6 else name).encode("ascii" if platform == 1 else "utf-16-be")
        if words not in place:
            place[words] = len(said)
            said += words
        rows += struct.pack(">6H", platform, coding, tongue, kind, len(words), place[words])
    return struct.pack(">3H", 0, many, 6 + 12 * many) + rows + said


def halves(n, d):
    """n / d to the nearest whole number, and to the even one where it lies between two."""
    q, r = divmod(n, d)
    return q + (2 * r > d or 2 * r == d and q % 2)


def spaced(have, add):
    """`hhea` and `hmtx` with every letter `add` units wider. A mark that has no width gets none."""
    head, rows = bytearray(have[b"hhea"]), have[b"hmtx"]
    wide, many = struct.unpack(">H", head[34:36])[0], struct.unpack(">H", have[b"maxp"][4:6])[0]
    each = [struct.unpack(">Hh", rows[4 * i:4 * i + 4]) for i in range(wide)]
    each += [(each[-1][0], *struct.unpack(">h", rows[i:i + 2])) for i in range(4 * wide, 4 * wide + 2 * (many - wide), 2)]
    each = [(max(0, a + add) if a else 0, left) for a, left in each]
    # The width of the last ones is written once.
    wide = many
    while wide > 1 and each[wide - 2][0] == each[-1][0]:
        wide -= 1
    head[10:12] = struct.pack(">H", max(a for a, _ in each))
    head[34:36] = struct.pack(">H", wide)
    return bytes(head), b"".join(struct.pack(">Hh", *e) for e in each[:wide]) + b"".join(struct.pack(">h", left) for _, left in each[wide:])


def cut(outline, spec, right):
    """The font file of the cut `spec`, out of the letters in the font file `outline`."""
    family, weight, features, track, lead, slant = spec.split("/")
    have, _ = tables(outline)
    em, new = struct.unpack(">H", have[b"head"][18:20])[0], {}
    head = have[b"hhea"]
    if int(track):
        head, new[b"hmtx"] = spaced(have, halves(int(track) * em, 1000))
    head = head[:14] + struct.pack(">h", right) + head[16:]
    if int(lead):
        up, down = struct.unpack(">hh", head[4:8])
        # A hair more than the line, which the name rounds to a thousandth, as tools/fonts.py says.
        whole = -(-(2 * int(lead) + 1) * em // 2000)
        up = halves(up + whole + down, 2)
        line = struct.pack(">hh", up, up - whole)
        head = head[:4] + line + head[8:]
        new[b"OS/2"] = have[b"OS/2"][:68] + line + have[b"OS/2"][72:]
    new[b"hhea"] = head
    new[b"name"] = renamed(have[b"name"], " ".join(["Rakt", called(have[b"name"])[1], weight, features, track, lead, slant]))
    return rebuilt(outline, new)


def letters(font, spec):
    """What `cut` was given to make `font`, the cut `spec`: its letters alone, and the least room right of one."""
    _, _, _, track, lead, _ = spec.split("/")
    have, _ = tables(font)
    em, head, new = struct.unpack(">H", have[b"head"][18:20])[0], have[b"hhea"], {}
    if int(track):
        head, new[b"hmtx"] = spaced(have, -halves(int(track) * em, 1000))
    right = struct.unpack(">h", head[14:16])[0]
    head = head[:14] + bytes(2) + head[16:]
    if int(lead):
        # tools/fonts.py leaves the letters' own height here.
        up, down = struct.unpack(">HH", have[b"OS/2"][74:78])
        head = head[:4] + struct.pack(">hh", up, -down) + head[8:]
        new[b"OS/2"] = have[b"OS/2"][:68] + head[4:8] + have[b"OS/2"][72:]
    new[b"hhea"], new[b"name"] = head, renamed(have[b"name"], f"Rakt {called(have[b'name'])[1]}")
    return rebuilt(font, new), right


def told(font):
    """The sum of a whole font file, as it stands in it."""
    return tables(font)[0][b"head"][8:12].hex()


class Cuts:
    """The fonts of a folder by the names of their files, whether they lie there or are to be made."""

    def __init__(self, folder=FONTS):
        self.folder, self.rows, self.kept = str(folder), {}, {}
        index = f"{self.folder}/outlines/index.txt"
        if os.path.exists(index):
            with open(index) as f:
                for spec, outline, right, sum_ in (line.split() for line in f):
                    self.rows[file_name(spec)] = (spec, outline, int(right), sum_)

    def names(self):
        """All there are, without `.ttf`: those of the index, or the files where there is none, as in what tools/pack.py gathers."""
        have = {n[:-4] for n in os.listdir(self.folder) if n.endswith(".ttf")}
        # In the order of the files.
        return sorted(({n for n in have if n.startswith("rakt-icons")} | set(self.rows)) if self.rows else have, key=lambda n: f"{n}.ttf")

    def outline(self, name):
        if name not in self.kept:
            with open(f"{self.folder}/outlines/{name}.ttf", "rb") as f:
                self.kept[name] = f.read()
        return self.kept[name]

    def read(self, name):
        """The bytes of `name`."""
        if name in self.rows:
            spec, outline, right, _ = self.rows[name]
            return cut(self.outline(outline), spec, right)
        with open(f"{self.folder}/{name}.ttf", "rb") as f:
            return f.read()

    def has(self, name):
        return name in self.rows or os.path.exists(f"{self.folder}/{name}.ttf")


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("name", nargs="*")
    ask.add_argument("--check", action="store_true")
    want = ask.parse_args()
    have = Cuts()
    if want.check:
        wrong = [n for n, row in have.rows.items() if told(have.read(n)) != row[3]]
        kept = {n[:-4] for n in os.listdir(f"{FONTS}/outlines") if n.endswith(".ttf")}
        lost = sorted(kept ^ {row[1] for row in have.rows.values()})
        with open(f"{FONTS}/faces.txt") as f:
            listed = f.read().split()
        if wrong or lost or listed != sorted(have.rows):
            sys.exit(f"not as the index says: {', '.join([*wrong, *lost][:8]) or 'faces.txt'}")
        print(f"{len(have.rows)} cuts out of {len(kept)} outlines, as they should be")
        return
    names = [n.removesuffix(".ttf") for n in want.name] or list(have.rows)
    for name in names:
        if name not in have.rows:
            sys.exit(f"{name} is not in {FONTS}/outlines/index.txt")
        with open(f"{FONTS}/{name}.ttf.new", "wb") as f:
            f.write(have.read(name))
        os.replace(f"{FONTS}/{name}.ttf.new", f"{FONTS}/{name}.ttf")
    print(f"{len(names)} cuts made in {FONTS}")


if __name__ == "__main__":
    main()
