#!/usr/bin/env python3
"""Tier 3 `.rakt` declarative screen DSL compiler -> Scoped Blood UI code or DrawnAnswer JSONL.

Supports: screen, hero, heading, text, stats/metric, bars/bar, table/row, form/field,
callout, progress, code, buttons.

Usage:
    python3 tools/rakt_dsl.py input.rakt -o output.blood [--namespace my_app]
    python3 tools/rakt_dsl.py input.rakt --jsonl
    python3 tools/rakt_dsl.py --self-test
"""

from __future__ import annotations
import argparse
import json
import shlex
import sys
from dataclasses import dataclass, field


@dataclass
class Block:
    id: str
    kind: str
    title: str = ""
    body: str = ""
    note: str = ""
    tone: str = "info"
    preset: str = "cobalt-glass"
    primary: str = ""
    secondary: str = ""
    value: int = 50
    max_val: int = 100
    language: str = "blood"
    items: list[tuple[str, str]] = field(default_factory=list)
    columns: list[str] = field(default_factory=list)
    rows: list[list[str]] = field(default_factory=list)


@dataclass
class ScreenDoc:
    title: str = "Untitled Screen"
    blocks: list[Block] = field(default_factory=list)
    errors: list[tuple[int, str]] = field(default_factory=list)


TONES = {
    "neutral": "Neutral",
    "info": "Info",
    "good": "Good",
    "success": "Good",
    "warning": "Warning",
    "warn": "Warning",
    "critical": "Critical",
    "error": "Critical",
    "danger": "Critical",
    "accent": "Accent",
}


def blood_str(s: str) -> str:
    return json.dumps(s, ensure_ascii=False)


def slug_id(label: str) -> str:
    out = "".join(ch.lower() if ch.isalnum() else "_" for ch in label).strip("_")
    return out or "field"


def parse_rakt(src: str) -> ScreenDoc:
    doc = ScreenDoc()
    next_id = 1
    for line_no, raw in enumerate(src.splitlines(), start=1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        try:
            tokens = shlex.split(line, comments=True)
        except ValueError as e:
            doc.errors.append((line_no, str(e)))
            continue
        if not tokens:
            continue
        pos: list[str] = []
        kvs: dict[str, str] = {}
        for tok in tokens:
            if "=" in tok and not tok.startswith("="):
                k, v = tok.split("=", 1)
                if k.isidentifier():
                    kvs[k] = v
                    continue
            pos.append(tok)
        if not pos:
            continue
        kw = pos[0].lower()

        if kw == "screen":
            if len(pos) >= 2:
                doc.title = pos[1]
            else:
                doc.errors.append((line_no, "screen expects a title string"))
        elif kw == "hero":
            preset = kvs.get("preset") or (pos[1] if len(pos) >= 3 else "cobalt-glass")
            title = pos[2] if len(pos) >= 3 else (pos[1] if len(pos) >= 2 else "Overview")
            doc.blocks.append(Block(id=f"blk_{next_id}", kind="hero", preset=preset, title=title, note=kvs.get("note", "")))
            next_id += 1
        elif kw == "heading":
            doc.blocks.append(Block(id=f"blk_{next_id}", kind="heading", title=pos[1] if len(pos) >= 2 else "Heading", note=kvs.get("note", "")))
            next_id += 1
        elif kw == "text":
            doc.blocks.append(Block(id=f"blk_{next_id}", kind="text", body=pos[1] if len(pos) >= 2 else ""))
            next_id += 1
        elif kw == "stats":
            doc.blocks.append(Block(id=f"blk_{next_id}", kind="stats", title=pos[1] if len(pos) >= 2 else "Metrics"))
            next_id += 1
        elif kw == "metric":
            if doc.blocks and doc.blocks[-1].kind == "stats":
                doc.blocks[-1].items.append((pos[1] if len(pos) >= 2 else "Metric", pos[2] if len(pos) >= 3 else "0"))
            else:
                doc.errors.append((line_no, "metric must appear inside a stats block"))
        elif kw == "bars":
            tone, title = "info", "Chart"
            if len(pos) >= 2 and pos[1].lower() in TONES:
                tone = pos[1].lower()
                if len(pos) >= 3:
                    title = pos[2]
            elif len(pos) >= 2:
                title = pos[1]
            doc.blocks.append(Block(id=f"blk_{next_id}", kind="bars", title=title, tone=tone))
            next_id += 1
        elif kw == "bar":
            if doc.blocks and doc.blocks[-1].kind == "bars":
                doc.blocks[-1].items.append((pos[1] if len(pos) >= 2 else "Item", pos[2] if len(pos) >= 3 else "10"))
            else:
                doc.errors.append((line_no, "bar must appear inside a bars block"))
        elif kw == "table":
            title = pos[1] if len(pos) >= 2 else "Table"
            cols = [c.strip() for c in kvs.get("columns", "Name,Value").split(",") if c.strip()]
            doc.blocks.append(Block(id=f"blk_{next_id}", kind="table", title=title, columns=cols))
            next_id += 1
        elif kw == "row":
            if doc.blocks and doc.blocks[-1].kind == "table":
                doc.blocks[-1].rows.append(pos[1:])
            else:
                doc.errors.append((line_no, "row must appear inside a table block"))
        elif kw == "form":
            title = pos[1] if len(pos) >= 2 else "Form"
            submit = kvs.get("submit", "Save")
            doc.blocks.append(Block(id=f"blk_{next_id}", kind="form", title=title, primary=submit, note=kvs.get("note", "")))
            next_id += 1
        elif kw == "field":
            if doc.blocks and doc.blocks[-1].kind == "form":
                lbl = pos[1] if len(pos) >= 2 else "Field"
                kind = pos[2] if len(pos) >= 3 else "text"
                doc.blocks[-1].items.append((lbl, kind))
            else:
                doc.errors.append((line_no, "field must appear inside a form block"))
        elif kw == "callout":
            tone, ix = "info", 1
            if len(pos) >= 2 and pos[1].lower() in TONES:
                tone, ix = pos[1].lower(), 2
            title = pos[ix] if ix < len(pos) else "Note"
            body = pos[ix + 1] if ix + 1 < len(pos) else ""
            doc.blocks.append(Block(id=f"blk_{next_id}", kind="callout", title=title, body=body, tone=tone))
            next_id += 1
        elif kw == "progress":
            tone, ix = "info", 1
            if len(pos) >= 2 and pos[1].lower() in TONES:
                tone, ix = pos[1].lower(), 2
            title = pos[ix] if ix < len(pos) else "Progress"
            ratio = pos[ix + 1] if ix + 1 < len(pos) else "50/100"
            if "/" in ratio:
                a, b = ratio.split("/", 1)
                val, max_v = int(a), max(int(b), 1)
            else:
                val, max_v = int(ratio), 100
            doc.blocks.append(Block(id=f"blk_{next_id}", kind="progress", title=title, value=val, max_val=max_v, tone=tone))
            next_id += 1
        elif kw == "code":
            lang = pos[1] if len(pos) >= 2 else "blood"
            title = pos[2] if len(pos) >= 3 else "snippet.blood"
            body = pos[3] if len(pos) >= 4 else ""
            doc.blocks.append(Block(id=f"blk_{next_id}", kind="code", language=lang, title=title, body=body))
            next_id += 1
        elif kw == "buttons":
            pri = kvs.get("primary") or (pos[1] if len(pos) >= 2 else "Continue")
            sec = kvs.get("secondary") or (pos[2] if len(pos) >= 3 else "")
            doc.blocks.append(Block(id=f"blk_{next_id}", kind="buttons", primary=pri, secondary=sec))
            next_id += 1
        else:
            doc.errors.append((line_no, f"unknown directive `{kw}`"))
    return doc


def emit_jsonl(doc: ScreenDoc) -> str:
    lines: list[str] = []
    for b in doc.blocks:
        if b.kind == "hero":
            obj: dict[str, object] = {"id": b.id, "kind": "heading", "text": b.title, "note": b.note or b.preset}
        elif b.kind == "heading":
            obj = {"id": b.id, "kind": "heading", "text": b.title}
            if b.note:
                obj["note"] = b.note
        elif b.kind == "text":
            obj = {"id": b.id, "kind": "words", "text": b.body}
        elif b.kind == "stats":
            obj = {"id": b.id, "kind": "stats", "items": [{"label": l, "value": v} for l, v in b.items]}
        elif b.kind == "bars":
            obj = {"id": b.id, "kind": "bars", "title": b.title, "labels": [l for l, _ in b.items], "values": [int(v) for _, v in b.items]}
        elif b.kind == "table":
            obj = {"id": b.id, "kind": "table", "title": b.title, "columns": b.columns, "rows": b.rows}
        elif b.kind == "form":
            obj = {"id": b.id, "kind": "callout", "tone": "info", "title": b.title, "text": ", ".join(l for l, _ in b.items)}
        elif b.kind == "callout":
            obj = {"id": b.id, "kind": "callout", "tone": b.tone, "title": b.title, "text": b.body}
        elif b.kind == "progress":
            obj = {"id": b.id, "kind": "progress", "label": b.title, "value": b.value, "max": b.max_val}
        elif b.kind == "code":
            obj = {"id": b.id, "kind": "code", "title": b.title, "language": b.language, "text": b.body}
        else:
            items = [{"label": b.primary, "action": f"primary_{b.id}", "look": "primary"}]
            if b.secondary:
                items.append({"label": b.secondary, "action": f"secondary_{b.id}"})
            obj = {"id": b.id, "kind": "buttons", "items": items}
        lines.append(json.dumps(obj, ensure_ascii=False, separators=(",", ":")))
    return "\n".join(lines)


def emit_blood(doc: ScreenDoc, ns: str = "generated_screen") -> str:
    out = [
        f"/// Generated by tools/rakt_dsl.py from `.rakt` screen \"{doc.title}\".",
        f"namespace {ns}",
        "",
        "pub fn draw_screen<Msg: std.Clone + std.Storable>(mut v: ui.View<Msg>, t: raktui.Theme, on_action: |str| -> Msg) {",
        "    raktui.screen(mut v, t, \"screen\") { u =>",
    ]
    for b in doc.blocks:
        tone = "." + TONES.get(b.tone, "Info")
        if b.kind == "hero":
            out.append(f"        u.hero_textured(92.0, raktui.TextureSpec.preset({blood_str(b.preset)}).with_scrim(0.32).with_radius(12.0)) {{ u =>")
            out.append(f"            u.heading({blood_str(b.title)})")
            if b.note:
                out.append(f"            u.muted({blood_str(b.note)})")
            out.append("        }")
        elif b.kind == "heading":
            out.append(f"        u.heading({blood_str(b.title)})")
            if b.note:
                out.append(f"        u.muted({blood_str(b.note)})")
        elif b.kind == "text":
            out.append(f"        u.words({blood_str(b.body)})")
        elif b.kind == "callout":
            out.append(f"        u.callout({tone}, {blood_str(b.title)}, {blood_str(b.body)})")
        elif b.kind == "progress":
            pct = round(b.value / max(b.max_val, 1) * 100.0, 1)
            out.append(f"        u.meter({blood_str(b.title)}, {pct}, {tone}, {blood_str(f'{int(pct)}%')})")
        elif b.kind == "buttons":
            out.append("        u.row { u =>")
            out.append(f"            u.primary({blood_str(b.primary)}, on_action({blood_str('primary_' + b.id)}))")
            if b.secondary:
                out.append(f"            u.btn({blood_str(b.secondary)}, on_action({blood_str('secondary_' + b.id)}))")
            out.append("        }")
        elif b.kind == "stats":
            out.append("        u.kpis { u =>")
            for lbl, val in b.items:
                out.append(f"            u.kpi({blood_str(lbl)}, {blood_str(val)})")
            out.append("        }")
        elif b.kind == "bars":
            pairs = ", ".join(f"({blood_str(lbl)}, {float(val):.1f})" for lbl, val in b.items)
            out.append(f"        u.bar_chart({blood_str(b.title)}, [{pairs}], {tone})")
        elif b.kind == "table":
            cols = ", ".join(blood_str(c) for c in b.columns)
            rows = ", ".join("[" + ", ".join(blood_str(cell) for cell in r) + "]" for r in b.rows)
            if b.title:
                out.append(f"        u.subheading({blood_str(b.title)})")
            out.append(f"        u.table([{cols}], [{rows}])")
        elif b.kind == "form":
            out.append(f"        u.form(raktui.FormSpec {{ title: {blood_str(b.title)}, submit_label: {blood_str(b.primary or 'Save')} }}, raktui.FormChecks {{}}, raktui.FormStatus {{}}, on_action({blood_str('submit_' + b.id)}), on_action({blood_str('reset_' + b.id)})) {{ f =>")
            for lbl, raw_kind in b.items:
                req = raw_kind.endswith("*")
                kind = raw_kind.rstrip("*").lower()
                fid = slug_id(lbl)
                opts = "raktui.F { req: true }" if req else "raktui.F {}"
                if kind == "email":
                    out.append(f"            f.email({blood_str(fid)}, {blood_str(lbl)}, \"\", {opts}) {{ _ => on_action({blood_str('edit_' + fid)}) }}")
                elif kind == "phone":
                    out.append(f"            f.masked({blood_str(fid)}, {blood_str(lbl)}, .Phone, \"\", {opts}) {{ _ => on_action({blood_str('edit_' + fid)}) }}")
                elif kind == "date":
                    out.append(f"            f.date({blood_str(fid)}, {blood_str(lbl)}, \"\", {opts}) {{ _ => on_action({blood_str('edit_' + fid)}) }}")
                elif kind == "money":
                    out.append(f"            f.money({blood_str(fid)}, {blood_str(lbl)}, \"\", {opts}) {{ _ => on_action({blood_str('edit_' + fid)}) }}")
                elif kind == "number":
                    out.append(f"            f.number({blood_str(fid)}, {blood_str(lbl)}, \"\", {opts}) {{ _ => on_action({blood_str('edit_' + fid)}) }}")
                else:
                    out.append(f"            f.text({blood_str(fid)}, {blood_str(lbl)}, \"\", {opts}) {{ _ => on_action({blood_str('edit_' + fid)}) }}")
            out.append("        }")
        elif b.kind == "code":
            out.append(f"        u.code({blood_str(b.title)}, {blood_str(b.language)}, {blood_str(b.body)})")
    out.append("    }")
    out.append("}")
    return "\n".join(out) + "\n"


def self_test() -> int:
    sample = """screen "Release Readiness"
  hero cobalt-glass "Q4 Release" note="Updated 2m ago · live"
  stats
    metric "Services" "14 / 14"
    metric "P95" "18 ms"
  table "Active Rollouts" columns="Region,Status,Traffic"
    row "US-West" "Healthy" "100%"
    row "EU-Central" "Canary" "25%"
  form "Approve Release" submit="Promote"
    field "Approver" text*
    field "Email" email*
    field "Phone" phone
  callout good "Healthy" "All checks green."
  progress info "Rollout" 80/100
  buttons primary="Promote" secondary="Hold"
"""
    doc = parse_rakt(sample)
    assert not doc.errors, f"unexpected errors: {doc.errors}"
    assert doc.title == "Release Readiness" and len(doc.blocks) == 7
    jl = emit_jsonl(doc)
    assert len(jl.splitlines()) == 7
    bl = emit_blood(doc, "release_ui")
    assert "namespace release_ui" in bl
    assert "u.hero_textured(" in bl
    assert "u.table(" in bl
    assert "u.form(" in bl and "f.email(" in bl
    assert "u.callout(.Good," in bl
    print("rakt_dsl.py self-test: ok (7 blocks incl. hero/table/form -> JSONL & scoped Ui<Msg>/Form<Msg> Blood)")
    return 0


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description="Compile .rakt screen markup into scoped Blood or DrawnAnswer JSONL.")
    ap.add_argument("input", nargs="?", help="Path to .rakt file")
    ap.add_argument("-o", "--output", help="Output file path (default: stdout)")
    ap.add_argument("--jsonl", action="store_true", help="Emit DrawnAnswer JSONL instead of Blood code")
    ap.add_argument("--namespace", default="generated_screen", help="Target Blood namespace")
    ap.add_argument("--self-test", action="store_true", help="Run built-in compiler self-test")
    args = ap.parse_args(argv)
    if args.self_test:
        return self_test()
    if not args.input:
        ap.error("provide an input .rakt file or --self-test")
    with open(args.input, "r", encoding="utf-8") as fh:
        doc = parse_rakt(fh.read())
    if doc.errors:
        for ln, msg in doc.errors:
            print(f"{args.input}:{ln}: error: {msg}", file=sys.stderr)
        return 1
    rendered = emit_jsonl(doc) if args.jsonl else emit_blood(doc, args.namespace)
    if args.output:
        with open(args.output, "w", encoding="utf-8") as fh:
            fh.write(rendered)
    else:
        sys.stdout.write(rendered)
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
