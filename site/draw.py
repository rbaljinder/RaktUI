#!/usr/bin/env python3
"""Draws the site's window in every look, palette and mode with the example app, into site/out/pictures/window.

    blood build centre.main -o .artifacts/centre && python3 site/draw.py [looks]

Needs Pillow. The pictures are not kept in the repository: they are made when the site is."""
import pathlib, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import looks

root = pathlib.Path(__file__).resolve().parent.parent
LOOKS = looks.IDS
PALETTES = ['blood', 'crimson', 'safety', 'amber', 'moss', 'fern', 'emerald', 'teal', 'sky', 'cobalt', 'violet', 'plum', 'rose', 'slate', 'ink']
OWN = {l: [o[0] for o in looks.OWN if o[2] == l] for l in LOOKS}
out = root / 'site/out/pictures/window'
out.mkdir(parents=True, exist_ok=True)

def draw(job):
    look, palette, mode = job
    to = out / f'{look}-{palette}-{mode}.webp'
    if not to.exists():
        with tempfile.TemporaryDirectory() as d:
            shot = f'{d}/a.png'
            subprocess.run([root / '.artifacts/centre', '--look', look, '--palette', palette, '--twice', '--picture', shot] + (['--dark'] if mode == 'dark' else []), cwd=root, check=True)
            shown = Image.open(shot)
            assert shown.width >= 1920, f'{shot} is {shown.width} wide: it would be blown up'
            shown.convert('RGB').resize((1920, 1200), Image.LANCZOS).save(to, quality=82, method=6)
    return to

wanted = sys.argv[1:] or LOOKS
jobs = [(l, p, m) for m in ('light', 'dark') for l in wanted for p in PALETTES + OWN.get(l, [])]
with ThreadPoolExecutor(2) as pool:
    made = list(pool.map(draw, jobs))
print(len(made), 'pictures,', sum(p.stat().st_size for p in made) // 1024, 'KB')
