#!/usr/bin/env python3
"""Draws every component of Bloodpanel by day and by night, for the pages `site/build.py` makes of them.

    blood build showcase.main -o .artifacts/showcase && python3 site/parts.py

The pictures go to site/out/pictures/parts, and what the pages say to .artifacts/book.json. Neither is kept in the repository.
Needs Pillow."""
import json, pathlib, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageChops

root = pathlib.Path(__file__).resolve().parent.parent
panel = root / '.artifacts/showcase'



def trim(shot):
    """The picture without the empty ground around what is in it."""
    ground = Image.new('RGB', shot.size, shot.getpixel((2, 2)))
    box = ImageChops.difference(shot, ground).convert('L').point(lambda x: 255 if x > 3 else 0).getbbox()
    if not box:
        return shot
    # Whole points on each side, and room for a shadow or a ring.
    edge = lambda x, most: max(0, min(most, x)) // 2 * 2
    return shot.crop((edge(box[0] - 16, shot.width), edge(box[1] - 16, shot.height), edge(box[2] + 17, shot.width), edge(box[3] + 17, shot.height)))


def draw(mode):
    out = root / 'site/out/pictures/parts'
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as d:
        subprocess.run([panel, '--shots', d, '--few', '--look', 'lumen', '--palette', 'blood', '--mode', mode], cwd=root, check=True)
        shots = sorted(pathlib.Path(d).glob('*.png'))
        for shot in shots:
            trim(Image.open(shot).convert('RGB')).save(out / f'{shot.stem}-{mode}.webp', quality=84, method=5)
    return len(shots)


if __name__ == '__main__':
    book = subprocess.run([panel, '--book'], cwd=root, check=True, capture_output=True, text=True).stdout
    (root / '.artifacts/book.json').write_text(book)
    with ThreadPoolExecutor(2) as pool:
        drawn = list(pool.map(draw, ('light', 'dark')))
    print(len(json.loads(book)), 'components,', sum(drawn), 'pictures,', sum(p.stat().st_size for p in (root / 'site/out/pictures/parts').iterdir()) // 1024, 'KB')
