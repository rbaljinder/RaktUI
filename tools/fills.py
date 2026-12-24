#!/usr/bin/env python3
"""Flat fills of ours that are another colour than mistri's, which tools/measure.py forgives: it leaves out what is less
than 24 of 255 apart. Reads the pictures the last tools/compare.mjs took, or those of the checks files it is given.

    python3 tools/fills.py [--least 2.3] [checks.json ...]

A fill counts where both pictures are flat, in at least AREA square points of a cell. Worst first: how far apart the two
colours are to the eye (CIE76; 2.3 is about the least one can tell side by side), ours, mistri's, and where."""
import json, os, sys
from collections import defaultdict
import numpy as np
from PIL import Image

RAKT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AREA = 40
MOST = int(os.environ.get("MOST", 60))  # rows printed

files, least = [], 2.3
args = iter(sys.argv[1:])
for a in args:
    if a == "--least":
        least = float(next(args))
    else:
        files.append(a)
files = files or [f"{RAKT}/.artifacts/compare/checks.json"]


def lab(c):
    c = np.asarray(c, float) / 255
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    xyz = c @ np.array([[0.4124, 0.2126, 0.0193], [0.3576, 0.7152, 0.1192], [0.1805, 0.0722, 0.9505]]) / [0.9505, 1.0, 1.089]
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.array([116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])])


def flat(a):
    """Pixels like their neighbours on all four sides."""
    out = np.ones(a.shape[:2], bool)
    down, along = (a[1:] == a[:-1]).all(2), (a[:, 1:] == a[:, :-1]).all(2)
    out[1:] &= down
    out[:-1] &= down
    out[:, 1:] &= along
    out[:, :-1] &= along
    return out


found, cells = defaultdict(list), 0
for file in files:
    job = json.load(open(file))
    for check in job["checks"]:
        pair = [Image.open(f"{job['dir']}/{check['name']}.{who}.png").convert("RGB") for who in ("ours", "theirs")]
        for cell, x, y, w, h in check["boxes"]:
            cells += 1
            box = (max(0, round(x * 2)), max(0, round(y * 2)), min(round((x + w) * 2), *(p.width for p in pair)), min(round((y + h) * 2), *(p.height for p in pair)))
            if box[2] - box[0] < 3 or box[3] - box[1] < 3:
                continue
            a, b = (np.asarray(p.crop(box)) for p in pair)
            apart = np.abs(a.astype(np.int16) - b).max(2)
            here = (apart > 0) & (apart < 24)
            if not here.any():
                continue
            here &= flat(a) & flat(b)
            kinds, counts = np.unique(np.concatenate([a[here], b[here]], 1), axis=0, return_counts=True)
            for kind, count in zip(kinds, counts):
                if count >= AREA * 4:
                    colours = tuple(tuple(int(n) for n in part) for part in (kind[:3], kind[3:]))
                    found[(check["area"], f"{check['look']}-{check['mode']}", *colours)].append((int(count) // 4, cell))

rows = sorted(((float(np.linalg.norm(lab(ours) - lab(theirs))), area, look, ours, theirs, sorted(at, reverse=True)) for (area, look, ours, theirs), at in found.items()), reverse=True)
rows = [r for r in rows if r[0] >= least]
for far, area, look, ours, theirs, at in rows[:MOST]:
    names = list(dict.fromkeys(c for _, c in at))
    print(f"{far:5.1f}  {area:12}{look:18}{'%02x%02x%02x' % ours} for {'%02x%02x%02x' % theirs}  {sum(n for n, _ in at):7} pt2  {', '.join(names[:5])}{f' and {len(names) - 5} more' if len(names) > 5 else ''}")
if len(rows) > MOST:
    print(f"... and {len(rows) - MOST} closer")
print(f"{cells} pictures of cells, {len(rows)} fills apart")
