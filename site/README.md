# Site & Screenshot Pipeline

Static screenshots in `docs/pictures/` and `site/pictures/` are tracked in a declarative manifest in `site/pictures.py` and rendered directly by RaktUI's headless GPU binaries (`--picture` / `--shot`) with strict aspect-ratio preservation (no stretching). Three interactive or cropped captures (`maker`, `orders`, `card`) are marked `curated` so `--build` skips them instead of overwriting them while `--check` still verifies their presence and exact dimensions.

## Scripts

| Script | Purpose |
| --- | --- |
| `site/pictures.py` | Declarative manifest, dimension/story verifier (`--check`), and zero-stretch generator for `docs/pictures/` and `site/pictures/`. |
| `site/draw.py` | Renders `examples/centre` across all 24 looks × 15 palettes × light/dark into `site/out/pictures/window/`. |
| `site/parts.py` | Renders every Bloodpanel component story in light & dark into `site/out/pictures/parts/` and `.artifacts/book.json`. |
| `site/share.mjs` | Composites the OpenGraph social preview card `site/pictures/share.png`. |
| `site/build.py` | Assembles the complete static site in `site/out/`. |

## Regenerating screenshots

List every tracked screenshot target, fit mode, and source binary:

```sh
python3 site/pictures.py --list
```

Verify that every file in `docs/pictures/` and `site/pictures/` is tracked, matches its listed pixel dimensions, and references a valid showcase story or gallery specimen ID:

```sh
python3 site/pictures.py --check
```

Regenerate specific screenshots (compiling any missing Blood binaries into `.artifacts/` automatically):

```sh
python3 site/pictures.py --build --only layout-dashboard page-inbox
```

Regenerate all documentation screenshots (`docs/pictures/`), or test into a staging folder without touching tracked files:

```sh
python3 site/pictures.py --build --group docs
python3 site/pictures.py --build --only layout-dashboard --out /tmp/preview-shots
```
