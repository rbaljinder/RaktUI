#!/usr/bin/env python3
"""Measures the words of the last comparison (tools/compare.mjs) one line at a time: where each stands, how wide it runs and
how heavy it is, against mistri's. `wrong` in tools/measure.py forgives a shift of one pixel; here one pixel counts.

    python3 tools/type.py [checks.json ...]        the lines that are off, worst first, looks gathered
    MOST=200 python3 tools/type.py                 as many rows
    SHOW=24 python3 tools/type.py                  also writes the first 24, ours over mistri's, to .artifacts/type.png

`down` and `right` are the device pixels (half points at 2x) ours stands lower or further along, `wide` how much further its
ink runs, `ink` how much more of it there is, `left` what still differs when the two are laid over each other."""
import collections, json, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
MOST = int(os.environ.get("MOST", 80))
SHOW = int(os.environ.get("SHOW", 0))
REACH = 4


def grey(path):
    return np.asarray(Image.open(path).convert("L"), dtype=np.int16)


def ink(a):
    """How far each pixel is from the ground the line stands on, which is the commonest value."""
    return np.abs(a - np.bincount(a.ravel().clip(0, 255)).argmax())


def ends(a):
    on = np.flatnonzero((a > 40).any(0))
    return (on[0], on[-1]) if len(on) else None


def line(ours, theirs, box):
    """(down, right, wide, ink, left), or None where nothing is drawn or the two are as good as the same."""
    x0, y0, x1, y1 = box
    a, b = ours[y0:y1, x0:x1], theirs[y0:y1, x0:x1]
    if a.shape != b.shape or min(a.shape) < 4:
        return None
    ia, ib = ink(a), ink(b)
    all_ink = max(int(ib.sum()), 1)
    if all_ink < 400 or np.abs(a - b).sum() / all_ink < 0.12:
        return None
    best = None
    big = ours[max(0, y0 - REACH):y1 + REACH, max(0, x0 - REACH):x1 + REACH]
    oy, ox = min(REACH, y0), min(REACH, x0)
    for dy in range(-REACH, REACH + 1):
        for dx in range(-REACH, REACH + 1):
            top, side = oy + dy, ox + dx
            if top < 0 or side < 0:
                continue
            c = big[top:top + b.shape[0], side:side + b.shape[1]]
            if c.shape != b.shape:
                continue
            apart = int(np.abs(c - b).sum())
            if best is None or (apart, abs(dx) + abs(dy)) < best[0]:
                best = ((apart, abs(dx) + abs(dy)), dy, dx, c)
    (apart, _), dy, dx, c = best
    ea, eb = ends(ink(c)), ends(ib)
    wide = (ea[1] - ea[0]) - (eb[1] - eb[0]) if ea and eb else 0
    return dy, dx, wide, int(ink(c).sum()) / all_ink - 1, apart / all_ink


def show(rows):
    """One picture of the worst of each row, enlarged four times: ours over mistri's."""
    pairs = []
    for name, (x0, y0, x1, y1) in rows:
        at = (x0 - 16, y0 - 12, min(x1 + 16, x0 + 230), y1 + 12)
        both = [Image.open(f"{name}.{side}.png").convert("RGB").crop(at) for side in ("ours", "theirs")]
        w, h = both[0].size
        out = Image.new("RGB", (w * 4, h * 8 + 6), (255, 0, 255))
        for i, one in enumerate(both):
            out.paste(one.resize((w * 4, h * 4), 0), (0, i * (h * 4 + 6)))
        pairs.append(out)
    lines, line, wide = [], [], 0
    for one in pairs:
        if line and wide + one.width > 2000:
            lines, line, wide = lines + [line], [], 0
        line.append(one)
        wide += one.width + 12
    lines.append(line)
    sheet = Image.new("RGB", (2000, sum(max(o.height for o in l) + 12 for l in lines)))
    y = 0
    for l in lines:
        x = 0
        for one in l:
            sheet.paste(one, (x, y))
            x += one.width + 12
        y += max(o.height for o in l) + 12
    sheet.save(os.path.join(HERE, "../.artifacts/type.png"))


def main():
    files = sys.argv[1:] or [os.path.join(HERE, "../.artifacts/compare/checks.json")]
    found, count, tally, looks_of = collections.defaultdict(list), 0, collections.Counter(), collections.defaultdict(collections.Counter)
    for file in files:
        job = json.load(open(file))
        for check in job["checks"]:
            ours, theirs = (grey(f"{job['dir']}/{check['name']}.{side}.png") for side in ("ours", "theirs"))
            for cell, words, x, y, w, h, font in check.get("words", []):
                count += 1
                box = (max(0, round(x * 2) - 2), max(0, round(y * 2)), min(theirs.shape[1], round((x + w) * 2) + 2), min(theirs.shape[0], round((y + h) * 2)))
                got = line(ours, theirs, box)
                if got is None:
                    continue
                down, right, wide, more, left = got
                kinds = [k for k, on in (("down", down), ("right", right), ("wide", abs(wide) > 1), ("ink", abs(more) > 0.08), ("left", left > 0.3)) if on]
                if not kinds:
                    continue
                tally.update(kinds)
                looks_of[check["look"]].update(kinds + ["off"])
                found[(check["area"], cell, words)].append((abs(down) * 2 + abs(right) + min(abs(wide), 8) + (left > 0.3) * left * 4 + (abs(more) > 0.08) * 1, down, right, wide, more, left, check["look"] + "-" + check["mode"], font, f"{job['dir']}/{check['name']}", box))
    rows = sorted(found.items(), key=lambda kv: -max(v[0] for v in kv[1]))
    for (area, cell, words), all_of in rows[:MOST]:
        _, down, right, wide, more, left, where, font, *_ = max(all_of)
        looks = " ".join(sorted({v[6].replace("-light", "").replace("-dark", "*") for v in all_of}))
        print(f"{area + '/' + cell:28.28} {words:26.26} down {down:+d} right {right:+d} wide {wide:+3d} ink {more:+4.0%} left {left:4.0%}  {where:16} {font:24.24} x{len(all_of)} {looks[:70]}")
    if SHOW and rows:
        show([max(all_of)[-2:] for _, all_of in rows[:SHOW]])
    for look, n in looks_of.items():
        print(f"{look}: " + ", ".join(f"{k} {v}" for k, v in n.most_common()))
    print(f"{count} lines, {sum(len(v) for v in found.values())} off: " + ", ".join(f"{k} {n}" for k, n in tally.most_common()))


main()
