#!/usr/bin/env python3
"""Whether CHANGES.md names every public name that went or changed since the last tag, or since the commit its first
section is about while there is no newer tag. What is compared is docs/components.json: what a component takes, the
fields of a type and the names of an enum.

    python3 tools/changes.py            # what is missing from the first section of CHANGES.md; nothing is good
    python3 tools/changes.py REV [REV]  # all that differs between two commits, to write the section from
"""
import json, re, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent


def git(*args):
    return subprocess.run(["git", "-C", str(HERE), *args], check=True, capture_output=True, text=True).stdout


def at(rev):
    return json.loads(git("show", f"{rev}:docs/components.json") if rev else (HERE / "docs/components.json").read_text())


def slots(one):
    """What an app may write of a component or a type: name to its type and whether it can be left out."""
    out = {}
    for p in one.get("params", []) + one.get("fields", []):
        out[p["name"]] = (p.get("type", ""), p.get("how", ""), "default" in p)
    for p in one.get("cases", []):
        out[p["name"]] = (p.get("takes", "") if isinstance(p.get("takes", ""), str) else json.dumps(p["takes"]), "", False)
    if "gives" in one:
        out["what it gives"] = (one["gives"], "", True)
    return out


def named(side, part):
    """Everything of one sort by name; what can be called on a type stands beside the components."""
    out = {(x if isinstance(x, str) else x["name"]): x for x in side[part]}
    if part == "components":
        for one in side["types"]:
            for x in one.get("does", []):
                out[x["name"]] = x
    return out


def differences(old, new):
    """(what breaks an app, what is new), each as (the name, what about it)."""
    breaks, news = [], []
    for part in ("components", "types", "icons", "looks"):
        a, b = named(old, part), named(new, part)
        for name in a:
            if name not in b:
                breaks.append((name, f"{part[:-1]} is gone"))
                continue
            if isinstance(a[name], str):
                continue
            was, now = slots(a[name]), slots(b[name])
            for slot, what in was.items():
                if slot not in now:
                    breaks.append((name, f"`{slot}` is gone"))
                elif now[slot][:2] != what[:2]:
                    breaks.append((name, f"`{slot}` was {what[1]} {what[0]}, is {now[slot][1]} {now[slot][0]}".replace("  ", " ")))
                elif what[2] and not now[slot][2]:
                    breaks.append((name, f"`{slot}` has to be given now"))
            order = [s for s in was if s in now], [s for s in now if s in was]
            if order[0] != order[1] and part == "components":
                breaks.append((name, "what it takes is in another order"))
            for slot, what in now.items():
                if slot in was:
                    continue
                # A case more breaks whoever matches on all of them; a parameter in between, or one that must be given, a call.
                hard = part == "components" and (not what[2] or list(now).index(slot) < len(now) - 1 and any(s in was for s in list(now)[list(now).index(slot) + 1:]))
                hard = hard or part == "types" and not what[2]
                (breaks if hard else news).append((name, f"`{slot}` is new" + (", and nothing says it where it is left out" if hard else "")))
        news += [(name, f"{part[:-1]} is new") for name in b if name not in a]
    return breaks, news


def main():
    if len(sys.argv) > 1:
        breaks, news = differences(at(sys.argv[1]), at(sys.argv[2] if len(sys.argv) > 2 else ""))
        for head, all_ in (("breaks", breaks), ("new", news)):
            print(head)
            for name, what in all_:
                print(f"  {name}: {what}")
        return 0
    first = re.split(r"^## ", (HERE / "CHANGES.md").read_text(), flags=re.M)[1]
    base_of = re.search(r"after `([0-9a-f]{7,40}|v[0-9.]+)`", first.split("\n")[0])
    tag = subprocess.run(["git", "-C", str(HERE), "describe", "--tags", "--abbrev=0", "--match", "v*"], capture_output=True, text=True).stdout.strip()
    # The section of a version has its name before the tag is there. At the tag itself it is still the one to look at; what comes
    # after the tag needs a section of its own, once a name goes or changes.
    named_for = re.match(r"`(v[0-9.]+)`", first)
    if named_for and tag == named_for.group(1):
        here = subprocess.run(["git", "-C", str(HERE), "tag", "--points-at", "HEAD"], capture_output=True, text=True).stdout.split()
        if tag in here:
            tag = ""
        else:
            first, base_of = "", None
    base = tag or (base_of and base_of.group(1))
    if not base:
        print("CHANGES.md: the first section has to say what it comes after, as in \"## Next, after `7d9cfb8b`\"")
        return 1
    if base_of and tag and base_of.group(1) != tag:
        print(f"CHANGES.md: the first section is about what comes after `{base_of.group(1)}`, and the last tag is {tag}")
        return 1
    breaks, news = differences(at(base), at(""))
    missing = [(n, w) for n, w in breaks if not re.search(rf"`[^`]*\b{re.escape(n)}\b[^`]*`", first)]
    for name, what in missing:
        print(f"CHANGES.md does not say that `{name}` changed: {what}")
    print(f"{len(breaks)} names that went or changed since {base}, {len(missing)} not in CHANGES.md; {len(news)} new ones")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
