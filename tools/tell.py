import base64, io, pathlib, sys
from PIL import Image
for f in sorted(pathlib.Path(sys.argv[1]).glob("*.png")) if pathlib.Path(sys.argv[1]).exists() else []:
    out = io.BytesIO()
    Image.open(f).convert("RGB").quantize(128).save(out, "png", optimize=True)
    said = base64.b64encode(out.getvalue()).decode()
    print("PICTURE", f.name, len(said))
    for i in range(0, len(said), 4000): print("DATA", said[i:i + 4000])
    print("END", f.name)
