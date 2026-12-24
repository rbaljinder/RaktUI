#!/usr/bin/env python3
"""Film strips of what moves: tools/film.py [name...]. Build the gallery first. They land in .artifacts/shots.

LOOK='graphite cobalt dark' draws them in another look. Each strip shows a scene of gallery/reel.blood 0, 40, 80, 120, 160 and 240 ms after its last step.
It also says how many pictures the way took and when the last was drawn."""
import os, re, subprocess, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f'{HERE}/.artifacts/shots'
TIMES = [0, 40, 80, 120, 160, 240]
STRIPS = {
    'hover': 'controls 420 260 move:80,40',
    'press': 'buttons 660 160 down:70,40 each:8',
    'release': 'buttons 660 160 down:70,40 wait:300 up:70,40 each:8',
    'press-small': 'buttons 660 160 down:35,96 each:8',
    'release-small': 'buttons 660 160 down:35,96 wait:300 up:35,96 each:8',
    'press-small-1x': 'buttons 660 160 down:35,96 each:8 dots:1',
    'press-check': 'buttons 660 160 down:108,96 each:8',
    'press-switch': 'buttons 660 160 down:144,96 each:8',
    'press-segment': 'buttons 660 160 down:199,96 each:8',
    'press-joined': 'buttons 660 160 down:313,96 each:8',
    'choose': 'controls 420 260 set:at,2 set:on,1',
    'menu-in': 'menu 320 240 set:open,1',
    'menu-out': 'menu 320 240 set:open,1 wait:300 set:open,0',
    'popover-in': 'popover 320 240 set:open,1',
    'select-in': 'select 320 280 set:open,1',
    'tooltip-in': 'tooltip 320 200 move:60,40 wait:596',
    'dialog-in': 'dialog 560 320 set:open,1',
    'dialog-out': 'dialog 560 320 set:open,1 wait:300 set:open,0',
    'drawer-in': 'drawer 560 320 set:open,1',
    'drawer-out': 'drawer 560 320 set:open,1 wait:300 set:open,0',
    'toast-in': 'toast 420 320 set:toasts,2 wait:300 set:toasts,3',
    'toast-out': 'toast 420 320 set:toasts,3 wait:300 set:gone,2',
    'palette-in': 'palette 560 360 set:open,1',
    'folds': 'folds 420 330 set:at,1',
    'slides': 'slides 520 240 set:at,1',
    'head': 'head 560 420 set:at,1',
    'rail': 'shell 640 360 set:rail,1',
    'charts-in': 'charts 460 460 set:open,1',
    'charts-turn': 'charts 460 460 set:open,1 wait:400 set:at,1',
    'charts-read': 'charts 460 460 set:open,1 set:hover,1 wait:400 set:hover,4',
    'rings-in': 'rings 460 460 set:open,1',
    'rings-turn': 'rings 460 460 set:open,1 wait:400 set:at,1',
    'board-order': 'board 560 420 wait:200 set:at,1',
    'board-lane': 'board 560 420 wait:200 set:at,2',
    'board-new': 'board 560 420 wait:200 set:at,3',
}

names = sys.argv[1:] or list(STRIPS)
os.makedirs(OUT, exist_ok=True)
jobs = f'{OUT}/jobs'
with open(jobs, 'w') as f:
    for n in names:
        cell, w, h, *steps = STRIPS[n].split()
        f.write(f'reel {cell} {os.environ.get("LOOK", "workshop cobalt light")} {OUT}/{n} {w} {h} {" ".join(steps)}\n')
subprocess.run([f'{HERE}/.artifacts/gallery', '--assets', f'{HERE}/assets', '--film', jobs], check=True)
for n in names:
    shots = [Image.open(f'{OUT}/{n}.{i}.png').convert('RGB') for i in range(len(TIMES))]
    each = re.search(r'each:(\d+)', STRIPS[n])
    w, h = shots[0].size
    strip = Image.new('RGB', ((w + 8) * 3 - 8, (h + 32) * 2), '#777777')
    pen = ImageDraw.Draw(strip)
    for i, shot in enumerate(shots):
        x, y = i % 3 * (w + 8), i // 3 * (h + 32)
        strip.paste(shot, (x, y + 24))
        pen.text((x + 8, y + 6), f'{i * int(each[1]) if each else TIMES[i]} ms', fill='white')
    strip.save(f'{OUT}/{n}.png')
    for i in range(len(TIMES)): os.remove(f'{OUT}/{n}.{i}.png')
os.remove(jobs)
