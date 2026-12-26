#!/usr/bin/env python3
"""Lists what the library says, for whoever puts it into another language.

  python3 tools/words.py            writes assets/words/en.txt: every message, one a line
  python3 tools/words.py de         what assets/words/de.json lacks, and what it has that nothing says any more
"""
import glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIT = r'"((?:[^"\\]|\\.)*)"'
# Words that are not said by name: of the calendar, and those `@` stands for.
SPECIAL = ["@name", "@months", "@months short", "@weekdays", "@weekdays short"]


# Units a language may have its own signs for: "Mo".
MAY = [", ", "B", "kB", "KB", "MB", "GB", "TB", "PB", "EB", "@weekdays narrow"]

KEPT = ["ready_boards", "sign_in_failure", "answer", "submit", "wizard_problem", "date_presets", "range_presets", "table_column_menu", "side_menu", "read_cells", "prepare_edits", "take", "save", "make"]


def plain(s):
    s = re.sub(r"\\u\{(\w+)\}", lambda m: chr(int(m[1], 16)), s)
    return s.replace('\\"', '"').replace("\\n", "\n").replace("\\\\", "\\")


# How many forms a language has, in the order of `Tongue.forms`.
FORMS = {"ja": 1, "zh": 1, "ko": 1, "vi": 1, "th": 1, "id": 1, "pl": 3, "ru": 3, "uk": 3, "cs": 3, "sk": 3, "lt": 3, "lv": 3, "ro": 3, "he": 3, "sr": 3, "hr": 3, "sl": 4, "ar": 6}


# A grid's notices, put together from its words with a number in them and said by `Tongue.say_made`.
MADE = {"{n} slides": "{n} slide", "{n} cells updated": "{n} cell updated", "Copied {n} cells": "Copied {n} cell", "Undid {n} changes": "Undid {n} change", "Redid {n} changes": "Redid {n} change"}
APART = ("cell updated", "cells updated", "Copied {n}", "Undid", "Redid")


def said():
    """The messages in the order they are met, and those of them that count."""
    all, counted = {}, dict(MADE)
    for path in sorted(glob.glob(f"{ROOT}/raktui/**/*.blood", recursive=True)):
        # An answer's own words are the model's.
        if path.endswith("_tests.blood") or "/drawn" in path or "/diagrams/" in path or "/sql/" in path or ("/core/" in path and "tongue" not in path):
            continue
        text = "\n".join(l for l in open(path).read().split("\n") if not l.lstrip().startswith("//"))
        for m in re.finditer(r"\.count\(" + LIT + r", " + LIT, text):
            if "${" not in m[2]:
                counted[plain(m[2])] = plain(m[1])
        for m in re.finditer(r"\.(?:say|say_of|day_words|pieces|say_runs)\((?:if [^\"]*\{ )?" + LIT + r"(?: \} else \{ " + LIT + r")?", text):
            for s in (m[1], m[2]):
                if s and "${" not in s:
                    all[plain(s)] = os.path.basename(path)
        # What a model is told of the board's lines is for the model.
        text = re.sub(r"const GRAMMAR: str = " + LIT, "", text)
        # What a spec, a choice or a list of names says unless it is given something else, which goes through `say` where it is drawn.
        for m in re.finditer(r": str = " + LIT, text):
            if re.search(r"[A-Za-z]{2}", m[1]) and re.search(r"[A-Z ]", m[1]) and not m[1].startswith(" ") and m[1] not in ("KEY_NAME", "KEY=VALUE", "USD", "Tab", "Enter", "English"):
                all.setdefault(plain(m[1]), os.path.basename(path))
        for m in re.finditer(r"const (?:NAMED|REVIEW_VERBS|REVIEW_BUTTONS|CROP_GRIP_NAMES|MENU_MORE|THOUGHT_HIDDEN)[^=]*= (.*)", text):
            for s in re.findall(LIT, m[1]):
                all.setdefault(plain(s), os.path.basename(path))
        # What is put together where no theme is at hand, and said where it is drawn.
        for name in KEPT:
            for m in re.finditer(r"fn (?:\w+\.)?" + name + r"\(.*?\n\}", text, re.S):
                for s in re.findall(LIT, m[0]):
                    if re.match(r"[A-Z][a-z]+", s) and "$" not in s:
                        all.setdefault(plain(s), os.path.basename(path))
        for m in re.finditer(r"fn \w+\.(?:said|named|name|status)\([^)]*\) -> str \{\s*match \w+ \{(.*?)\}", text, re.S):
            for s in re.findall(r"=> " + LIT, m[1]):
                if re.match(r"[A-Z]", s):
                    all.setdefault(plain(s), os.path.basename(path))
        # What a group of the unstyled behaviours is called, with what the keys are on in it.
        if "/behaviors/" in path:
            for m in re.finditer(LIT, text):
                if m[1].startswith("{name}: "):
                    all.setdefault(plain(m[1]), os.path.basename(path))
        # Colours and what is said round them, and why a text is no JSON.
        if path.endswith("/color_picker.blood"):
            for s in ["transparent", "black", "white", "gray"] + re.findall(LIT, re.search(r"let names = \[(.*?)\]", text)[1]):
                all.setdefault(s, os.path.basename(path))
        if path.endswith("/json_check.blood"):
            for s in re.findall(LIT, text.replace("'\"'", "")):
                if re.match(r"[A-Z][a-z]+ |JSON value", s) and "$" not in s:
                    all.setdefault(plain(s), os.path.basename(path))
        # The board's tools, and its colours.
        if path.endswith("/raktui/whiteboard.blood"):
            for m in re.finditer(r"const (?:EASEL_TOOLS|EASEL_HUE_NAMES).*? = \[(.*?)\]\n", text, re.S):
                for s in re.findall(LIT, m[1]):
                    all.setdefault(plain(s), os.path.basename(path))
        if path.endswith("/easel/stickers.blood"):
            for s in re.findall(r'\("\w+", ' + LIT + r"\)", text):
                all.setdefault(plain(s), os.path.basename(path))
        for m in re.finditer(r'for shape in \[(.*?)\]', text):
            for s in re.findall(LIT, m[1]):
                all.setdefault(plain(s), os.path.basename(path))
    for s in ("optional", "{share} match"):
        all.setdefault(s, "")
    return {k: v for k, v in all.items() if k not in counted and k not in APART and not re.fullmatch(r"[\W\d]*(\{\w+\}[\W\d]*)*", k) or k in ("{month} {day}", "{month} {year}", "{month} {day}, {year}", "{weekday}, {month} {day}, {year}")}, counted


def main():
    words, counted = said()
    if len(sys.argv) < 2:
        os.makedirs(f"{ROOT}/assets/words", exist_ok=True)
        with open(f"{ROOT}/assets/words/en.txt", "w") as f:
            for k in sorted(words):
                f.write(k.replace("\n", "\\n") + "\n")
            f.write("\n# With a number: one, and others.\n")
            for many in sorted(counted):
                f.write(f"{counted[many]} | {many}\n")
        print(f"{len(words)} messages, {len(counted)} with a number")
        return
    for code in sys.argv[1:]:
        have = json.load(open(f"{ROOT}/assets/words/{code}.json"))
        lacks = [k for k in list(words) + list(counted) if k not in have] + [k for k in SPECIAL if k not in have]
        over = [k for k in have if k not in words and k not in counted and k not in SPECIAL + MAY]
        gaps = [k for k, v in have.items() for one in (v if isinstance(v, list) else [v])
                if k[0] != "@" and set(re.findall(r"\{(\w+)\}", one)) - set(re.findall(r"\{(\w+)\}", k))]
        forms = [k for k in counted if k in have and (not isinstance(have[k], list) or len(have[k]) != FORMS.get(code, 2))]
        print(f"{code}: {len(have)} of {len(words) + len(counted) + len(SPECIAL)}; lacks {len(lacks)}, {len(over)} nothing says, {len(gaps)} with a gap the English has not")
        for k in lacks: print("  lacks", json.dumps(k, ensure_ascii=False))
        for k in over: print("  over ", json.dumps(k, ensure_ascii=False))
        for k in forms: print("  forms", json.dumps(k, ensure_ascii=False), "wants", FORMS.get(code, 2))
        lost = [k for k in words if k in have and set(re.findall(r"\{(\w+)\}", k)) - set(re.findall(r"\{(\w+)\}", have[k] if isinstance(have[k], str) else ""))]
        for k in lost: print("  a gap left out", json.dumps(k, ensure_ascii=False))
        for k in gaps: print("  gap  ", json.dumps(k, ensure_ascii=False))


main()
