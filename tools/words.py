#!/usr/bin/env python3
"""Fails when words are off the middle of what they are written on, or cut for the lack of a point.

    tools/words.py [look,look|all] [area,area|all]    after tools/build.sh; light mode, `MODE=dark` for the other

Draws every cell with the gallery, which also says where each box and each line of words is, and measures the ink. Only words of
capitals and figures and letters no taller can be judged: a "g" hangs below the line in any type. OFF (0.95 points: a pixel for
the line under a head and one for rounding) is the most their middle may be from their box's, and `KNOWN` what is so on purpose.
"""
import os, re, subprocess, sys, tempfile
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GALLERY = os.environ.get('GALLERY', f'{ROOT}/.artifacts/gallery')
OFF = float(os.environ.get('OFF', 0.95))
LOW = 44.5
EVEN = re.compile(r'^(?=.*[A-IK-PR-Z0-9])[A-IK-PR-Z0-9aceimnorsuvwxz.:%+ -]+$')
LINE = re.compile(r'^( *)(\w+) \[([-\d.]+) ([-\d.]+) ([-\d.]+)x([-\d.]+)\]( skin)?(?: hug-w)?(?: hug-h)?(?: =([\d.]+))?(?: "(.*)")?$')
KNOWN = {
    ('off', 'ai', 'WO-1042'),  # A chip in a sentence, on the sentence's baseline.
    ('off', 'boards', 'ORDER'),  # A panel's heading, with more room over it than under it.
    ('cut', 'schedule', None),  # Bars as long as the work takes and a column of a fixed width, whatever a name needs.
}


def boxes(text):
    """The tree, one tuple a line: depth, kind, x, y, w, h, has a ground, its natural width, its words, the line it is in."""
    out, up = [], []
    for line in text.split('\n'):
        m = LINE.match(line)
        if not m: continue
        deep = len(m[1]) // 2
        del up[deep:]
        out.append((deep, m[2], *map(float, m.group(3, 4, 5, 6)), bool(m[7]), float(m[8]) if m[8] else None, m[9], up[-1] if up else None))
        up.append(len(out) - 1)
    return out


def ink(shot, x, y, w, h):
    """The first and the last row of ink in a box given in points, in device pixels from its top, and nothing if it is empty."""
    a = shot[max(0, round(y * 2)):round((y + h) * 2), max(0, round(x * 2)):round((x + w) * 2)].astype(int)
    if a.size == 0: return None
    ground = np.median(a.reshape(-1, 3), axis=0)
    d = np.abs(a - ground).sum(axis=2).max(axis=1)
    if d.max() < 60: return None
    # A row half as strong as the strongest is half covered: its edge is counted by how much of it there is.
    rows = np.where(d > d.max() * 0.15)[0]
    # The tallest unbroken stretch: not a line under the words, nor the foot of the key they stand on.
    rows = max(np.split(rows, np.where(np.diff(rows) > 1)[0] + 1), key=len)
    top, foot = rows[0], rows[-1]
    return top + 1 - min(1, d[top] / d.max()), foot + min(1, d[foot] / d.max())


def judge(b, shot):
    kids = {}
    for i, q in enumerate(b): kids.setdefault(q[9], []).append(i)
    end = [i + 1 for i in range(len(b))]
    for i in range(len(b) - 1, -1, -1):
        if b[i][9] is not None: end[b[i][9]] = max(end[b[i][9]], end[i])
    for i, (deep, kind, x, y, w, h, ground, nat, said, up) in enumerate(b):
        if not said or up is None: continue
        # Scrolled out of sight, or partly.
        j, out = up, False
        while j is not None:
            out = out or y < b[j][3] - 4 or y + h > b[j][3] + b[j][5] + 4 or x > b[j][2] + b[j][4]
            j = b[j][9]
        if out: continue
        # Short by less than a letter: a sum of widths went wrong, and nobody meant it. The hosts let a line reach a point past its box.
        if kind == 'text' and nat and w > 20 and w + 1 < nat < w + 2: yield 'cut', said, nat - w, (x, y, w, h)
        # A field tells its name; what stands in it while it is empty is another line.
        if kind != 'text' and any(k != i and b[k][8] and abs(b[k][3] + b[k][5] / 2 - y - h / 2) < 4 and b[k][2] < x + w and b[k][2] + b[k][4] > x for k in range(up, end[up])): continue
        if not EVEN.match(said): continue
        j = i if ground else up
        while j is not None and not b[j][6]: j = b[j][9]
        if j is None or not 14 <= b[j][5] <= LOW: continue
        g = b[j]
        # A marked stretch of a line stands where the line does.
        if h > g[5] and g[4] < w + 1: continue
        # Two lines in one box are not each in its middle.
        if any(b[k][8] and abs((b[k][3] + b[k][5] / 2) - (y + h / 2)) > 4 for k in range(j + 1, end[j])): continue
        # Something drawn over it later.
        if any(b[k][6] and b[k][2] < x + w and b[k][2] + b[k][4] > x and b[k][3] < y + h and b[k][3] + b[k][5] > y for k in range(i + 1, len(b))): continue
        x0, x1 = max(x, g[2] + 3), min(x + w, g[2] + g[4] - 3)
        y0, y1 = max(y - 1, g[3] + 2), min(y + h + 1, g[3] + g[5] - 2)
        got = ink(shot, x0, y0, x1 - x0, y1 - y0)
        if got is None: continue
        middle = (got[0] + got[1]) / 4 + round(y0 * 2) / 2
        yield 'off', said, middle - (round(g[3] * 2) + round((g[3] + g[5]) * 2)) / 4, (x, y, w, h)


def main():
    ask = sys.argv[1:] + ['all'] * 2
    themes = sorted({d.rsplit('-', 1)[0] for d in os.listdir(f'{ROOT}/assets/themes')})
    looks = themes if ask[0] == 'all' else ask[0].split(',')
    areas = sorted(f.split('.')[0] for f in os.listdir(f'{ROOT}/assets/cells')) if ask[1] == 'all' else ask[1].split(',')
    mode, bad, seen = os.environ.get('MODE', 'light'), 0, 0
    with tempfile.TemporaryDirectory(dir=f'{ROOT}/.artifacts') as at:
        for look in looks:
            found = {}
            for area in areas:
                shot = f'{at}/{area}.png'
                with open(f'{at}/jobs', 'w') as f: f.write(f'{area} - {look} cobalt {mode} {shot} rects\n')
                said = subprocess.run([GALLERY, *(['--like-css'] if os.environ.get('CSS') else []), '--assets', f'{ROOT}/assets', '--jobs', f'{at}/jobs'], capture_output=True, text=True).stdout
                if not os.path.exists(shot): sys.exit(f'{area} in {look} was not drawn')
                b = boxes(said)
                pic = np.asarray(Image.open(shot).convert('RGB'))
                for what, words, by, box in judge(b, pic):
                    seen += 1
                    if {(what, area, words), (what, area, None)} & KNOWN: continue
                    if what == 'cut' or abs(by) > OFF: found.setdefault((what, area, words), []).append((by, box))
                os.remove(shot)
            for (what, area, words), all_ in sorted(found.items(), key=lambda q: -max(abs(o[0]) for o in q[1])):
                by, box = max(all_, key=lambda o: abs(o[0]))
                bad += len(all_)
                print(f'{look:11} {area:11} {what} {by:+6.2f}  {words[:40]:40} x{len(all_)}  at {box[0]:.0f} {box[1]:.0f}, {box[2]:.0f} by {box[3]:.0f}')
    print(f'{seen} lines of words judged, {bad} wrong')
    sys.exit(bad > 0)


if __name__ == '__main__': main()
