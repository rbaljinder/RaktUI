#!/usr/bin/env python3
"""Tier 3 `.rakt` declarative screen DSL compiler -> Scoped Blood UI, DrawnAnswer JSONL, or semantic HTML5 + SVG.

Supports: screen, hero, heading, text, stats/metric, bars/bar, lines/point, table/row,
kanban/column/card, timeline/event, form/field, callout, progress, code, buttons.

Usage:
    python3 tools/rakt_dsl.py input.rakt -o output.blood [--namespace my_app]
    python3 tools/rakt_dsl.py input.rakt --jsonl
    python3 tools/rakt_dsl.py input.rakt --html
    python3 tools/rakt_dsl.py input.rakt --page -o preview.html
    python3 tools/rakt_dsl.py --self-test
"""

from __future__ import annotations
import argparse
import html as _html
import json
import shlex
import sys
from dataclasses import dataclass, field


@dataclass
class TimelineItem:
    when: str
    title: str
    note: str = ""
    tone: str = "info"


@dataclass
class KanbanColumn:
    title: str
    cards: list[tuple[str, str]] = field(default_factory=list)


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
    events: list[TimelineItem] = field(default_factory=list)
    kanban_cols: list[KanbanColumn] = field(default_factory=list)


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


def parse_num(raw: str, default: float = 0.0) -> float:
    try:
        return float(raw)
    except ValueError:
        return default


def parse_rakt(src: str) -> ScreenDoc:
    doc = ScreenDoc()
    next_id = 1
    for line_no, raw in enumerate(src.splitlines(), start=1):
        line = raw.strip()
        if not line or line.startswith("#") or line.startswith("```"):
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
        elif kw == "lines":
            title = pos[1] if len(pos) >= 2 else "Trend"
            doc.blocks.append(Block(id=f"blk_{next_id}", kind="lines", title=title))
            next_id += 1
        elif kw == "point":
            if doc.blocks and doc.blocks[-1].kind == "lines":
                doc.blocks[-1].items.append((pos[1] if len(pos) >= 2 else "Pt", pos[2] if len(pos) >= 3 else "0"))
            else:
                doc.errors.append((line_no, "point must appear inside a lines block"))
        elif kw == "timeline":
            title = pos[1] if len(pos) >= 2 else "Timeline"
            doc.blocks.append(Block(id=f"blk_{next_id}", kind="timeline", title=title))
            next_id += 1
        elif kw == "event":
            if doc.blocks and doc.blocks[-1].kind == "timeline":
                when = pos[1] if len(pos) >= 2 else "Now"
                etitle = pos[2] if len(pos) >= 3 else "Event"
                tone = kvs.get("tone", "info").lower()
                if tone not in TONES:
                    tone = "info"
                doc.blocks[-1].events.append(TimelineItem(when=when, title=etitle, note=kvs.get("note", ""), tone=tone))
            else:
                doc.errors.append((line_no, "event must appear inside a timeline block"))
        elif kw == "kanban":
            title = pos[1] if len(pos) >= 2 else "Board"
            doc.blocks.append(Block(id=f"blk_{next_id}", kind="kanban", title=title))
            next_id += 1
        elif kw == "column":
            if doc.blocks and doc.blocks[-1].kind == "kanban":
                doc.blocks[-1].kanban_cols.append(KanbanColumn(title=pos[1] if len(pos) >= 2 else "Column"))
            else:
                doc.errors.append((line_no, "column must appear inside a kanban block"))
        elif kw == "card":
            if doc.blocks and doc.blocks[-1].kind == "kanban" and doc.blocks[-1].kanban_cols:
                doc.blocks[-1].kanban_cols[-1].cards.append((pos[1] if len(pos) >= 2 else "Task", kvs.get("note", "")))
            else:
                doc.errors.append((line_no, "card must appear inside a kanban column"))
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


def _jline(obj: dict[str, object]) -> str:
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


def emit_jsonl(doc: ScreenDoc) -> str:
    lines: list[str] = []
    for b in doc.blocks:
        if b.kind == "hero":
            lines.append(_jline({"id": b.id, "kind": "heading", "text": b.title, "note": b.note or b.preset}))
        elif b.kind == "heading":
            obj: dict[str, object] = {"id": b.id, "kind": "heading", "text": b.title}
            if b.note:
                obj["note"] = b.note
            lines.append(_jline(obj))
        elif b.kind == "text":
            lines.append(_jline({"id": b.id, "kind": "words", "text": b.body}))
        elif b.kind == "stats":
            lines.append(_jline({"id": b.id, "kind": "stats", "items": [{"label": l, "value": v} for l, v in b.items]}))
        elif b.kind == "bars":
            lines.append(_jline({"id": b.id, "kind": "bars", "title": b.title, "labels": [l for l, _ in b.items], "values": [parse_num(v) for _, v in b.items]}))
        elif b.kind == "lines":
            if b.items:
                lines.append(_jline({
                    "id": b.id,
                    "kind": "lines",
                    "title": b.title,
                    "labels": [l for l, _ in b.items],
                    "series": [{"label": b.title, "values": [parse_num(v) for _, v in b.items]}],
                }))
        elif b.kind == "timeline":
            if b.events:
                items = []
                for ev in b.events:
                    entry: dict[str, object] = {"when": ev.when, "title": ev.title, "tone": ev.tone}
                    if ev.note:
                        entry["text"] = ev.note
                    items.append(entry)
                lines.append(_jline({"id": b.id, "kind": "timeline", "title": b.title, "items": items}))
        elif b.kind == "kanban":
            if b.kanban_cols:
                lines.append(_jline({"id": f"{b.id}_hd", "kind": "heading", "text": b.title}))
                lines.append(_jline({"id": f"{b.id}_cols", "kind": "columns"}))
                for ci, col in enumerate(b.kanban_cols):
                    cid = f"{b.id}_c{ci}"
                    lines.append(_jline({"id": cid, "in": f"{b.id}_cols", "kind": "card", "title": col.title}))
                    if col.cards:
                        citems = []
                        for ct, cn in col.cards:
                            cobj: dict[str, object] = {"title": ct}
                            if cn:
                                cobj["note"] = cn
                            citems.append(cobj)
                        lines.append(_jline({"id": f"{cid}_list", "in": cid, "kind": "list", "items": citems}))
        elif b.kind == "table":
            lines.append(_jline({"id": b.id, "kind": "table", "title": b.title, "columns": b.columns, "rows": b.rows}))
        elif b.kind == "form":
            lines.append(_jline({"id": b.id, "kind": "card", "title": b.title, "text": b.note}))
            for fi, (lbl, raw_kind) in enumerate(b.items):
                req = raw_kind.endswith("*")
                kind = raw_kind.rstrip("*").lower()
                fid = f"{b.id}_f{fi}"
                if kind == "date":
                    lines.append(_jline({"id": fid, "in": b.id, "kind": "date", "label": lbl, "required": req}))
                else:
                    lines.append(_jline({"id": fid, "in": b.id, "kind": "field", "label": lbl, "required": req}))
            lines.append(_jline({"id": f"{b.id}_go", "in": b.id, "kind": "buttons", "items": [{"label": b.primary or "Save", "action": f"submit_{b.id}", "look": "primary"}]}))
        elif b.kind == "callout":
            lines.append(_jline({"id": b.id, "kind": "callout", "tone": b.tone, "title": b.title, "text": b.body}))
        elif b.kind == "progress":
            lines.append(_jline({"id": b.id, "kind": "progress", "label": b.title, "value": b.value, "max": b.max_val}))
        elif b.kind == "code":
            lines.append(_jline({"id": b.id, "kind": "code", "title": b.title, "language": b.language, "text": b.body}))
        else:
            items = [{"label": b.primary, "action": f"primary_{b.id}", "look": "primary"}]
            if b.secondary:
                items.append({"label": b.secondary, "action": f"secondary_{b.id}"})
            lines.append(_jline({"id": b.id, "kind": "buttons", "items": items}))
    return "\n".join(lines)


def emit_blood(doc: ScreenDoc, ns: str = "generated_screen") -> str:
    has_form = any(b.kind == "form" for b in doc.blocks)
    params = (
        "mut v: ui.View<Msg>, t: raktui.Theme, vals: raktui.FormValues, status: raktui.FormStatus, "
        "on_edit: |move raktui.ValueEdit| -> Msg, on_action: |str| -> Msg"
        if has_form
        else "mut v: ui.View<Msg>, t: raktui.Theme, on_action: |str| -> Msg"
    )
    out = [
        f"/// Generated by tools/rakt_dsl.py from `.rakt` screen \"{doc.title}\".",
        f"namespace {ns}",
        "",
        f"pub fn draw_screen<Msg: std.Clone + std.Storable>({params}) {{",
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
            pairs = ", ".join(f"({blood_str(lbl)}, {parse_num(val):.1f})" for lbl, val in b.items)
            out.append(f"        u.bar_chart({blood_str(b.title)}, [{pairs}], {tone})")
        elif b.kind == "lines":
            vals = ", ".join(f"{parse_num(val):.1f}" for _, val in b.items)
            out.append(f"        u.sparkline({blood_str(b.title)}, [{vals}], .Accent)")
        elif b.kind == "timeline":
            out.append("        u.panel { u =>")
            out.append(f"            u.subheading({blood_str(b.title)})")
            for ev in b.events:
                out.append(f"            u.kv({blood_str(ev.when)}, {blood_str(ev.title)})")
            out.append("        }")
        elif b.kind == "kanban":
            n = len(b.kanban_cols)
            out.append(f"        u.subheading({blood_str(b.title)})")
            out.append(f"        u.grid_auto({n}, 240.0, 12.0, {max(n, 1)}) {{ u, ci =>")
            for ci, col in enumerate(b.kanban_cols):
                out.append(f"            if ci == {ci} {{ u.card({blood_str(col.title)}, {blood_str(f'{len(col.cards)} cards')}) {{ u =>")
                for ct, cn in col.cards:
                    out.append(f"                u.kv({blood_str(ct)}, {blood_str(cn)})")
                out.append("            } }")
            out.append("        }")
        elif b.kind == "table":
            cols = ", ".join(blood_str(c) for c in b.columns)
            rows = ", ".join("[" + ", ".join(blood_str(cell) for cell in r) + "]" for r in b.rows)
            if b.title:
                out.append(f"        u.subheading({blood_str(b.title)})")
            out.append(f"        u.table([{cols}], [{rows}])")
        elif b.kind == "form":
            out.append(f"        u.form(raktui.FormSpec {{ title: {blood_str(b.title)}, submit_label: {blood_str(b.primary or 'Save')} }}, raktui.FormChecks {{}}, status, on_action({blood_str('submit_' + b.id)}), on_action({blood_str('reset_' + b.id)})) {{ f =>")
            out.append("            f.values(vals, on_edit) { b =>")
            for lbl, raw_kind in b.items:
                req = raw_kind.endswith("*")
                kind = raw_kind.rstrip("*").lower()
                fid = slug_id(lbl)
                opts = ", raktui.F.req()" if req else ""
                if kind == "email":
                    out.append(f"                b.email({blood_str(fid)}, {blood_str(lbl)}{opts})")
                elif kind == "phone":
                    out.append(f"                b.phone({blood_str(fid)}, {blood_str(lbl)}{opts})")
                elif kind == "date":
                    out.append(f"                b.date({blood_str(fid)}, {blood_str(lbl)}{opts})")
                elif kind == "money":
                    out.append(f"                b.money({blood_str(fid)}, {blood_str(lbl)}{opts})")
                elif kind == "number":
                    out.append(f"                b.number({blood_str(fid)}, {blood_str(lbl)}{opts})")
                else:
                    out.append(f"                b.text({blood_str(fid)}, {blood_str(lbl)}{opts})")
            out.append("            }")
            out.append("        }")
        elif b.kind == "code":
            out.append(f"        u.code({blood_str(b.title)}, {blood_str(b.language)}, {blood_str(b.body)})")
    out.append("    }")
    out.append("}")
    return "\n".join(out) + "\n"


def _esc(s: str) -> str:
    return _html.escape(s, quote=True)


def _tone_cls(tone: str) -> str:
    mapped = TONES.get(tone.lower(), "Info").lower()
    return "" if mapped == "neutral" else f" rkt-tone-{mapped}"


def emit_html(doc: ScreenDoc) -> str:
    """Compiles a parsed `.rakt` screen into XSS-safe semantic HTML5 + inline SVG matching `raktui.ssr`."""
    parts: list[str] = ['<div class="rkt-stack rkt-stack-lg">']
    for b in doc.blocks:
        tcls = _tone_cls(b.tone)
        if b.kind == "hero":
            parts.append(
                f'<section class="rkt-card rkt-card-raised">'
                f'<div class="rkt-stack rkt-stack-xs">'
                f'<span class="rkt-badge rkt-tone-accent">{_esc(b.preset)}</span>'
                f'<h2>{_esc(b.title)}</h2>'
                + (f'<p class="rkt-muted">{_esc(b.note)}</p>' if b.note else "")
                + '</div></section>'
            )
        elif b.kind == "heading":
            parts.append(
                f'<div class="rkt-stack rkt-stack-xs"><h2>{_esc(b.title)}</h2>'
                + (f'<p class="rkt-muted">{_esc(b.note)}</p>' if b.note else "")
                + '</div>'
            )
        elif b.kind == "text":
            parts.append(f'<p>{_esc(b.body)}</p>')
        elif b.kind == "callout":
            parts.append(
                f'<aside class="rkt-callout{tcls}" role="status">'
                f'<strong>{_esc(b.title)}</strong>'
                + (f'<span>{_esc(b.body)}</span>' if b.body else "")
                + '</aside>'
            )
        elif b.kind == "progress":
            pct = max(0, min(100, int(round(100.0 * b.value / max(b.max_val, 1)))))
            parts.append(
                f'<div class="rkt-stack rkt-stack-xs">'
                f'<div class="rkt-row rkt-row-between"><span class="rkt-label">{_esc(b.title)}</span>'
                f'<span class="rkt-subtle">{pct}%</span></div>'
                f'<div class="rkt-progress" role="progressbar" aria-valuenow="{pct}" aria-valuemin="0" aria-valuemax="100">'
                f'<div class="rkt-progress-bar" style="width:{pct}%"></div></div></div>'
            )
        elif b.kind == "stats":
            cards = "".join(
                f'<div class="rkt-card"><div class="rkt-stack rkt-stack-xs">'
                f'<span class="rkt-subtle">{_esc(lbl)}</span>'
                f'<div class="rkt-stat-value">{_esc(val)}</div></div></div>'
                for lbl, val in b.items
            )
            parts.append(f'<div class="rkt-grid">{cards}</div>')
        elif b.kind == "bars":
            max_v = max((parse_num(v, 0.0) for _, v in b.items), default=1.0) or 1.0
            rows = []
            for lbl, val in b.items:
                num = parse_num(val, 0.0)
                pct = max(0, min(100, int(round(100.0 * num / max_v))))
                rows.append(
                    f'<div class="rkt-bar-row"><span>{_esc(lbl)}</span>'
                    f'<div class="rkt-bar-track"><div class="rkt-bar-fill" style="width:{pct}%"></div></div>'
                    f'<span class="rkt-bar-val">{_esc(val)}</span></div>'
                )
            parts.append(
                f'<section class="rkt-card"><div class="rkt-stack rkt-stack-sm">'
                + (f'<h3>{_esc(b.title)}</h3>' if b.title else "")
                + "".join(rows)
                + '</div></section>'
            )
        elif b.kind == "lines":
            nums = [parse_num(v, 0.0) for _, v in b.items]
            lo = min(nums, default=0.0)
            hi = max(nums, default=1.0)
            span = (hi - lo) if hi > lo else 1.0
            w, h, pad = 420.0, 120.0, 16.0
            pts: list[tuple[float, float]] = []
            for idx, num in enumerate(nums):
                x = pad + (idx / max(len(nums) - 1, 1)) * (w - 2 * pad)
                y = (h - pad) - ((num - lo) / span) * (h - 2 * pad)
                pts.append((x, y))
            poly = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
            dots = "".join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4" fill="var(--rkt-accent)"></circle>' for x, y in pts)
            labels = "".join(f'<span class="rkt-subtle">{_esc(lbl)}</span>' for lbl, _ in b.items)
            parts.append(
                f'<section class="rkt-card"><div class="rkt-stack rkt-stack-sm">'
                + (f'<h3>{_esc(b.title)}</h3>' if b.title else "")
                + f'<svg viewBox="0 0 {int(w)} {int(h)}" role="img" aria-label="{_esc(b.title or "Line chart")}" style="width:100%;height:auto;display:block">'
                + f'<polyline fill="none" stroke="var(--rkt-accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="{poly}"></polyline>'
                + dots
                + '</svg>'
                + f'<div class="rkt-row rkt-row-between">{labels}</div>'
                + '</div></section>'
            )
        elif b.kind == "table":
            ths = "".join(f'<th>{_esc(c)}</th>' for c in b.columns)
            trs = "".join(
                "<tr>" + "".join(f"<td>{_esc(cell)}</td>" for cell in row) + "</tr>"
                for row in b.rows
            )
            cap = f"<caption>{_esc(b.title)}</caption>" if b.title else ""
            parts.append(
                f'<div class="rkt-table-wrap"><table class="rkt-table">{cap}'
                f'<thead><tr>{ths}</tr></thead><tbody>{trs}</tbody></table></div>'
            )
        elif b.kind == "timeline":
            lis = "".join(
                f'<li><div class="rkt-row rkt-row-between"><div><strong>{_esc(ev.title)}</strong>'
                + (f'<p class="rkt-muted">{_esc(ev.note)}</p>' if ev.note else "")
                + f'</div><span class="rkt-badge{_tone_cls(ev.tone)}">{_esc(ev.when)}</span></div></li>'
                for ev in b.events
            )
            parts.append(
                f'<section class="rkt-card"><div class="rkt-stack rkt-stack-sm">'
                + (f'<h3>{_esc(b.title)}</h3>' if b.title else "")
                + f'<ol class="rkt-timeline">{lis}</ol></div></section>'
            )
        elif b.kind == "kanban":
            cols_html = []
            for col in b.kanban_cols:
                cards_html = "".join(
                    f'<div class="rkt-kanban-card"><strong>{_esc(ct)}</strong>'
                    + (f'<p class="rkt-subtle">{_esc(cn)}</p>' if cn else "")
                    + '</div>'
                    for ct, cn in col.cards
                )
                cols_html.append(
                    f'<div class="rkt-kanban-col"><div class="rkt-row rkt-row-between">'
                    f'<strong>{_esc(col.title)}</strong><span class="rkt-badge">{len(col.cards)}</span>'
                    f'</div>{cards_html}</div>'
                )
            parts.append(
                f'<section class="rkt-stack rkt-stack-sm">'
                + (f'<h3>{_esc(b.title)}</h3>' if b.title else "")
                + f'<div class="rkt-kanban">{"".join(cols_html)}</div></section>'
            )
        elif b.kind == "form":
            fields_html = []
            for lbl, raw_kind in b.items:
                req = raw_kind.endswith("*")
                kind = raw_kind.rstrip("*").lower()
                inp_type = kind if kind in ("email", "tel", "date", "number", "url") else ("tel" if kind == "phone" else "text")
                fid = f"{b.id}-{slug_id(lbl)}"
                req_attr = " required" if req else ""
                fields_html.append(
                    f'<div class="rkt-field"><label class="rkt-label" for="{_esc(fid)}">{_esc(lbl)}</label>'
                    f'<input class="rkt-input" id="{_esc(fid)}" name="{_esc(slug_id(lbl))}" type="{inp_type}"{req_attr}></div>'
                )
            parts.append(
                f'<section class="rkt-card"><form class="rkt-stack rkt-stack-sm" method="post">'
                + (f'<h3>{_esc(b.title)}</h3>' if b.title else "")
                + "".join(fields_html)
                + f'<div><button class="rkt-btn rkt-btn-primary" type="submit">{_esc(b.primary or "Save")}</button></div>'
                + '</form></section>'
            )
        elif b.kind == "code":
            parts.append(
                f'<div class="rkt-code"><div class="rkt-code-head"><span>{_esc(b.title)}</span>'
                f'<span>{_esc(b.language)}</span></div><pre><code>{_esc(b.body)}</code></pre></div>'
            )
        elif b.kind == "buttons":
            btns = []
            if b.primary:
                btns.append(f'<button class="rkt-btn rkt-btn-primary" type="button">{_esc(b.primary)}</button>')
            if b.secondary:
                btns.append(f'<button class="rkt-btn" type="button">{_esc(b.secondary)}</button>')
            parts.append(f'<div class="rkt-row">{"".join(btns)}</div>')
    parts.append("</div>")
    return "\n".join(parts) + "\n"


STANDALONE_CSS = """
:root {
  color-scheme: light dark;
  --rkt-ground: #f8fafc; --rkt-surface: #ffffff; --rkt-raised: #f1f5f9;
  --rkt-ink: #0f172a; --rkt-muted: #475569; --rkt-subtle: #64748b;
  --rkt-line: #e2e8f0; --rkt-line-strong: #cbd5e1;
  --rkt-accent: #2e5ce7; --rkt-accent-soft: #eef2ff; --rkt-accent-ink: #1d4ed8; --rkt-accent-on: #ffffff;
  --rkt-good-soft: #ecfdf5; --rkt-good-ink: #047857;
  --rkt-info-soft: #eff6ff; --rkt-info-ink: #1d4ed8;
  --rkt-warning-soft: #fffbeb; --rkt-warning-ink: #b45309;
  --rkt-critical-soft: #fef2f2; --rkt-critical-ink: #b91c1c;
  --rkt-radius-card: 12px; --rkt-radius-control: 8px;
}
@media (prefers-color-scheme: dark) {
  :root {
    --rkt-ground: #0b0f19; --rkt-surface: #111827; --rkt-raised: #1e293b;
    --rkt-ink: #f8fafc; --rkt-muted: #cbd5e1; --rkt-subtle: #94a3b8;
    --rkt-line: #1f2937; --rkt-line-strong: #334155;
    --rkt-accent: #60a5fa; --rkt-accent-soft: #172554; --rkt-accent-ink: #93c5fd; --rkt-accent-on: #0b0f19;
    --rkt-good-soft: #064e3b; --rkt-good-ink: #6ee7b7;
    --rkt-info-soft: #172554; --rkt-info-ink: #93c5fd;
    --rkt-warning-soft: #451a03; --rkt-warning-ink: #fcd34d;
    --rkt-critical-soft: #450a0a; --rkt-critical-ink: #fca5a5;
  }
}
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: var(--rkt-ground); color: var(--rkt-ink); line-height: 1.55; }
main { max-width: 960px; margin: 0 auto; padding: 2.5rem 1.25rem; }
h1, h2, h3 { margin: 0; letter-spacing: -0.02em; }
p { margin: 0; }
.rkt-muted { color: var(--rkt-muted); } .rkt-subtle { color: var(--rkt-subtle); font-size: 0.88rem; }
.rkt-stack { display: flex; flex-direction: column; gap: 1rem; }
.rkt-stack-xs { gap: 0.35rem; } .rkt-stack-sm { gap: 0.65rem; } .rkt-stack-lg { gap: 1.5rem; }
.rkt-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.65rem; }
.rkt-row-between { justify-content: space-between; }
.rkt-grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
.rkt-card { background: var(--rkt-surface); border: 1px solid var(--rkt-line); border-radius: var(--rkt-radius-card); padding: 1.15rem; }
.rkt-card-raised { background: var(--rkt-raised); }
.rkt-stat-value { font-size: 1.65rem; font-weight: 750; font-variant-numeric: tabular-nums; }
.rkt-badge { display: inline-flex; align-self: flex-start; padding: 0.18rem 0.55rem; border-radius: 999px; font-size: 0.78rem; font-weight: 600; background: var(--rkt-raised); color: var(--rkt-muted); border: 1px solid var(--rkt-line); }
.rkt-tone-accent { background: var(--rkt-accent-soft); color: var(--rkt-accent-ink); border-color: transparent; }
.rkt-tone-good { background: var(--rkt-good-soft); color: var(--rkt-good-ink); border-color: transparent; }
.rkt-tone-info { background: var(--rkt-info-soft); color: var(--rkt-info-ink); border-color: transparent; }
.rkt-tone-warning { background: var(--rkt-warning-soft); color: var(--rkt-warning-ink); border-color: transparent; }
.rkt-tone-critical { background: var(--rkt-critical-soft); color: var(--rkt-critical-ink); border-color: transparent; }
.rkt-callout { display: flex; flex-direction: column; gap: 0.25rem; padding: 0.9rem 1.05rem; border-radius: var(--rkt-radius-card); border: 1px solid var(--rkt-line); }
.rkt-progress { height: 10px; border-radius: 999px; background: var(--rkt-raised); overflow: hidden; }
.rkt-progress-bar { height: 100%; border-radius: 999px; background: var(--rkt-accent); }
.rkt-bar-row { display: grid; grid-template-columns: 120px minmax(0, 1fr) 64px; gap: 0.75rem; align-items: center; font-size: 0.9rem; }
.rkt-bar-track { height: 10px; border-radius: 999px; background: var(--rkt-raised); overflow: hidden; }
.rkt-bar-fill { height: 100%; border-radius: 999px; background: var(--rkt-accent); }
.rkt-bar-val { text-align: right; color: var(--rkt-muted); font-variant-numeric: tabular-nums; }
.rkt-table-wrap { overflow-x: auto; border: 1px solid var(--rkt-line); border-radius: var(--rkt-radius-card); background: var(--rkt-surface); }
.rkt-table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
.rkt-table caption { padding: 0.75rem 1rem; text-align: left; font-weight: 600; border-bottom: 1px solid var(--rkt-line); }
.rkt-table th, .rkt-table td { padding: 0.65rem 1rem; text-align: left; border-bottom: 1px solid var(--rkt-line); }
.rkt-table th { background: var(--rkt-raised); color: var(--rkt-muted); font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.04em; }
.rkt-kanban { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); }
.rkt-kanban-col { background: var(--rkt-raised); border: 1px solid var(--rkt-line); border-radius: var(--rkt-radius-card); padding: 0.9rem; }
.rkt-kanban-card { background: var(--rkt-surface); border: 1px solid var(--rkt-line); border-radius: var(--rkt-radius-control); padding: 0.75rem; margin-top: 0.6rem; }
.rkt-timeline { list-style: none; margin: 0; padding: 0 0 0 1.25rem; border-left: 2px solid var(--rkt-line-strong); display: flex; flex-direction: column; gap: 0.9rem; }
.rkt-field { display: flex; flex-direction: column; gap: 0.35rem; }
.rkt-label { font-size: 0.88rem; font-weight: 600; }
.rkt-input { padding: 0.55rem 0.75rem; border-radius: var(--rkt-radius-control); border: 1px solid var(--rkt-line-strong); background: var(--rkt-surface); color: var(--rkt-ink); font: inherit; }
.rkt-btn { padding: 0.5rem 0.95rem; border-radius: var(--rkt-radius-control); border: 1px solid var(--rkt-line-strong); background: var(--rkt-surface); color: var(--rkt-ink); font: inherit; font-weight: 600; cursor: pointer; }
.rkt-btn-primary { background: var(--rkt-accent); color: var(--rkt-accent-on); border-color: transparent; }
.rkt-code { border: 1px solid var(--rkt-line); border-radius: var(--rkt-radius-card); overflow: hidden; background: var(--rkt-surface); }
.rkt-code-head { display: flex; justify-content: space-between; padding: 0.5rem 0.9rem; background: var(--rkt-raised); border-bottom: 1px solid var(--rkt-line); font-size: 0.82rem; color: var(--rkt-muted); }
.rkt-code pre { margin: 0; padding: 0.9rem; overflow-x: auto; }
""".strip()


def emit_page(doc: ScreenDoc) -> str:
    """Wraps `emit_html(doc)` in a standalone light/dark RaktUI-styled HTML5 document."""
    body = emit_html(doc)
    return (
        "<!DOCTYPE html>\n"
        '<html lang="en">\n<head>\n'
        '<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        f"<title>{_esc(doc.title)}</title>\n"
        f"<style>{STANDALONE_CSS}</style>\n"
        "</head>\n<body>\n<main>\n"
        f"{body}"
        "</main>\n</body>\n</html>\n"
    )


def self_test() -> int:
    sample = """screen "Release Readiness"
  hero cobalt-glass "Q4 Release" note="Updated 2m ago · <script>alert(1)</script>"
  stats
    metric "Services" "14 / 14"
    metric "P95" "18 ms"
  lines "Hourly Throughput"
    point "08:00" 18
    point "10:00" 34
    point "12:00" 46
  kanban "Rollout Lanes"
    column "Queued"
      card "EU-Central" note="25% canary"
    column "Live"
      card "US-West" note="100% healthy"
  timeline "Release Milestones"
    event "08:00" "Checks green" note="All 7 repo checks" tone=good
    event "10:30" "Canary promoted" tone=info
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
    assert doc.title == "Release Readiness" and len(doc.blocks) == 10
    jl = emit_jsonl(doc)
    parsed_lines = [json.loads(ln) for ln in jl.splitlines()]
    kinds = {obj["kind"] for obj in parsed_lines}
    assert {"heading", "stats", "lines", "columns", "card", "list", "timeline", "table", "field", "callout", "progress", "buttons"} <= kinds
    bl = emit_blood(doc, "release_ui")
    assert "namespace release_ui" in bl
    assert "u.hero_textured(" in bl
    assert "u.sparkline(\"Hourly Throughput\"" in bl
    assert "u.grid_auto(2, 240.0, 12.0, 2)" in bl
    assert "u.kv(\"08:00\", \"Checks green\")" in bl
    assert "f.values(vals, on_edit) { b =>" in bl
    assert "b.email(\"email\", \"Email\", raktui.F.req())" in bl
    assert "u.callout(.Good," in bl
    frag = emit_html(doc)
    assert "<script>alert(1)</script>" not in frag
    assert "&lt;script&gt;alert(1)&lt;/script&gt;" in frag
    assert "<polyline" in frag and "<circle" in frag
    assert "rkt-kanban" in frag and "rkt-timeline" in frag and "rkt-table" in frag
    page = emit_page(doc)
    assert page.startswith("<!DOCTYPE html>") and "<title>Release Readiness</title>" in page
    print("rakt_dsl.py self-test: ok (10 blocks incl. lines/kanban/timeline/form -> JSONL, Scoped Blood, HTML5 + SVG)")
    return 0


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description="Compile .rakt screen markup into scoped Blood, DrawnAnswer JSONL, or semantic HTML5 + SVG.")
    ap.add_argument("input", nargs="?", help="Path to .rakt file")
    ap.add_argument("-o", "--output", help="Output file path (default: stdout)")
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--jsonl", action="store_true", help="Emit DrawnAnswer JSONL instead of Blood code")
    mode.add_argument("--html", action="store_true", help="Emit semantic HTML5 + SVG fragment matching raktui.ssr")
    mode.add_argument("--page", action="store_true", help="Emit standalone light/dark RaktUI-styled HTML5 document")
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
    elif args.html:
        rendered = emit_html(doc)
    elif args.page:
        rendered = emit_page(doc)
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
