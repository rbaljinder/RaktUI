#!/usr/bin/env python3
"""Measures the pictures tools/compare.mjs took: how far each cell of ours is from mistri's."""
import json, os, sys
import numpy as np
from PIL import Image

job = json.load(open(sys.argv[1]))
MOST = int(os.environ.get('MOST', 60))  # rows printed
# Of 255, in the channel that differs most: below it lies antialiasing nobody can point at. `VISIBLE=5` also finds a faint
# shadow that is missing or should not be there, among much that is nothing.
VISIBLE = int(os.environ.get("VISIBLE", 24))


def picture(path):
    return np.asarray(Image.open(path).convert("RGB"))


def planes_of(pixels):
    """Red, green and blue apart: far quicker to work through than three numbers to a pixel."""
    return np.ascontiguousarray(pixels.transpose(2, 0, 1))


def most(planes):
    return np.maximum(np.maximum(planes[0], planes[1]), planes[2])


def apart(a, b):
    """How far two pictures are from each other in the channel that differs most, pixel by pixel."""
    return most(np.maximum(a, b) - np.minimum(a, b))


def shifted(a, dx, dy):
    if dy:
        a = np.roll(a, dy, 1)
    return np.roll(a, dx, 2) if dx else a


def around(a, pick):
    """The least or the most of each pixel and its eight neighbours."""
    a = pick(pick(a, shifted(a, 1, 0)), shifted(a, -1, 0))
    return pick(pick(a, shifted(a, 0, 1)), shifted(a, 0, -1))


def wrong(a, b):
    """Pixels of `b` that no neighbour of the same pixel in `a` explains: a letter a quarter pixel along is fine, a line in
    the wrong place, a wrong colour or a wrong shape is not."""
    low, high = around(a, np.minimum), around(a, np.maximum)
    return most(np.maximum(np.maximum(low, b) - b, np.maximum(high, b) - high)) > VISIBLE


rows = []
for check in job["checks"]:
    theirs = picture(f"{job['dir']}/{check['name']}.theirs.png")
    ours = picture(f"{job['dir']}/{check['name']}.ours.png")
    for cell, x, y, w, h in check["boxes"]:
        # Four points around the cell too, for rings and shadows.
        m = 0 if check["solo"] else 4
        x0, y0, x1, y1 = (max(0, round((x - m) * 2)), max(0, round((y - m) * 2)), round((x + w + m) * 2), round((y + h + m) * 2))
        a, b = planes_of(theirs[y0:y1, x0:x1]), planes_of(ours[y0:y1, x0:x1])
        hh, ww = min(a.shape[1], b.shape[1]), min(a.shape[2], b.shape[2])
        if hh == 0 or ww == 0:
            rows.append((1.0, 1.0, check, cell, (0, 0), 1.0))
            continue
        a, b = a[:, :hh, :ww], b[:, :hh, :ww]
        ground = a[:, :1, :1]
        ink = max(1, int(np.count_nonzero(apart(a, ground) > VISIBLE)))
        diff = apart(a, b)
        off = int(np.count_nonzero(diff > VISIBLE))
        # Nothing visibly apart has nothing wrong in it, and what antialiasing explains is lined up already.
        bad = int(np.count_nonzero(wrong(a, b) | wrong(b, a))) / ink if off else 0.0
        best = (0, 0, 0, 0)
        if bad > 0.0005:
            best = min((int(np.count_nonzero(apart(a, shifted(b, dx, dy)) > VISIBLE)), abs(dx) + abs(dy), dx, dy) for dx in (-2, -1, 0, 1, 2) for dy in (-2, -1, 0, 1, 2))
        rows.append((off / diff.size, off / ink, check, cell, (best[2], best[3]), bad))
        if job["show"]:
            heat = np.stack([255 - np.clip(diff.astype(np.int16) * 3, 0, 255)] * 3, 2)
            heat[..., 0] = 255
            gap = np.full((6, ww, 3), 128)
            wide = ww <= hh * 1.6
            parts = [b.transpose(1, 2, 0), a.transpose(1, 2, 0), heat]
            if wide:
                bar = np.full((hh, 6, 3), 128)
                out = np.concatenate([parts[0], bar, parts[1], bar, parts[2]], 1)
            else:
                out = np.concatenate([parts[0], gap, parts[1], gap, parts[2]], 0)
            Image.fromarray(out.astype("uint8")).save(f"{job['dir']}/{check['name']}.{cell}.png", compress_level=1)

rows.sort(key=lambda r: (-r[5], -r[1]))
print(f"{'cell':34}{'look':22}{'off':>8}{'ink':>8}{'wrong':>8}  move")
for off, ink, check, cell, move, bad in rows[:MOST]:
    print(f"{check['area'] + '/' + cell:34}{check['look'] + '-' + check['mode']:22}{off:8.2%}{ink:8.2%}{bad:8.2%}  {move if move != (0, 0) else ''}")
if len(rows) > MOST:
    print(f"... and {len(rows) - MOST} closer")
print(f"{len(rows)} cells, mean off {np.mean([r[0] for r in rows]):.2%}, mean ink {np.mean([r[1] for r in rows]):.2%}, mean wrong {np.mean([r[5] for r in rows]):.2%}")
