# Site & Screenshot Pipeline

Every screenshot in `docs/pictures/` and `site/pictures/` is rendered directly by RaktUI's headless GPU renderer (`--picture` / `--shot`), never captured manually.

## Scripts

| Script | Purpose |
| --- | --- |
| `site/pictures.py` | Declarative manifest and automated generator for every static screenshot in `docs/pictures/` and `site/pictures/`. |
| `site/draw.py` | Renders `examples/centre` across all 24 looks × 15 palettes × light/dark into `site/out/pictures/window/`. |
| `site/parts.py` | Renders every Bloodpanel component story in light & dark into `site/out/pictures/parts/` and `.artifacts/book.json`. |
| `site/share.mjs` | Composites the OpenGraph social preview card `site/pictures/share.png`. |
| `site/build.py` | Assembles the complete static site in `site/out/`. |

## Regenerating screenshots

List every tracked screenshot target and its source binary:

```sh
python3 site/pictures.py --list
```

Verify that every file in `docs/pictures/` and `site/pictures/` is tracked, readable, and references a valid showcase story ID:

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
