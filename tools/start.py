#!/usr/bin/env python3
"""Starts an app of your own, in a folder of its own beside this one.

    python3 tools/start.py ../my-app                       a window, a button and a number
    python3 tools/start.py ../my-app --from list           a list with undo, kept in a file
    python3 tools/start.py ../my-app --from form           a form that says what is wrong with it
    python3 tools/start.py ../my-app --from dispatch       a multi-screen operations console built with the scoped Ui<Msg> & Form<Msg> DSL
    python3 tools/start.py ../my-app --from studio         a reactive multi-pane studio workbench (dock, node graph, inspector, tree, timeline, logs)
    python3 tools/start.py ../my-app --from window         a window of the app's own, on Blood's own toolkit: docs/toolkit.md
    python3 tools/start.py ../my-app --from figures        a chart, a table and an answer from a model
    python3 tools/start.py ../my-site --from site          a full-stack SSR + SSG site with RaktUI Theme CSS & WASM islands
    python3 tools/start.py ../my-blog --from blog          an editorial publication/blog with frontmatter Markdown, Mermaid SVG, RSS/Atom & SSG
    python3 tools/start.py ../my-docs --from docs          a SaaS landing page, 3-column docs portal (Cmd+K search + TOC) & changelog
    python3 tools/start.py ../my-shop --from storefront    a sleek editorial SSR storefront with cart drawer & GPU WASM configurator
    python3 tools/start.py ../my-app --look ichor --dark
    python3 tools/start.py ../my-app --inside              the look in the program itself, which then needs nothing beside it

It copies one of `examples/`, names it after the folder, and gathers the look it wears, in a folder `assets` or in `carried.blood`. The app gets RaktUI from GitHub, at the
commit this folder is at or the one `--at` names, so it can go anywhere.
"""
import argparse, pathlib, re, shutil, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
REPO = "https://github.com/rbaljinder/RaktUI"
# Where each package lies, and what a package from outside has to be allowed. `raktui.live` brings `raktui` along.
RAKTUI = {
    "raktui": ("raktui", "allow_ffi: true"),
    "raktui.live": ("raktui/live", "allow_ffi: true"),
    "raktui.ssr": ("raktui/ssr", "allow_ffi: true"),
    "ui": ("pkg/ui", 'allow_ffi: true, allow_callbacks: ["blood_ui_live_relayout_cb"]'),
}
# The same for an app on Blood's own toolkit.
PLAIN = {"raktui": ("plain/raktui", "allow_ffi: true")}
FROM = ("counter", "list", "form", "figures", "dispatch", "studio", "site", "blog", "docs", "storefront", "window")
SSR_EXAMPLES = {"site", "blog", "docs", "storefront"}
SRC_MAP = {"site": "ssr_site", "blog": "journal", "docs": "docs_portal", "storefront": "storefront"}
LOOKS = sorted({f.name.rsplit("-", 1)[0] for f in (ROOT / "assets/themes").iterdir()})
HTTP_GRANTS = """    grants: [
        Grant { via: ["http", "schedule"], source: .Blood, caps: [.Clock] }
        Grant { via: ["http", "tls"], source: .Blood, caps: [.Fs] }
        Grant { via: ["http", "tls.io"], source: .Blood, caps: [.Fs, .Net] }
        Grant { via: ["raktui", "ui"], source: .Git { url: "https://github.com/rbaljinder/RaktUI", path: "pkg/ui" }, allow_ffi: true, allow_callbacks: ["blood_ui_live_relayout_cb"] }
    ]
"""


def commit():
    out = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True, text=True)
    return out.stdout.strip() if out.returncode == 0 else sys.exit("This folder is not a git checkout. Name a commit or a version of RaktUI with --at.")


def toolchain(rev):
    """The version of Blood that RaktUI is written for at that commit, as its manifest says it. Blood gets it if it is not there."""
    out = subprocess.run(["git", "show", f"{rev}:workspace.blood"], cwd=ROOT, capture_output=True, text=True)
    return re.search(r'toolchain: "[^"]+"', out.stdout if out.returncode == 0 else (ROOT / "workspace.blood").read_text())[0]


def deps(text, rev, places):
    """The dependencies of an example, each with where it comes from."""
    out = []
    pin = f'{"tag" if rev.startswith("v") else "rev"}: "{rev}"'
    for name, more in re.findall(r'Dep \{ name: "([\w.]+)"(.*?) \},', text):
        if name not in places:
            out.append(f'        Dep {{ name: "{name}"{more} }},\n')
            continue
        path, allowed = places[name]
        caps = re.search(r"caps: \[.*?\]", more)
        words = [f'name: "{name}"', f'source: .Git {{ url: "{REPO}", {pin}, path: "{path}" }}', *([caps[0]] if caps else []), *allowed.split(", ", 1)]
        out.append("        Dep {\n" + "".join(f"            {w}\n" for w in words) + "        }\n")
    return "\n    deps: [\n" + "".join(out) + "    ]\n"


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("folder", type=pathlib.Path)
    ask.add_argument("--from", dest="example", choices=FROM, default="counter")
    ask.add_argument("--look", choices=LOOKS, default="workshop", metavar="LOOK", help=", ".join(LOOKS))
    ask.add_argument("--palette", help="one of the look's, or a colour such as '#2d4fd6'")
    ask.add_argument("--dark", action="store_true")
    ask.add_argument("--inside", action="store_true", help="the look inside the program, and no folder of assets")
    ask.add_argument("--at", metavar="COMMIT", help="another commit of RaktUI than this folder's, or a version such as v0.0.1")
    want = ask.parse_args()

    to = want.folder.resolve()
    name = re.sub(r"\W+", "_", to.name.lower()).strip("_")
    if not re.match(r"[a-z]", name):
        sys.exit(f"{to.name}: a name has to begin with a letter.")
    if to.exists() and any(to.iterdir()):
        sys.exit(f"{to} is not empty.")
    if ROOT in to.parents:
        sys.exit(f"{to} is inside RaktUI. An app of your own goes beside it.")
    own = ROOT / f"assets/themes/{want.look}-light/palettes.txt"
    said = own.read_text() if own.exists() else re.search(r"const PALETTES.*?= \[(.*?)\]", (ROOT / "raktui/core/theme.blood").read_text())[1].replace(",", "\n").replace('"', "")
    palettes = [line.split()[0] for line in said.splitlines() if line.strip()]
    palette = want.palette or ("cobalt" if not own.exists() else palettes[0])
    if palette not in palettes and not re.fullmatch(r"#[0-9a-fA-F]{6}", palette):
        sys.exit(f"{want.look} has no palette {palette}. It has {', '.join(palettes)}, and takes any colour such as '#2d4fd6'.")
    rev = want.at or commit()

    is_ssr = want.example in SSR_EXAMPLES
    src_dir = SRC_MAP.get(want.example, want.example)
    example = ROOT / ("plain" if want.example == "window" else "examples") / src_dir
    to.mkdir(parents=True, exist_ok=True)
    files = [(file, file.name) for file in sorted(example.glob("*.blood"))]
    entry_file = example / "app" / "main.blood"
    if entry_file.exists():
        files.append((entry_file, "entry.blood" if (example / "main.blood").exists() else "main.blood"))
    for file, out_name in files:
        text = file.read_text()
        if out_name == "package.blood":
            text = re.sub(r"\n    deps: \[\n.*?\n    \]\n", lambda _: deps(text, rev, PLAIN if want.example == "window" else RAKTUI), text, flags=re.S)
            text = re.sub(r"^///.*\n", "", text).replace(f'"{src_dir}', f'"{name}')
            if 'entry:' not in text:
                text = text.replace(f'    name: "{name}"\n', f'    name: "{name}"\n    entry: "{name}.main"\n', 1)
            extra = HTTP_GRANTS if is_ssr else ""
            text = re.sub(r"\n}\s*$", lambda _: f"\n{extra}    {toolchain(rev)}\n}}\n", text)
        text = re.sub(rf"^namespace {src_dir}\b", f"namespace {name}", text, flags=re.M)
        if out_name.endswith("_tests.blood"):
            text = re.sub(rf"\b{src_dir}\.", f"{name}.", text)
        text = re.sub(r'"assets", "(?:workshop|lumen)", "cobalt", \.Light', f'"assets", "{want.look}", "{palette}", .{"Dark" if want.dark else "Light"}', text)
        text = re.sub(r'no_look\("(?:workshop|lumen)"', f'no_look("{want.look}"', text)
        if want.inside and not is_ssr:
            # It is laid out in the reader's cache folder, and the environment says where that is.
            text = text.replace('raktui.Theme.load("assets", ', f"raktui.Theme.load({name}.carried.folder()?, ")
            text = re.sub(r"(fn (?:main|run_main|show)\(\) -> u8 needs \{ )(?=std\.sys\.Fs)", r"\1std.sys.Env, ", text)
            if out_name == "package.blood":
                text = re.sub(r"^    caps: \[(?!\.Env)", "    caps: [.Env, ", text, flags=re.M)
        (to / out_name).write_text(text)
    (to / ".gitignore").write_text(f"/.blood/\n/{name}\n")
    gather = ["carry.py", str(to), want.look] if (want.inside and not is_ssr) else ["pack.py", str(to / "assets"), want.look]
    if subprocess.run([sys.executable, str(ROOT / "tools" / gather[0]), *gather[1:]], stdout=subprocess.DEVNULL).returncode:
        sys.exit(1)
    if (example / "assets").is_dir():
        for asset in (example / "assets").iterdir():
            if asset.is_file():
                shutil.copy2(asset, to / "assets" / asset.name)

    try:
        locked = subprocess.run(["blood", "pkg", "lock"], cwd=to).returncode == 0
    except FileNotFoundError:
        locked = False
        print("There is no `blood` on the path. README.md says under \"Try it\" how to get it, and where it lies once installed.")
    if is_ssr:
        extra_build = f"\n    ./{name} --build ./dist" if want.example != "storefront" else ""
        print(f"\n{want.folder} is ready.{'' if locked else ' It still needs `blood pkg lock`.'} Now:\n\n    cd {want.folder}\n    blood build {name}.main -o {name}\n    ./{name} --port 8080{extra_build}\n")
    else:
        print(f"\n{want.folder} is ready.{'' if locked else ' It still needs `blood pkg lock`.'} Now:\n\n    cd {want.folder}\n    blood build {name}.main -o {name}\n    ./{name}\n" + ("" if want.example == "window" else f"\nIn a browser, from RaktUI's folder: python3 tools/page.py {want.folder}\n"))


main()
