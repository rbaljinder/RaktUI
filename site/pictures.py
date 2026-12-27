#!/usr/bin/env python3
"""Automated screenshot pipeline for docs/pictures/ and site/pictures/.

Keeps every static WebP/PNG screenshot committed in docs/pictures/ and site/pictures/
mapped to its exact Blood binary, story/specimen/page, look, palette, mode, and target
geometry so documentation and landing-page screenshots can be regenerated deterministically
without aspect-ratio distortion.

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
from dataclasses import dataclass
from typing import Sequence

from PIL import Image, ImageChops

ROOT = pathlib.Path(__file__).resolve().parent.parent
ARTIFACTS = ROOT / ".artifacts"
DIRS = (ROOT / "docs/pictures", ROOT / "site/pictures")

# Maximum allowed aspect-ratio drift when fit="exact" before refusing to stretch.
MAX_ASPECT_DRIFT = 0.04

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
    kind: str  # "app", "showcase", "layout_pair", "four_looks", "share", "curated", "media"
    binary: str = ""
    args: tuple[str, ...] = ()
    size: tuple[int, int] | None = None
    fit: str = "exact"  # "exact" (refuses stretch > 4%), "crop_top" (proportional width + top crop), "cover", "contain"
    trim: bool = False
    region: str = ""  # "", "left_half" (isolate left card of a side-by-side specimen before trimming)
    quality: int = 84
    story: str = ""
    page: str = ""
    look: str = "workshop"
    palette: str = "cobalt"
    dark: bool = False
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
        note="2x2 composite of examples/centre --open reports in Plain, Brimstone (dark), Blood (dark), and Gumdrop.",
    ),
    Shot(
        name="layout-dashboard",
        path="docs/pictures/layout-dashboard.webp",
        kind="layout_pair",
        binary="layouts",
        page="dashboard",
        look="workshop",
        palette="cobalt",
        dark=False,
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
        look="lumen",
        palette="teal",
        dark=True,
        size=(1091, 520),
        quality=84,
        note="examples/layouts --page drive (dark teal) wide + narrow side-by-side.",
    ),
    Shot(
        name="layout-form",
        path="docs/pictures/layout-form.webp",
        kind="layout_pair",
        binary="layouts",
        page="form",
        look="workshop",
        palette="cobalt",
        dark=False,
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
        look="workshop",
        palette="cobalt",
        dark=False,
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
        look="workshop",
        palette="cobalt",
        dark=False,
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
        note="Vein dark look in examples/agent (1440x900 @2x so all 3 panes and typography stay crisp).",
    ),
    Shot(
        name="answer",
        path="site/pictures/answer.webp",
        kind="app",
        binary="ask",
        args=("--look", "lumen", "--palette", "blood", "--dark", "--do", "ask Which groups run out first?", "--size", "1280x800", "--twice", "--picture", "{out}"),
        size=(1920, 1200),
        quality=84,
        note="Dark assistant screen answer ('Which groups run out first?') in examples/ask.",
    ),
    Shot(
        name="drives",
        path="site/pictures/drives.webp",
        kind="app",
        binary="centre",
        args=("--open", "drives", "--look", "porcelain", "--palette", "cobalt", "--size", "1440x926", "--twice", "--picture", "{out}"),
        size=(1800, 1157),
        quality=84,
        note="Whole Drives page (Kanban board view) in examples/centre (Porcelain light).",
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
    # --- site/pictures/ (Bloodpanel stories & gallery specimens) ---
    Shot(
        name="bloodpanel",
        path="site/pictures/bloodpanel.webp",
        kind="showcase",
        binary="showcase",
        story="charts/area",
        args=("--story", "charts/area", "--window", "--look", "lumen", "--palette", "blood", "--mode", "light", "--shot", "{out}"),
        size=(1920, 1234),
        quality=84,
        note="Full Bloodpanel window on charts/area with controls visible.",
    ),
    Shot(
        name="maker",
        path="site/pictures/maker.webp",
        kind="showcase",
        binary="showcase",
        story="maker/look",
        args=("--preset", "Poster", "--story", "maker/look", "--window", "--look", "mine", "--palette", "mine", "--mode", "light", "--shot", "{out}"),
        size=(1920, 1234),
        quality=84,
        note="Bloodpanel Look Maker with the yellow Poster preset selected.",
    ),
    Shot(
        name="week",
        path="site/pictures/week.webp",
        kind="showcase",
        binary="showcase",
        story="schedule/cells/cal-week",
        args=("--story", "schedule/cells/cal-week", "--look", "atelier", "--palette", "plum", "--mode", "light", "--shot", "{out}"),
        size=(1800, 1169),
        fit="contain",
        trim=True,
        quality=84,
        note="Calendar week-view specimen (schedule/cells/cal-week).",
    ),
    Shot(
        name="table",
        path="site/pictures/table.webp",
        kind="showcase",
        binary="showcase",
        story="tables/cells/bulk",
        args=("--story", "tables/cells/bulk", "--look", "ledger", "--palette", "emerald", "--mode", "light", "--shot", "{out}"),
        size=(1720, 501),
        fit="contain",
        trim=True,
        quality=84,
        note="Data table bulk-selection specimen (tables/cells/bulk).",
    ),
    Shot(
        name="assistant",
        path="site/pictures/assistant.webp",
        kind="showcase",
        binary="showcase",
        story="ai/cells/panel",
        args=("--story", "ai/cells/panel", "--look", "parlor", "--palette", "rose", "--mode", "light", "--shot", "{out}"),
        size=(1319, 1384),
        fit="crop_top",
        trim=True,
        quality=84,
        note="Assistant panel specimen (ai/cells/panel).",
    ),
    Shot(
        name="code",
        path="site/pictures/code.webp",
        kind="showcase",
        binary="showcase",
        story="editors/cells/code",
        args=("--story", "editors/cells/code", "--look", "lumen", "--palette", "cobalt", "--mode", "dark", "--shot", "{out}"),
        size=(871, 516),
        fit="contain",
        trim=True,
        region="left_half",
        quality=84,
        note="Dark SQL code editor specimen (left card of editors/cells/code).",
    ),
    Shot(
        name="board",
        path="site/pictures/board.webp",
        kind="showcase",
        binary="showcase",
        story="schedule/cells/board",
        args=("--width", "900", "--story", "schedule/cells/board", "--look", "lumen", "--palette", "sky", "--mode", "dark", "--shot", "{out}"),
        size=(1800, 1152),
        fit="contain",
        trim=True,
        quality=84,
        note="Dark resource schedule board specimen (schedule/cells/board).",
    ),
    Shot(
        name="whiteboard",
        path="site/pictures/whiteboard.webp",
        kind="showcase",
        binary="showcase",
        story="whiteboard/cells/picked",
        args=("--story", "whiteboard/cells/picked", "--look", "atelier", "--palette", "blood", "--mode", "light", "--shot", "{out}"),
        size=(1800, 1108),
        fit="crop_top",
        trim=True,
        quality=84,
        note="Interactive whiteboard specimen with selected shape (whiteboard/cells/picked).",
    ),
    Shot(
        name="diagram",
        path="site/pictures/diagram.webp",
        kind="showcase",
        binary="showcase",
        story="diagrams/cells/sequence",
        args=("--story", "diagrams/cells/sequence", "--look", "blood", "--palette", "blood", "--mode", "dark", "--shot", "{out}"),
        size=(1276, 850),
        fit="contain",
        trim=True,
        quality=84,
        note="Dark Mermaid sequence diagram specimen (diagrams/cells/sequence).",
    ),
    Shot(
        name="markdown",
        path="site/pictures/markdown.webp",
        kind="showcase",
        binary="showcase",
        story="markdown/cells/guide",
        args=("--story", "markdown/cells/guide", "--look", "riso", "--palette", "cobalt", "--mode", "light", "--shot", "{out}"),
        size=(1260, 840),
        fit="crop_top",
        trim=True,
        quality=84,
        note="Rendered Markdown guide specimen (markdown/cells/guide).",
    ),
    Shot(
        name="orders",
        path="site/pictures/orders.webp",
        kind="curated",
        size=(1400, 733),
        quality=84,
        note="Interactive capture from examples/records (SQLite source filtered to 'bergen').",
    ),
    Shot(
        name="card",
        path="site/pictures/card.webp",
        kind="curated",
        size=(1589, 704),
        quality=84,
        note="Cropped chart card from examples/centre Stock page ('O−, units a day').",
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


def fit_image(img: Image.Image, size: tuple[int, int] | None, fit: str, name: str) -> Image.Image:
    """Resizes or crops `img` to `size` without ever distorting aspect ratio."""
    out = img.convert("RGBA") if img.mode == "RGBA" else img.convert("RGB")
    if size is None or out.size == size:
        return out
    tw, th = size
    src_ar = out.width / max(1, out.height)
    dst_ar = tw / max(1, th)
    if fit == "exact":
        drift = abs(src_ar / dst_ar - 1.0)
        if drift > MAX_ASPECT_DRIFT:
            raise RuntimeError(
                f"{name}: refusing to stretch {out.width}x{out.height} (ar={src_ar:.3f}) "
                f"to {tw}x{th} (ar={dst_ar:.3f}, drift={drift:.1%}); adjust --size or use fit='crop_top'/'cover'"
            )
        return out.resize((tw, th), Image.LANCZOS)
    if fit == "crop_top":
        # Scale proportionally to cover the target width/height, anchored at top-left so left columns and headers stay intact.
        scale = max(tw / max(1, out.width), th / max(1, out.height))
        nw, nh = max(tw, round(out.width * scale)), max(th, round(out.height * scale))
        scaled = out.resize((nw, nh), Image.LANCZOS)
        return scaled.crop((0, 0, tw, th))
    if fit == "cover":
        scale = max(tw / max(1, out.width), th / max(1, out.height))
        nw, nh = max(tw, round(out.width * scale)), max(th, round(out.height * scale))
        scaled = out.resize((nw, nh), Image.LANCZOS)
        left = (nw - tw) // 2
        top = (nh - th) // 2
        return scaled.crop((left, top, left + tw, top + th))
    if fit == "contain":
        scale = min(tw / max(1, out.width), th / max(1, out.height))
        nw, nh = max(1, round(out.width * scale)), max(1, round(out.height * scale))
        scaled = out.resize((nw, nh), Image.LANCZOS)
        bg = out.getpixel((2, 2))
        canvas = Image.new(out.mode, (tw, th), bg)
        canvas.paste(scaled, ((tw - nw) // 2, (th - nh) // 2))
        return canvas
    raise ValueError(f"unknown fit mode: {fit!r}")


def save_webp(img: Image.Image, dest: pathlib.Path, size: tuple[int, int] | None, quality: int, fit: str = "exact", name: str = "") -> None:
    fitted = fit_image(img, size, fit, name or dest.name)
    dest.parent.mkdir(parents=True, exist_ok=True)
    fitted.save(dest, quality=quality, method=6)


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
    """Renders a layout page wide (1440x900) and narrow (420x900) and composites them side by side with a transparent gap."""
    exe = ARTIFACTS / shot.binary
    if dry_run:
        mode = "--dark" if shot.dark else ""
        print(f"[dry-run] {shot.name}: {exe.relative_to(ROOT)} --page {shot.page} --look {shot.look} --palette {shot.palette} {mode} (wide + narrow) -> {dest}")
        return
    exe = ensure_binary(shot.binary, build)
    with tempfile.TemporaryDirectory() as tmp:
        wide_png = pathlib.Path(tmp) / "wide.png"
        narrow_png = pathlib.Path(tmp) / "narrow.png"
        base = [str(exe), "--page", shot.page, "--look", shot.look, "--palette", shot.palette]
        if shot.dark:
            base.append("--dark")
        subprocess.run([*base, "--size", "1440x900", "--picture", str(wide_png)], cwd=ROOT, check=True)
        subprocess.run([*base, "--size", "420x900", "--picture", str(narrow_png)], cwd=ROOT, check=True)
        wide = Image.open(wide_png).convert("RGBA")
        narrow = Image.open(narrow_png).convert("RGBA")
        target_w, target_h = shot.size or (1091, 520)
        gap = 16
        w_wide = round(wide.width * target_h / wide.height)
        w_narrow = round(narrow.width * target_h / narrow.height)
        scale = min(1.0, (target_w - gap) / max(1, w_wide + w_narrow))
        w_wide, w_narrow, inner_h = round(w_wide * scale), round(w_narrow * scale), round(target_h * scale)
        canvas = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
        x0 = (target_w - (w_wide + gap + w_narrow)) // 2
        y0 = (target_h - inner_h) // 2
        canvas.paste(wide.resize((w_wide, inner_h), Image.LANCZOS), (x0, y0))
        canvas.paste(narrow.resize((w_narrow, inner_h), Image.LANCZOS), (x0 + w_wide + gap, y0))
        save_webp(canvas, dest, (target_w, target_h), shot.quality, fit="exact", name=shot.name)


def render_four_looks(shot: Shot, dest: pathlib.Path, build: bool, dry_run: bool) -> None:
    """Renders examples/centre --open reports in Plain, Brimstone (dark), Blood (dark), and Gumdrop into a 2x2 RGBA grid."""
    quad = (
        ("plain", "safety", False),
        ("brimstone", "brimstone", True),
        ("blood", "blood", True),
        ("gumdrop", "strawberry", False),
    )
    exe = ARTIFACTS / shot.binary
    if dry_run:
        print(f"[dry-run] {shot.name}: {exe.relative_to(ROOT)} --open reports x4 looks -> {dest}")
        return
    exe = ensure_binary(shot.binary, build)
    with tempfile.TemporaryDirectory() as tmp:
        tiles: list[Image.Image] = []
        for look, palette, dark in quad:
            png = pathlib.Path(tmp) / f"{look}.png"
            cmd = [str(exe), "--open", "reports", "--look", look, "--palette", palette, "--size", "1440x904", "--twice", "--picture", str(png)]
            if dark:
                cmd.append("--dark")
            subprocess.run(cmd, cwd=ROOT, check=True)
            tiles.append(Image.open(png).convert("RGBA"))
        target_w, target_h = shot.size or (2016, 1266)
        gap, pad = 16, 0
        cell_w = (target_w - pad * 2 - gap) // 2
        cell_h = (target_h - pad * 2 - gap) // 2
        canvas = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
        for idx, tile in enumerate(tiles):
            col, row = idx % 2, idx // 2
            fitted = fit_image(tile, (cell_w, cell_h), "exact", f"{shot.name}:{quad[idx][0]}")
            canvas.paste(fitted, (pad + col * (cell_w + gap), pad + row * (cell_h + gap)))
        save_webp(canvas, dest, (target_w, target_h), shot.quality, fit="exact", name=shot.name)


def render_shot(shot: Shot, dest: pathlib.Path, build: bool, dry_run: bool) -> bool:
    if shot.kind in ("media", "curated"):
        print(f"[skip] {shot.name} ({shot.path}) — {shot.kind} asset ({shot.note})")
        return False
    if shot.kind == "share":
        cmd = ["node", str(ROOT / "site/share.mjs")]
        if dry_run:
            print(f"[dry-run] {shot.name}: {' '.join(cmd)} -> {dest}")
            return True
        if not shutil.which("node"):
            raise RuntimeError("node is required to render site/pictures/share.png")
        tracked = ROOT / shot.path
        if dest.resolve() == tracked.resolve():
            subprocess.run(cmd, cwd=ROOT, check=True)
            return True
        with tempfile.TemporaryDirectory() as tmp:
            backup = pathlib.Path(tmp) / "share.backup.png"
            had_tracked = tracked.exists()
            if had_tracked:
                shutil.copy2(tracked, backup)
            try:
                subprocess.run(cmd, cwd=ROOT, check=True)
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(tracked, dest)
            finally:
                if had_tracked:
                    shutil.copy2(backup, tracked)
                elif tracked.exists():
                    tracked.unlink()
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
        if shot.region == "left_half":
            img = trim_ground(img.crop((0, 0, img.width // 2, img.height)))
        elif shot.region:
            raise ValueError(f"unknown region mode: {shot.region!r}")
        save_webp(img, dest, shot.size, shot.quality, fit=shot.fit, name=shot.name)
    return True


def discover_story_ids() -> set[str]:
    """Extracts every story ID declared under showcase/plays/ and gallery specimens under assets/cells/."""
    ids: set[str] = set()
    for path in (ROOT / "showcase/plays").glob("*.blood"):
        ids.update(re.findall(r'id:\s*"([a-z0-9-]+/[a-z0-9-]+)"', path.read_text()))
    cells_dir = ROOT / "assets/cells"
    if cells_dir.exists():
        for path in cells_dir.glob("*.txt"):
            area = path.stem
            for line in path.read_text().splitlines():
                parts = line.split()
                if parts:
                    ids.add(f"{area}/cells/{parts[0]}")
    return ids


def check_manifest() -> int:
    """Verifies 100% alignment between MANIFEST, docs/pictures/, site/pictures/, story IDs, and committed image dimensions."""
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
            errors.append(f"{shot.name}: story {shot.story!r} not found in showcase/plays/ or assets/cells/")
        if shot.fit not in ("exact", "crop_top", "cover", "contain"):
            errors.append(f"{shot.name}: unknown fit mode {shot.fit!r}")
        if shot.region not in ("", "left_half"):
            errors.append(f"{shot.name}: unknown region mode {shot.region!r}")
        full = ROOT / shot.path
        if full.exists() and full.suffix in (".webp", ".png"):
            try:
                with Image.open(full) as im:
                    w, h = im.size
                if w <= 0 or h <= 0:
                    errors.append(f"{shot.path}: invalid dimensions {w}x{h}")
                elif shot.size is not None and (w, h) != shot.size:
                    errors.append(f"{shot.path}: committed size is {w}x{h}, but MANIFEST lists {shot.size[0]}x{shot.size[1]}")
            except Exception as exc:
                errors.append(f"{shot.path}: unreadable image ({exc})")

    if errors:
        for err in errors:
            print("ERROR:", err, file=sys.stderr)
        return 1
    rendered_count = sum(1 for s in MANIFEST if s.kind not in ("media", "curated"))
    curated_count = sum(1 for s in MANIFEST if s.kind == "curated")
    media_count = sum(1 for s in MANIFEST if s.kind == "media")
    print(
        f"pictures: {len(MANIFEST)} assets checked "
        f"({rendered_count} automated screenshots, {curated_count} curated captures, {media_count} media files), "
        f"0 missing, 0 untracked, all dimensions match"
    )
    return 0


def select_shots(names: Sequence[str], group: str | None) -> list[Shot]:
    shots = list(MANIFEST)
    if group == "docs":
        shots = [s for s in shots if s.path.startswith("docs/pictures/")]
    elif group == "site":
        shots = [s for s in shots if s.path.startswith("site/pictures/")]
    if names:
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
    parser.add_argument("--check", action="store_true", help="Verify manifest, story/specimen IDs, committed dimensions, and disk files without rendering.")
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
            print(f"{s.name:18s} {s.kind:11s} {src:11s} {dims:11s} {s.fit:8s} [{exists:7s}] {s.path}")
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
