#!/usr/bin/env python3
"""Tier 3 `.rakt` declarative screen DSL compiler -> Blood UI code or DrawnAnswer JSONL.

Usage:
    python3 tools/rakt_dsl.py input.rakt -o output.blood [--namespace my_app]
    python3 tools/rakt_dsl.py input.rakt --jsonl
    python3 tools/rakt_dsl.py --self-test
"""

from __future__ import annotations
import argparse
import json
import re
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
    primary: str = ""
    secondary: str = ""
    primary_action: str = ""
    secondary_action: str = ""
    value: int = 50
    max_val: int = 100
    language: str = "blood"
    items: list[tuple[str, str]] = field(default_factory=list)


@dataclass
class ScreenDoc:
    title: str = "Untitled Screen"
    queries: list[tuple[str, str]] = field(default_factory=list)
    mutations: list[tuple[str, str]] = field(default_factory=list)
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
        elif kw == "query":
            if len(pos) >= 2:
                doc.queries.append((pos[1], kvs.get("source") or (pos[2] if len(pos) >= 3 else "")))
            else:
                doc.errors.append((line_no, "query expects a name string"))
        elif kw == "mutate":
            if len(pos) >= 2:
                doc.mutations.append((pos[1], kvs.get("action") or (pos[2] if len(pos) >= 3 else pos[1])))
            else:
                doc.errors.append((line_no, "mutate expects a name string"))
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
                val = int(a) if a.isdigit() else 50
                max_v = max(int(b), 1) if b.isdigit() else 100
            else:
                val = int(ratio) if ratio.isdigit() else 50
                max_v = 100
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
            bid = f"blk_{next_id}"
            doc.blocks.append(Block(
                id=bid, kind="buttons", primary=pri, secondary=sec,
                primary_action=kvs.get("on_primary") or f"primary_{bid}",
                secondary_action=kvs.get("on_secondary") or f"secondary_{bid}",
            ))
            next_id += 1
        else:
            doc.errors.append((line_no, f"unknown directive `{kw}`"))
    return doc


def emit_jsonl(doc: ScreenDoc) -> str:
    lines: list[str] = []
    for b in doc.blocks:
        if b.kind == "heading":
            obj: dict[str, object] = {"id": b.id, "kind": "heading", "text": b.title}
            if b.note:
                obj["note"] = b.note
        elif b.kind == "text":
            obj = {"id": b.id, "kind": "words", "text": b.body}
        elif b.kind == "stats":
            obj = {"id": b.id, "kind": "stats", "items": [{"label": l, "value": v} for l, v in b.items]}
        elif b.kind == "bars":
            obj = {"id": b.id, "kind": "bars", "title": b.title, "labels": [l for l, _ in b.items], "values": [int(v) for _, v in b.items]}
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
        "pub fn draw_screen<Msg: std.Clone>(mut v: ui.View<Msg>, t: raktui.Theme, on_action: |str| -> Msg) {",
        "    v.col(\"screen\", ui.Box { w: .Fill, h: .Hug, pad: ui.Insets.all(20.0), gap: 14.0 }) { v =>",
    ]
    for b in doc.blocks:
        tone = "." + TONES.get(b.tone, "Info")
        if b.kind == "heading":
            out.append(f"        raktui.heading(mut v, t, {blood_str(b.id)}, .Md, {blood_str(b.title)})")
            if b.note:
                out.append(f"        raktui.words(mut v, t, {blood_str(b.id + '_n')}, {blood_str(b.note)}, raktui.WordsSpec {{ size: .Xs, ink: .Muted }})")
        elif b.kind == "text":
            out.append(f"        raktui.words(mut v, t, {blood_str(b.id)}, {blood_str(b.body)}, raktui.WordsSpec {{ size: .Sm, fit: .Wrap }})")
        elif b.kind == "callout":
            out.append(f"        raktui.callout(mut v, t, {blood_str(b.id)}, raktui.CalloutSpec {{ tone: {tone}, title: {blood_str(b.title)}, said: {blood_str(b.body)} }}, .None)")
        elif b.kind == "progress":
            pct = round(b.value / max(b.max_val, 1) * 100.0, 1)
            out.append(f"        raktui.meter(mut v, t, {blood_str(b.id)}, {pct}, raktui.MeterSpec {{ tone: {tone}, label: {blood_str(b.title)}, shown: {blood_str(f'{int(pct)}%')} }})")
        elif b.kind == "buttons":
            out.append(f"        v.row({blood_str(b.id)}, ui.Box {{ gap: 8.0 }}) {{ v =>")
            out.append(f"            raktui.button(mut v, t, \"pri\", {blood_str(b.primary)}, raktui.ButtonSpec {{ size: .Sm, variant: .Primary }}, on_action({blood_str('primary_' + b.id)}))")
            if b.secondary:
                out.append(f"            raktui.button(mut v, t, \"sec\", {blood_str(b.secondary)}, raktui.ButtonSpec {{ size: .Sm, variant: .Outline }}, on_action({blood_str('secondary_' + b.id)}))")
            out.append("        }")
        elif b.kind == "stats":
            out.append(f"        v.row({blood_str(b.id)}, ui.Box {{ w: .Fill, gap: 10.0 }}) {{ v =>")
            for idx, (lbl, val) in enumerate(b.items):
                out.append(f"            raktui.card(mut v, t, \"st-{idx}\", raktui.CardSpec {{ title: {blood_str(val)}, said: {blood_str(lbl)} }}) {{ _ => () }}")
            out.append("        }")
        elif b.kind == "code":
            out.append(f"        raktui.code_block(mut v, t, {blood_str(b.id)}, {blood_str(b.body)}, raktui.CodeBlockSpec {{}})")
    out.append("    }")
    out.append("}")
    return "\n".join(out) + "\n"


BIND_RE = re.compile(r"\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}")


def snake_ident(key: str) -> str:
    return re.sub(r"[^a-zA-Z0-9_]", "_", key).strip("_") or "field"


def pascal_ident(key: str) -> str:
    parts = [p for p in re.split(r"[^a-zA-Z0-9]+", key) if p]
    return "".join(p[:1].upper() + p[1:] for p in parts) or "Action"


def collect_bindings(doc: ScreenDoc) -> list[str]:
    seen: list[str] = []
    def scan(text: str) -> None:
        for m in BIND_RE.finditer(text):
            k = m.group(1)
            if k not in seen:
                seen.append(k)
    scan(doc.title)
    for b in doc.blocks:
        for s in (b.title, b.body, b.note, b.primary, b.secondary):
            scan(s)
        for l, v in b.items:
            scan(l)
            scan(v)
    return seen


def blood_interp(s: str) -> str:
    def repl(m: re.Match[str]) -> str:
        return "${data." + snake_ident(m.group(1)) + "}"
    replaced = BIND_RE.sub(repl, s)
    return json.dumps(replaced, ensure_ascii=False)


def emit_live_blood(doc: ScreenDoc, ns: str = "generated_screen") -> str:
    bindings = collect_bindings(doc)
    out = [
        f"/// Generated by tools/rakt_dsl.py --live from `.rakt` screen \"{doc.title}\".",
        f"namespace {ns}",
        "",
        "/// Typed reactive screen data bound to `{{...}}` placeholders.",
        "@derive(Eq, Show)",
        "pub struct ScreenData {",
    ]
    if bindings:
        for k in bindings:
            out.append(f"    pub {snake_ident(k)}: str = \"\"")
    else:
        out.append("    pub title: str = \"\"")
    out.append("}")
    out.append("")
    out.append("/// Async queries and mutations declared via `query` / `mutate` directives for `raktui.LiveApp`.")
    out.append("@derive(Eq, Show)")
    out.append("pub enum ScreenWant {")
    for q_name, q_src in doc.queries:
        out.append(f"    /// source: {q_src}")
        out.append(f"    Fetch{pascal_ident(q_name)}")
    for m_name, m_act in doc.mutations:
        out.append(f"    /// action: {m_act}")
        out.append(f"    Mutate{pascal_ident(m_name)}")
    if not doc.queries and not doc.mutations:
        out.append("    Refresh")
    out.append("}")
    out.append("")
    out.append("pub fn draw_screen<Msg: std.Clone>(mut v: ui.View<Msg>, t: raktui.Theme, data: ScreenData, on_action: (str) -> Msg) {")
    out.append("    v.col(\"screen\", ui.Box { w: .Fill, h: .Hug, pad: ui.Insets.all(20.0), gap: 14.0 }) { v =>")
    for b in doc.blocks:
        tone = "." + TONES.get(b.tone, "Info")
        if b.kind == "heading":
            out.append(f"        raktui.heading(mut v, t, {blood_str(b.id)}, .Md, {blood_interp(b.title)})")
            if b.note:
                out.append(f"        raktui.words(mut v, t, {blood_str(b.id + '_n')}, {blood_interp(b.note)}, raktui.WordsSpec {{ size: .Xs, ink: .Muted }})")
        elif b.kind == "text":
            out.append(f"        raktui.words(mut v, t, {blood_str(b.id)}, {blood_interp(b.body)}, raktui.WordsSpec {{ size: .Sm, fit: .Wrap }})")
        elif b.kind == "callout":
            out.append(f"        raktui.callout(mut v, t, {blood_str(b.id)}, raktui.CalloutSpec {{ tone: {tone}, title: {blood_interp(b.title)}, said: {blood_interp(b.body)} }}, .None)")
        elif b.kind == "progress":
            pct = round(b.value / max(b.max_val, 1) * 100.0, 1)
            out.append(f"        raktui.meter(mut v, t, {blood_str(b.id)}, {pct}, raktui.MeterSpec {{ tone: {tone}, label: {blood_interp(b.title)}, shown: {blood_str(f'{int(pct)}%')} }})")
        elif b.kind == "buttons":
            out.append(f"        v.row({blood_str(b.id)}, ui.Box {{ gap: 8.0 }}) {{ v =>")
            out.append(f"            raktui.button(mut v, t, \"pri\", {blood_interp(b.primary)}, raktui.ButtonSpec {{ size: .Sm, variant: .Primary }}, on_action({blood_str(b.primary_action)}))")
            if b.secondary:
                out.append(f"            raktui.button(mut v, t, \"sec\", {blood_interp(b.secondary)}, raktui.ButtonSpec {{ size: .Sm, variant: .Outline }}, on_action({blood_str(b.secondary_action)}))")
            out.append("        }")
        elif b.kind == "stats":
            out.append(f"        v.row({blood_str(b.id)}, ui.Box {{ w: .Fill, gap: 10.0 }}) {{ v =>")
            for idx, (lbl, val) in enumerate(b.items):
                out.append(f"            raktui.card(mut v, t, \"st-{idx}\", raktui.CardSpec {{ title: {blood_interp(val)}, said: {blood_interp(lbl)} }}) {{ _ => () }}")
            out.append("        }")
        elif b.kind == "code":
            out.append(f"        raktui.code_block(mut v, t, {blood_str(b.id)}, {blood_interp(b.body)}, raktui.CodeBlockSpec {{}})")
    out.append("    }")
    out.append("}")
    return "\n".join(out) + "\n"


def self_test() -> int:
    sample = """screen "Release Readiness"
  query "release" source="/api/releases/current"
  mutate "promote" action="promote_canary"
  heading "{{release.name}}" note="Updated {{release.updated}} · live"
  stats
    metric "Services" "{{release.services}}"
    metric "P95" "{{release.p95}}"
  callout good "Healthy" "All checks green."
  progress info "Rollout" 80/100
  buttons primary="Promote" on_primary="promote_canary" secondary="Hold" on_secondary="hold_canary"
"""
    doc = parse_rakt(sample)
    assert not doc.errors, f"unexpected errors: {doc.errors}"
    assert doc.title == "Release Readiness" and len(doc.blocks) == 5
    assert doc.queries == [("release", "/api/releases/current")]
    assert doc.mutations == [("promote", "promote_canary")]
    jl = emit_jsonl(doc)
    assert len(jl.splitlines()) == 5
    bl = emit_blood(doc, "release_ui")
    assert "namespace release_ui" in bl and "raktui.callout" in bl
    live_bl = emit_live_blood(doc, "release_live")
    assert "pub struct ScreenData" in live_bl and "pub release_name: str" in live_bl
    assert "FetchRelease" in live_bl and "MutatePromote" in live_bl and '"promote_canary"' in live_bl
    print("rakt_dsl.py self-test: ok (5 blocks + query/mutate + live bindings -> JSONL & Blood)")
    return 0


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description="Compile .rakt screen markup into Blood or DrawnAnswer JSONL.")
    ap.add_argument("input", nargs="?", help="Path to .rakt file")
    ap.add_argument("-o", "--output", help="Output file path (default: stdout)")
    ap.add_argument("--jsonl", action="store_true", help="Emit DrawnAnswer JSONL instead of Blood code")
    ap.add_argument("--live", action="store_true", help="Emit typed ScreenData + ScreenWant LiveApp Blood scaffolding")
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
    if args.jsonl:
        rendered = emit_jsonl(doc)
    elif args.live:
        rendered = emit_live_blood(doc, args.namespace)
    else:
        rendered = emit_blood(doc, args.namespace)
    if args.output:
        with open(args.output, "w", encoding="utf-8") as fh:
            fh.write(rendered)
    else:
        sys.stdout.write(rendered)
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
