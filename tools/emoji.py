#!/usr/bin/env python3
"""Cuts the emoji raktui draws into assets/emoji.rgba. The toolkit's text has one colour, so an emoji is a picture there: the
code points of `raktui.EMOJI`, in its order, and then `LOCK`, each 48 by 45 texels of straight-alpha RGBA from Noto Color Emoji (SIL Open Font License).

    python3 tools/emoji.py
"""
import io, os, re, subprocess
from fontTools.ttLib import TTFont
from PIL import Image

RAKT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 48, 45
code = open(os.path.join(RAKT, "raktui/core/emoji.blood")).read()
listed = re.search(r"EMOJI: \[str; \d+\] = \[(.*?)\]", code, re.S).group(1) + re.search(r"LOCK: str = (.*)", code).group(1)
points = [int(re.search(r"\\u\{(\w+)\}", s).group(1), 16) for s in re.findall(r'"([^"]*)"', listed)]
path = subprocess.run(["fc-match", "-f", "%{file}", "Noto Color Emoji"], capture_output=True, text=True, check=True).stdout
font = TTFont(path)
names, strike = font.getBestCmap(), font["CBDT"].strikeData[0]
with open(os.path.join(RAKT, "assets/emoji.rgba"), "wb") as out:
    for p in points:
        picture = Image.open(io.BytesIO(strike[names[p]].imageData)).convert("RGBA")
        out.write(picture.resize((W, H), Image.LANCZOS).tobytes())
print(f"{len(points)} emoji")
