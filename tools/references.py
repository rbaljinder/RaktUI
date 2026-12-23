#!/usr/bin/env python3
"""Cuts mistri's cells out of the pictures tools/compare.mjs took last, as references for the showcase:

     node tools/compare.mjs charts --look parlor
     tools/references.py
     .artifacts/showcase --references .artifacts/references --look parlor --story charts/cells/composed

   Each cell gets the ground around it that the showcase gives it."""
import json, os
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EDGE = 24  # points, as in showcase/library.blood
took = f"{ROOT}/.artifacts/compare"
out = f"{ROOT}/.artifacts/references"
os.makedirs(out, exist_ok=True)

checks = json.load(open(f"{took}/checks.json"))["checks"]
jobs = [line.split() for line in open(f"{took}/jobs") if line.strip()]
for check, (area, _, look, palette, mode, _, *state) in zip(checks, jobs, strict=True):
    if state:
        continue  # the showcase opens its cells at rest
    sheet = Image.open(f"{took}/{check['name']}.theirs.png").convert("RGB")
    for cell, x, y, w, h in check["boxes"]:
        left, top = round(x * 2), round(y * 2)
        picture = sheet.crop((left, top, left + round(w * 2), top + round(h * 2)))
        if not check["solo"]:
            picture = ImageOps.expand(picture, EDGE * 2, sheet.getpixel((0, 0)))
        picture.save(f"{out}/{area}-{cell}.{look}-{palette}-{mode}.bmp")
print(f"{len(os.listdir(out))} references in {out}")
