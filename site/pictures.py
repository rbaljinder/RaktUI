#!/usr/bin/env python3
"""Automated screenshot pipeline for docs/pictures/ and site/pictures/.

Keeps every static WebP/PNG screenshot committed in docs/pictures/ and site/pictures/
mapped to its exact Blood binary, story/page, look, palette, mode, and target geometry
so documentation and landing-page screenshots can be regenerated deterministically.

Examples:
    python3 site/pictures.py --list
    python3 site/pictures.py --check
    python3 site/pictures.py --build --only layout-dashboard page-inbox
    python3 site/pictures.py --build --group docs
    python3 site/pictures.py --build --out /tmp/preview-shots

Requires Pillow (`PIL`) and Blood binaries built into `.artifacts/` (pass `--build`
to compile any missing binaries automatically with `blood build`).
"""
from __future__ import annotations

import argparse
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
from dataclasses import dataclass, field
from typing import Sequence

from PIL import Image, ImageChops

ROOT = pathlib.Path(__file__).resolve().parent.parent
ARTIFACTS = ROOT / ".artifacts"
DIRS = (ROOT / "docs/pictures", ROOT / "site/pictures")

# Blood package entrypoints for each generator binary placed in `.artifacts/<name>`.
BINARIES: dict[str, str] = {
    "centre": "centre.main",
    "layouts": "layouts.main",
    "showcase": "showcase.main",
    "agent": "agent.main",
    "ask": "ask.main",
    "nightwatch": "nightwatch.main",
}


@dataclass(frozen=True)
class Shot:
    """One tracked image or media asset under docs/pictures/ or site/pictures/."""

    name: str
    path: str
    kind: str  # "app", "showcase", "layout_pair", "four_looks", "share", "media"
    binary: str = ""
    args: tuple[str, ...] = ()
    size: tuple[int, int] | None = None
    trim: bool = False
    quality: int = 84
    story: str = ""
    page: str = ""
    note: str = ""


MANIFEST: tuple[Shot, ...] = (
    # --- docs/pictures/ (6) ---
    Shot(
        name="four-looks",
        path="docs/pictures/four-looks.webp",
        kind="four_looks",
        binary="centre",
        size=(2016, 1266),
        quality=84,
        note="2x2 composite of examples/centre in Plain, Brimstone (dark), Blood (dark), and Gumdrop.",
    ),
    Shot(
        name="layout-dashboard",
        path="docs/pictures/layout-dashboard.webp",
        kind="layout_pair",
        binary="layouts",
        page="dashboard",
        size=(1091, 520),
        quality=84,
        note="examples/layouts --page dashboard wide + narrow side-by-side.",
    ),
    Shot(
        name="layout-drive",
        path="docs/pictures/layout-drive.webp",
        kind="layout_pair",
        binary="layouts",
        page="drive",
        size=(1091, 520),
        quality=84,
        note="examples/layouts --page drive wide + narrow side-by-side.",
    ),
    Shot(
        name="layout-form",
        path="docs/pictures/layout-form.webp",
        kind="layout_pair",
        binary="layouts",
        page="form",
        size=(1091, 520),
        quality=84,
        note="examples/layouts --page form wide + narrow side-by-side.",
    ),
    Shot(
        name="layout-inbox",
        path="docs/pictures/layout-inbox.webp",
        kind="layout_pair",
        binary="layouts",
        page="inbox",
        size=(1091, 520),
        quality=84,
        note="examples/layouts --page inbox wide + narrow side-by-side.",
    ),
    Shot(
        name="layout-settings",
        path="docs/pictures/layout-settings.webp",
        kind="layout_pair",
        binary="layouts",
        page="settings",
        size=(1091, 520),
        quality=84,
        note="examples/layouts --page settings wide + narrow side-by-side.",
    ),
    # --- site/pictures/ (app windows & pages) ---
    Shot(
        name="brimstone",
        path="site/pictures/brimstone.webp",
        kind="app",
        binary="centre",
        args=("--look", "brimstone", "--palette", "brimstone", "--dark", "--open", "reports", "--size", "1440x810", "--twice", "--picture", "{out}"),
        size=(1920, 1080),
        quality=84,
        note="Brimstone look poster frame on examples/centre reports.",
    ),
    Shot(
        name="ichor",
        path="site/pictures/ichor.webp",
        kind="app",
        binary="nightwatch",
        args=("--look", "ichor", "--palette", "blood", "--shot", "{out}"),
        size=(1920, 1200),
        quality=84,
        note="Ichor look in examples/nightwatch.",
    ),
    Shot(
        name="vein",
        path="site/pictures/vein.webp",
        kind="app",
        binary="agent",
        args=("--look", "vein", "--palette", "bone", "--dark", "--size", "1440x900", "--twice", "--picture", "{out}"),
        size=(1920, 1200),
        quality=84,
        note="Vein dark look in examples/agent.",
    ),
    Shot(
        name="answer",
        path="site/pictures/answer.webp",
        kind="app",
        binary="ask",
        args=("--look", "lumen", "--palette", "blood", "--do", "ask How was the week?; wait 60", "--size", "1440x900", "--picture", "{out}"),
        size=(1920, 1200),
        quality=84,
        note="Assistant screen answer in examples/ask.",
    ),
    Shot(
        name="page-inbox",
        path="site/pictures/page-inbox.webp",
        kind="app",
        binary="layouts",
        args=("--page", "inbox", "--look", "workshop", "--palette", "cobalt", "--size", "1440x900", "--twice", "--picture", "{out}"),
        size=(1600, 1000),
        quality=84,
        note="Inbox split-view layout page.",
    ),
    Shot(
        name="page-settings",
        path="site/pictures/page-settings.webp",
        kind="app",
        binary="layouts",
        args=("--page", "settings", "--look", "workshop", "--palette", "cobalt", "--size", "1440x900", "--twice", "--picture", "{out}"),
        size=(1600, 1000),
        quality=84,
        note="Settings scrollspy layout page.",
    ),
    Shot(
        name="page-drive",
        path="site/pictures/page-drive.webp",
        kind="app",
        binary="layouts",
        args=("--page", "drive", "--look", "workshop", "--palette", "cobalt", "--size", "1440x900", "--twice", "--picture", "{out}"),
        size=(1600, 1000),
        quality=84,
        note="Three-pane workspace layout page.",
    ),
    Shot(
        name="phone-today",
        path="site/pictures/phone-today.webp",
        kind="app",
        binary="centre",
        args=("--open", "today", "--look", "lumen", "--palette", "blood", "--size", "390x836", "--twice", "--picture", "{out}"),
        size=(640, 1372),
        quality=84,
        note="Phone-width Today page of examples/centre.",
    ),
    Shot(
        name="phone-requests",
        path="site/pictures/phone-requests.webp",
        kind="app",
        binary="centre",
        args=("--open", "requests", "--look", "ledger", "--palette", "moss", "--size", "390x836", "--twice", "--picture", "{out}"),
        size=(640, 1372),
        quality=84,
        note="Phone-width Requests page in Ledger.",
    ),
    Shot(
        name="phone-team",
        path="site/pictures/phone-team.webp",
        kind="app",
        binary="centre",
        args=("--open", "team", "--look", "parlor", "--palette", "rose", "--dark", "--size", "390x836", "--twice", "--picture", "{out}"),
        size=(640, 1372),
        quality=84,
        note="Phone-width Team page in Parlor dark.",
    ),
    # --- site/pictures/ (Bloodpanel stories) ---
    Shot(
        name="bloodpanel",
        path="site/pictures/bloodpanel.webp",
        kind="showcase",
        binary="showcase",
        story="start/welcome",
        args=("--story", "start/welcome", "--window", "--look", "lumen", "--palette", "blood", "--mode", "light", "--shot", "{out}"),
        size=(1920, 1234),
        quality=84,
        note="Full Bloodpanel showcase window.",
    ),
    Shot(
        name="maker",
        path="site/pictures/maker.webp",
        kind="showcase",
        binary="showcase",
        story="maker/look",
        args=("--story", "maker/look", "--window", "--look", "lumen", "--palette", "blood", "--mode", "light", "--shot", "{out}"),
        size=(1920, 1234),
        quality=84,
        note="Look Maker inside Bloodpanel.",
    ),
    Shot(
        name="week",
        path="site/pictures/week.webp",
        kind="showcase",
        binary="showcase",
        story="schedule/calendar",
        args=("--story", "schedule/calendar", "--look", "lumen", "--palette", "blood", "--mode", "light", "--shot", "{out}"),
        size=(1800, 1169),
        trim=True,
        quality=84,
        note="Calendar story.",
    ),
    Shot(
        name="table",
        path="site/pictures/table.webp",
        kind="showcase",
        binary="showcase",
        story="tables/data-table",
        args=("--story", "tables/data-table", "--look", "lumen", "--palette", "blood", "--mode", "light", "--shot", "{out}"),
        size=(1720, 501),
        trim=True,
        quality=84,
        note="Data table story.",
    ),
    Shot(
        name="assistant",
        path="site/pictures/assistant.webp",
        kind="showcase",
        binary="showcase",
        story="ai/assistant",
        args=("--story", "ai/assistant", "--look", "lumen", "--palette", "blood", "--mode", "light", "--shot", "{out}"),
        size=(1319, 1384),
        trim=True,
        quality=84,
        note="Assistant panel story.",
    ),
    Shot(
        name="drives",
        path="site/pictures/drives.webp",
        kind="showcase",
        binary="showcase",
        story="boards/board",
        args=("--story", "boards/board", "--look", "lumen", "--palette", "blood", "--mode", "light", "--shot", "{out}"),
        size=(1800, 1157),
        trim=True,
        quality=84,
        note="Kanban board story.",
    ),
    Shot(
        name="code",
        path="site/pictures/code.webp",
        kind="showcase",
        binary="showcase",
        story="editors/code-editor",
        args=("--story", "editors/code-editor", "--look", "lumen", "--palette", "blood", "--mode", "light", "--shot", "{out}"),
        size=(871, 516),
        trim=True,
        quality=84,
        note="Code editor story.",
    ),
    Shot(
        name="board",
        path="site/pictures/board.webp",
        kind="showcase",
        binary="showcase",
        story="schedule/board",
        args=("--story", "schedule/board", "--look", "lumen", "--palette", "blood", "--mode", "light", "--shot", "{out}"),
        size=(1800, 1152),
        trim=True,
        quality=84,
        note="Resource schedule board story.",
    ),
    Shot(
        name="whiteboard",
        path="site/pictures/whiteboard.webp",
        kind="showcase",
        binary="showcase",
        story="drawing/whiteboard",
        args=("--story", "drawing/whiteboard", "--look", "lumen", "--palette", "blood", "--mode", "light", "--shot", "{out}"),
        size=(1800, 1108),
        trim=True,
        quality=84,
        note="Interactive whiteboard story.",
    ),
    Shot(
        name="diagram",
        path="site/pictures/diagram.webp",
        kind="showcase",
        binary="showcase",
        story="drawing/diagram",
        args=("--story", "drawing/diagram", "--look", "lumen", "--palette", "blood", "--mode", "light", "--shot", "{out}"),
        size=(1276, 850),
        trim=True,
        quality=84,
        note="Mermaid diagram story.",
    ),
    Shot(
        name="markdown",
        path="site/pictures/markdown.webp",
        kind="showcase",
        binary="showcase",
        story="drawing/markdown",
        args=("--story", "drawing/markdown", "--look", "lumen", "--palette", "blood", "--mode", "light", "--shot", "{out}"),
        size=(1260, 840),
        trim=True,
        quality=84,
        note="Markdown story.",
    ),
    Shot(
        name="orders",
        path="site/pictures/orders.webp",
        kind="showcase",
        binary="showcase",
        story="tables/rows-as-they-come",
        args=("--story", "tables/rows-as-they-come", "--look", "workshop", "--palette", "cobalt", "--mode", "light", "--shot", "{out}"),
        size=(1400, 733),
        trim=True,
        quality=84,
        note="Virtualized orders/drives table story.",
    ),
    Shot(
        name="card",
        path="site/pictures/card.webp",
        kind="showcase",
        binary="showcase",
        story="charts/bar",
        args=("--story", "charts/bar", "--look", "lumen", "--palette", "blood", "--mode", "light", "--shot", "{out}"),
        size=(1589, 704),
        trim=True,
        quality=84,
        note="Bar chart card specimen.",
    ),
    # --- Derived social card & media assets ---
    Shot(
        name="share",
        path="site/pictures/share.png",
        kind="share",
        size=(1200, 630),
        note="OpenGraph share card rendered via `node site/share.mjs`.",
    ),
    Shot(
        name="film-poster",
        path="site/pictures/film.webp",
        kind="media",
        size=(1920, 1080),
        note="Poster frame for site/pictures/film.mp4 (extractable via ffmpeg).",
    ),
    Shot(
        name="film-mp4",
        path="site/pictures/film.mp4",
        kind="media",
        note="Landing-page demo video.",
    ),
    Shot(
        name="brimstone-mp4",
        path="site/pictures/brimstone.mp4",
        kind="media",
        note="Brimstone flame loop video (H.264).",
    ),
    Shot(
        name="brimstone-webm",
        path="site/pictures/brimstone.webm",
        kind="media",
        note="Brimstone flame loop video (WebM).",
    ),
)


def trim_ground(img: Image.Image) -> Image.Image:
    """Crops uniform background margins around a rendered story while leaving 8pt breathing room."""
    rgb = img.convert("RGB")
    ground = Image.new("RGB", rgb.size, rgb.getpixel((2, 2)))
    box = ImageChops.difference(rgb, ground).convert("L").point(lambda x: 255 if x > 3 else 0).getbbox()
    if not box:
        return rgb
    clamp = lambda x, most: max(0, min(most, x)) // 2 * 2
    return rgb.crop((clamp(box[0] - 16, rgb.width), clamp(box[1] - 16, rgb.height), clamp(box[2] + 17, rgb.width), clamp(box[3] + 17, rgb.height)))


def save_webp(img: Image.Image, dest: pathlib.Path, size: tuple[int, int] | None, quality: int) -> None:
    rgb = img.convert("RGB")
    if size is not None and rgb.size != size:
        rgb = rgb.resize(size, Image.LANCZOS)
    dest.parent.mkdir(parents=True, exist_ok=True)
    rgb.save(dest, quality=quality, method=6)


def ensure_binary(name: str, build: bool) -> pathlib.Path:
    exe = ARTIFACTS / name
    if exe.exists():
        return exe
    if not build:
        raise FileNotFoundError(f"missing {exe.relative_to(ROOT)} — run `blood build {BINARIES[name]} -o .artifacts/{name}` or pass --build")
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    cmd = ["blood", "build", BINARIES[name], "-o", str(exe)]
    print("+", " ".join(cmd), flush=True)
    subprocess.run(cmd, cwd=ROOT, check=True)
    return exe


def render_layout_pair(shot: Shot, dest: pathlib.Path, build: bool, dry_run: bool) -> None:
    """Renders a layout page wide (1440x900) and narrow (420x900) and composites them side by side."""
    exe = ARTIFACTS / shot.binary
    if dry_run:
        print(f"[dry-run] {shot.name}: {exe.relative_to(ROOT)} --page {shot.page} (wide + narrow) -> {dest}")
        return
    exe = ensure_binary(shot.binary, build)
    with tempfile.TemporaryDirectory() as tmp:
        wide_png = pathlib.Path(tmp) / "wide.png"
        narrow_png = pathlib.Path(tmp) / "narrow.png"
        base = [str(exe), "--page", shot.page, "--look", "workshop", "--palette", "cobalt"]
        subprocess.run([*base, "--size", "1440x900", "--picture", str(wide_png)], cwd=ROOT, check=True)
        subprocess.run([*base, "--size", "420x900", "--picture", str(narrow_png)], cwd=ROOT, check=True)
        wide = Image.open(wide_png).convert("RGB")
        narrow = Image.open(narrow_png).convert("RGB")
        target_w, target_h = shot.size or (1091, 520)
        pad, gap = 16, 16
        inner_h = target_h - pad * 2
        w_wide = round(wide.width * inner_h / wide.height)
        w_narrow = round(narrow.width * inner_h / narrow.height)
        scale = min(1.0, (target_w - pad * 2 - gap) / max(1, w_wide + w_narrow))
        w_wide, w_narrow, inner_h = round(w_wide * scale), round(w_narrow * scale), round(inner_h * scale)
        canvas = Image.new("RGB", (target_w, target_h), (241, 245, 249))
        x0 = (target_w - (w_wide + gap + w_narrow)) // 2
        y0 = (target_h - inner_h) // 2
        canvas.paste(wide.resize((w_wide, inner_h), Image.LANCZOS), (x0, y0))
        canvas.paste(narrow.resize((w_narrow, inner_h), Image.LANCZOS), (x0 + w_wide + gap, y0))
        save_webp(canvas, dest, (target_w, target_h), shot.quality)


def render_four_looks(shot: Shot, dest: pathlib.Path, build: bool, dry_run: bool) -> None:
    """Renders examples/centre in Plain, Brimstone (dark), Blood (dark), and Gumdrop into a 2x2 grid."""
    quad = (
        ("plain", "soot", False),
        ("brimstone", "brimstone", True),
        ("blood", "blood", True),
        ("gumdrop", "strawberry", False),
    )
    exe = ARTIFACTS / shot.binary
    if dry_run:
        print(f"[dry-run] {shot.name}: {exe.relative_to(ROOT)} x4 looks -> {dest}")
        return
    exe = ensure_binary(shot.binary, build)
    with tempfile.TemporaryDirectory() as tmp:
        tiles: list[Image.Image] = []
        for look, palette, dark in quad:
            png = pathlib.Path(tmp) / f"{look}.png"
            cmd = [str(exe), "--look", look, "--palette", palette, "--twice", "--picture", str(png)]
            if dark:
                cmd.append("--dark")
            subprocess.run(cmd, cwd=ROOT, check=True)
            tiles.append(Image.open(png).convert("RGB"))
        target_w, target_h = shot.size or (2016, 1266)
        gap, pad = 18, 18
        cell_w = (target_w - pad * 2 - gap) // 2
        cell_h = (target_h - pad * 2 - gap) // 2
        canvas = Image.new("RGB", (target_w, target_h), (15, 17, 22))
        for idx, tile in enumerate(tiles):
            col, row = idx % 2, idx // 2
            canvas.paste(tile.resize((cell_w, cell_h), Image.LANCZOS), (pad + col * (cell_w + gap), pad + row * (cell_h + gap)))
        save_webp(canvas, dest, (target_w, target_h), shot.quality)


def render_shot(shot: Shot, dest: pathlib.Path, build: bool, dry_run: bool) -> bool:
    if shot.kind == "media":
        print(f"[skip] {shot.name} ({shot.path}) — video/media asset ({shot.note})")
        return False
    if shot.kind == "share":
        cmd = ["node", str(ROOT / "site/share.mjs")]
        if dry_run:
            print(f"[dry-run] {shot.name}: {' '.join(cmd)} -> {dest}")
            return True
        if not shutil.which("node"):
            raise RuntimeError("node is required to render site/pictures/share.png")
        subprocess.run(cmd, cwd=ROOT, check=True)
        if dest != ROOT / shot.path:
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(ROOT / shot.path, dest)
        return True
    if shot.kind == "layout_pair":
        render_layout_pair(shot, dest, build, dry_run)
        return True
    if shot.kind == "four_looks":
        render_four_looks(shot, dest, build, dry_run)
        return True

    exe = ARTIFACTS / shot.binary
    if dry_run:
        print(f"[dry-run] {shot.name}: {exe.relative_to(ROOT)} {' '.join(shot.args)} -> {dest}")
        return True
    exe = ensure_binary(shot.binary, build)
    with tempfile.TemporaryDirectory() as tmp:
        raw = pathlib.Path(tmp) / "shot.png"
        argv = [str(exe), *(a.format(out=str(raw)) for a in shot.args)]
        subprocess.run(argv, cwd=ROOT, check=True)
        img = Image.open(raw).convert("RGB")
        if shot.trim:
            img = trim_ground(img)
        save_webp(img, dest, shot.size, shot.quality)
    return True


def discover_story_ids() -> set[str]:
    """Extracts every story ID declared under showcase/plays/."""
    ids: set[str] = set()
    for path in (ROOT / "showcase/plays").glob("*.blood"):
        ids.update(re.findall(r'id:\s*"([a-z0-9-]+/[a-z0-9-]+)"', path.read_text()))
    return ids


def check_manifest() -> int:
    """Verifies 100% alignment between MANIFEST, docs/pictures/, site/pictures/, and showcase stories."""
    errors: list[str] = []
    tracked = {shot.path for shot in MANIFEST}
    on_disk: set[str] = set()
    for folder in DIRS:
        if not folder.exists():
            errors.append(f"missing directory: {folder.relative_to(ROOT)}")
            continue
        for entry in sorted(folder.iterdir()):
            if entry.is_file():
                on_disk.add(entry.relative_to(ROOT).as_posix())

    missing = sorted(tracked - on_disk)
    untracked = sorted(on_disk - tracked)
    for m in missing:
        errors.append(f"missing file declared in MANIFEST: {m}")
    for u in untracked:
        errors.append(f"untracked file on disk not in MANIFEST: {u}")

    stories = discover_story_ids()
    for shot in MANIFEST:
        if shot.binary and shot.binary not in BINARIES:
            errors.append(f"{shot.name}: unknown binary {shot.binary!r}")
        if shot.story and shot.story not in stories:
            errors.append(f"{shot.name}: story {shot.story!r} not found in showcase/plays/")
        full = ROOT / shot.path
        if full.exists() and full.suffix in (".webp", ".png"):
            try:
                with Image.open(full) as im:
                    w, h = im.size
                if w <= 0 or h <= 0:
                    errors.append(f"{shot.path}: invalid dimensions {w}x{h}")
            except Exception as exc:
                errors.append(f"{shot.path}: unreadable image ({exc})")

    if errors:
        for err in errors:
            print("ERROR:", err, file=sys.stderr)
        return 1
    static_count = sum(1 for s in MANIFEST if s.kind != "media")
    print(f"pictures: {len(MANIFEST)} assets checked ({static_count} rendered screenshots, {len(MANIFEST) - static_count} media files), 0 missing, 0 untracked")
    return 0


def select_shots(names: Sequence[str], group: str | None) -> list[Shot]:
    shots = list(MANIFEST)
    if group == "docs":
        shots = [s for s in shots if s.path.startswith("docs/pictures/")]
    elif group == "site":
        shots = [s for s in shots if s.path.startswith("site/pictures/")]
    if names:
        wanted = set(names)
        by_key = {s.name: s for s in MANIFEST}
        by_stem = {pathlib.Path(s.path).stem: s for s in MANIFEST}
        picked: list[Shot] = []
        unknown: list[str] = []
        for n in names:
            shot = by_key.get(n) or by_stem.get(n)
            if shot is None:
                unknown.append(n)
            elif shot not in picked:
                picked.append(shot)
        if unknown:
            raise SystemExit(f"unknown picture target(s): {', '.join(unknown)} (run --list to see available targets)")
        return picked
    return shots


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Regenerate and verify static screenshots in docs/pictures/ and site/pictures/.")
    parser.add_argument("--list", action="store_true", help="List every tracked picture target and exit.")
    parser.add_argument("--check", action="store_true", help="Verify manifest, story IDs, and all files on disk without rendering.")
    parser.add_argument("--build", action="store_true", help="Automatically compile missing Blood binaries into .artifacts/.")
    parser.add_argument("--dry-run", action="store_true", help="Print commands without writing files.")
    parser.add_argument("--group", choices=("docs", "site"), help="Restrict to docs/pictures/ or site/pictures/.")
    parser.add_argument("--only", nargs="+", metavar="NAME", help="Render only specific targets by manifest name.")
    parser.add_argument("--out", type=pathlib.Path, help="Write outputs under this directory instead of overwriting repo files.")
    args = parser.parse_args(argv)

    if args.list:
        for s in select_shots(args.only or (), args.group):
            exists = "ok" if (ROOT / s.path).exists() else "MISSING"
            dims = f"{s.size[0]}x{s.size[1]}" if s.size else "-"
            src = s.binary or s.kind
            print(f"{s.name:18s} {s.kind:11s} {src:11s} {dims:11s} [{exists:7s}] {s.path}")
        return 0

    if args.check:
        return check_manifest()

    shots = select_shots(args.only or (), args.group)
    rendered = 0
    for shot in shots:
        dest = (args.out / shot.path) if args.out else (ROOT / shot.path)
        if render_shot(shot, dest, build=args.build, dry_run=args.dry_run):
            rendered += 1
            if not args.dry_run and dest.exists():
                print(f"wrote {dest} ({dest.stat().st_size // 1024} KB)", flush=True)
    print(f"done: {rendered} target(s) processed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
