#!/usr/bin/env python3
"""Writes `plain/raktui`: RaktUI for an app that has Blood's own toolkit, not the one in `pkg/ui`.

    python3 tools/plain.py            writes it
    python3 tools/plain.py --check    says whether it is what it would write

It is `raktui/` as it is, but for `core/toolkit.blood`, which comes from `tools/plain/toolkit.blood`. A package fetched from Git can only
bring what lies in its own folder, so it is a copy and no link. Nothing in it is written by hand.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
FROM, TO, OWN = ROOT / "raktui", ROOT / "plain/raktui", ROOT / "tools/plain"
# Other packages, which have toolkits of their own to agree with.
OTHERS = ("live", "sql", "news", "ssr")
# The tests that say something about the toolkit under it.
TESTS = ("host_tests.blood",)


def files():
    out = {}
    for f in sorted(FROM.rglob("*.blood")):
        at = f.relative_to(FROM)
        if at.parts[0] in OTHERS or f.name == "package.blood" or (f.name.endswith("_tests.blood") and f.name not in TESTS):
            continue
        out[at] = f.read_bytes()
    out[pathlib.Path("core/toolkit.blood")] = (OWN / "toolkit.blood").read_bytes()
    out[pathlib.Path("package.blood")] = (OWN / "package.blood").read_bytes()
    return out


def functions(file):
    return re.findall(r"^(?:pub )?fn ([\w.]+)", file.read_text(), flags=re.M)


def main():
    want = files()
    have = {f.relative_to(TO): f.read_bytes() for f in TO.rglob("*.blood") if f.is_file()} if TO.exists() else {}
    # Fingers are for a host of RaktUI's own.
    lacks = [n for n in functions(FROM / "core/toolkit.blood") if n not in functions(OWN / "toolkit.blood") and not n.startswith("Opened.")]
    if lacks:
        sys.exit(f"tools/plain/toolkit.blood has no {', '.join(lacks)}, which raktui/core/toolkit.blood has.")
    differ = sorted({at for at in want.keys() | have.keys() if want.get(at) != have.get(at)})
    if "--check" in sys.argv:
        sys.exit(f"plain/raktui is not what tools/plain.py writes: {', '.join(map(str, differ[:8]))}") if differ else print(f"plain/raktui: {len(want)} files, as they should be")
        return
    for at in differ:
        if at in want:
            (TO / at).parent.mkdir(parents=True, exist_ok=True)
            (TO / at).write_bytes(want[at])
        else:
            (TO / at).unlink()
    print(f"plain/raktui: {len(want)} files, {len(differ)} written or taken away")


main()
