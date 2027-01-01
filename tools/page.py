#!/usr/bin/env python3
"""Puts an app of yours in a browser: writes what its page needs, and builds it.

    python3 tools/page.py ../my-app                into ../my-app/site, which any server of files can hand out
    python3 tools/page.py ../my-app --write        only the code
    python3 tools/page.py --own [--check]          RaktUI's own pages, in web/

The first time it makes `web/` in the app's folder. `web/app.blood` and `web/index.html` are yours from then on: what the page opens, and the
page round it. `web/page.blood`, what a browser calls, is written anew each time from what `web/app.blood` has:

    fn opened(t: raktui.Theme) -> my_app.Counter   the app as it opens, and which app it is; `mut t`, to give the theme pictures or materials
    const TITLE: str                               the window's title
    fn first() -> my_app.Msg                       the first message, for an app that loads its data (`raktui.LiveApp`)
    fn work(want: my_app.Want) -> Result<…, str>   does what such an app wants, in a worker of the page's
    fn place(s: my_app.Counter) -> str             optional: where the app stands, for the page's address
    fn go(link: str) -> my_app.Msg                 optional: goes where an address says
    fn told(what: str, said: str) -> my_app.Msg    optional: what `app.tell` of the page says, such as news from a server
"""
import argparse, importlib.util, pathlib, re, shutil, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
WRITTEN = "Written by tools/page.py from app.blood: not to be changed by hand."
RAKTUI = {"raktui": "raktui", "raktui.page": "web/page", "ui": "pkg/ui"}


class App:
    """What stands in an app's sources."""

    def __init__(self, folders):
        self.text = "\n".join(f.read_text() for folder in folders for f in sorted(folder.glob("*.blood")) if f.is_file() and not f.name.endswith("_tests.blood") and f.name != "page.blood")

    def kinds(self):
        """Each app in them: its type, its message, and what it wants and gets where it loads its data."""
        out = {}
        for of, name in re.findall(r"^impl raktui\.App<(\w+)> for (\w+)", self.text, re.M):
            out[name] = (of, None, None)
        for of, want, got, name in re.findall(r"^impl raktui\.LiveApp<([\w.]+), ([\w.]+), ([\w.]+)> for (\w+)", self.text, re.M):
            out[name] = (of, want, got)
        return out

    def names(self):
        return set(re.findall(r"^(?:pub )?(?:struct|enum|const|fn) (\w+)", self.text, re.M))


def has(text, name):
    return re.search(rf"^(?:pub )?fn {name}\(", text, re.M) is not None


def page(space, text, app):
    """`page.blood` for the `app.blood` in `text`."""
    found = re.search(r"^(?:pub )?fn opened\((mut )?\w+: raktui\.Theme\) -> ((?:[\w.]+\.)?)(\w+)", text, re.M)
    if not found:
        sys.exit(f"{space}: app.blood has no `fn opened(t: raktui.Theme) -> …`.")
    own, pre, name = found.groups()
    if name not in app.kinds():
        sys.exit(f"{space}: {pre}{name} is no app: nothing says `impl raktui.App<…> for {name}`.")
    msg, want, got = app.kinds()[name]
    live = want is not None
    if live and not has(text, "first"):
        sys.exit(f"{space}: {name} loads its data, so app.blood has to have `fn first() -> {pre}{msg}`, the message it starts with.")
    if has(text, "place") != has(text, "go"):
        sys.exit(f"{space}: `place` and `go` belong together in app.blood: one says where the app stands, the other goes there.")
    kind = f"raktui.page.LivePage<{pre}{name}, {pre}{msg}, {pre}{want}, {pre}{got}>" if live else f"raktui.page.Page<{pre}{name}, {pre}{msg}>"
    p = "p.page" if live else "p"
    state = f"{p}.win.app.app" + (".app" if live else "")
    given = "ui.WindowHost, std.sys.Fs.Empty, raktui.page.Files, raktui.page.Fetched" + (", raktui.page.Hands" if live else "")

    def call(name, takes, gives, none, body, about=""):
        takes = "at: u64" + (", " + takes if takes else "")
        back = f" -> {gives}" if gives else ""
        return (f"\n{about and '/// ' + about + chr(10)}@export(\"page_{name}\")\npub fn page_{name}({takes}){back} {{\n"
                f"    let .Some(p) = std.hot.try_box_take<{kind}>(at) else {{ return{' ' + none if none else ''} }}\n"
                f"    defer {{ std.hot.box_put<{kind}>(at, move p) }}\n" + "".join(f"    {line}\n" for line in body) + "}\n")

    first = ", first()" if live else ""
    out = f"""/// What a browser calls; every app's exports have these names, so web/js serves them all. {WRITTEN}
namespace {space}

@export("page_open")
pub fn page_open(width: f32, height: f32, dark: bool, density: u32, still: bool, assets: [u8], look: [u8], palette: [u8], tables: [u8]) -> u64 {{
    let t = raktui.page.theme(assets, look, palette, dark, density, still, tables)
    let app = opened({own or ""}t)
    std.hot.box_new<{kind}>(provide {{ ui.WindowHost }} {{ {kind.split('<')[0]}.open(TITLE, width, height, move t, move app{first}) }})
}}
"""
    out += call("turn", "", "f64", "-1.0", [f"provide {{ {given} }} {{ p.turn() }}"], "Draws what has changed; the milliseconds until it wants to be called again.")
    out += call("asks", "mut out: [u8]", "u32", "0u32", ["let n = out.len()", f"{p}.asks(mut out[0u64..n])"], "The look the app asked for, for the page to fetch; its length.")
    out += call("post", "mut out: [u8]", "u32", "0u32", ["let n = out.len()", f"{p}.take_post(mut out[0u64..n])"], "Next outbound message posted via `Theme.post` as `topic\\npayload`; pass empty slice to peek byte length.")
    out += call("dress", "dark: bool, density: u32, look: [u8], palette: [u8], tables: [u8]", "", "", [f"{p}.dress(look, palette, dark, density, tables)"])
    out += call("refont", "", "", "", [f"provide {{ ui.WindowHost }} {{ {p}.refont() }}"], "Fonts have come that the last frame had to do without.")
    out += call("emoji", "rgba: [u8]", "", "", [f"provide {{ ui.WindowHost }} {{ {p}.emoji(rgba) }}"])
    out += call("finger", "x: f32, y: f32, mut out: [u8]", "u32", "0u32", [f"raktui.page.hand_out(raktui.page.finger_words({p}.win.finger(x, y)), mut out)"], "What a finger is on: `raktui.page.finger_words`.")
    out += call("flick", "x: f32, y: f32, dx: f32, dy: f32", "bool", "false", [f"{p}.win.flick(x, y, dx, dy)"], "Scrolls what is under a finger; false where nothing goes further that way.")
    out += call("reveal", "", "", "", [f"{p}.win.reveal()"], "Brings the field someone types in clear of the keyboard.")
    if has(text, "place"):
        out += call("link", "mut out: [u8]", "u32", "0u32", [f"raktui.page.hand_out(place({state}), mut out)"], "Where the app stands, for the page's address; its length.")
        out += call("go", "link: [u8]", "", "", ["let msg = go(raktui.page.words(link))", "provide { ui.WindowHost } { p.tell(msg) }"], "Goes where an address says.")
    if has(text, "told"):
        out += call("told", "what: [u8], said: [u8]", "", "", ["let msg = told(raktui.page.words(what), raktui.page.words(said))", "provide { ui.WindowHost } { p.tell(msg) }"], "What nobody in the app asked for: `what`, and what is `said` of it.")
    if live:
        out += call("answer", "no: u64, said: [u8]", "", "", ["provide { ui.WindowHost } { p.answer(no, said) }"], "What became of a want the worker did.")
        # An app whose worker keeps something between two wants writes `work_open` and `work_do` itself.
        if '@export("work_do")' not in text:
            if not has(text, "work"):
                sys.exit(f"{space}: {name} loads its data, so app.blood has to have `fn work(want: {pre}{want}) -> Result<{pre}{got}, str>`, which its worker does.")
            out += f"""
// The worker, a second instance of the module.

extern service Reply {{ fn say(no: u64, said: [u8]) = "work_reply" }}

@export("work_open")
pub fn work_open() -> u64 {{ 0u64 }}

@export("work_do")
pub fn work_do(_kept: u64, no: u64, want: [u8]) {{
    let said = raktui.page.worked(want) {{ want => work(want) }}
    provide {{ Reply }} {{ Reply.say(no, said.view_of()) }}
}}
"""
    return out


def begun(to, name, app, only):
    """Writes the parts of `web/` that are the app's own, from what its `main` opens."""
    kinds = app.kinds()
    if only:
        kinds = {k: v for k, v in kinds.items() if k == only}
    if len(kinds) != 1:
        sys.exit(f"{name} has {'no app' if not kinds else 'more than one app: ' + ', '.join(kinds)}{'' if not kinds else '. Name one with --app'}.")
    (kind, (msg, want, got)), = kinds.items()
    ran = re.search(r'raktui\.(?:live\.)?run\("([^"]*)", *[^,]+, *[^,]+, *move \w+, *(.*)$', app.text, re.M)
    title, rest = ran.groups() if ran else (name, "")
    start, first = f"{kind} {{}}", ""
    parts, depth, at = [], 0, 0
    for i, c in enumerate(rest):
        depth += (c in "({[") - (c in ")}]")
        if depth < 0 or (c == "," and depth == 0):
            parts.append(rest[at:i].strip())
            at = i + 1
            if depth < 0:
                break
    # `move week`, where a line before it says what `week` is.
    if parts and re.fullmatch(r"(?:move )?[a-z_]\w*", parts[0]):
        said = re.findall(rf"^ *let {parts[0].split()[-1]}(?:: [^=]+)? = (.*)$", app.text, re.M)
        parts[0] = said[0].strip() if len(said) == 1 and said[0].count("{") == said[0].count("}") else ""
    sure = bool(parts) and re.match(r"[A-Z]", parts[0]) is not None
    if sure:
        start = parts[0]
        first = parts[1] if len(parts) > 1 else ""
    ours = app.names()
    full = lambda s: re.sub(r"(?<![\w.\"])([A-Za-z_]\w*)", lambda m: f"{name}.{m[1]}" if m[1] in ours else m[1], s)
    text = f"""/// What {name}'s page opens. `web/page.blood` is written from this by RaktUI's tools/page.py, whose head says what else can stand here.
namespace {name}.web

const TITLE: str = "{title}"

{'' if sure else '// The app as it opens: put here what `main` does.' + chr(10)}fn opened(_t: raktui.Theme) -> {name}.{kind} {{ {full(start)} }}
"""
    if want:
        text += f"""
/// The first message.
fn first() -> {name}.{msg} {{ {full(first) if first else name + '.' + msg + '.Start'} }}

/// Does what the app wants, in a worker of the page's. A page has no files of its own: ask a server (`raktui.page.http`), or keep a database in
/// the browser (`raktui.page.sql`). RaktUI's docs/state.md has both, and web/records does them.
fn work(_want: {name}.{want}) -> Result<{name}.{got}, str> {{ .Err("This page cannot do that yet: web/app.blood, `work`.") }}
"""
    (to / "app.blood").write_text(text)
    dressed = re.search(r'raktui\.Theme\.load\([^"]*(?:"assets", *)?"([\w-]+)", *"([^"]+)", *\.(\w+)\)', app.text)
    look, palette, mode = dressed.groups() if dressed else ("workshop", "cobalt", "Light")
    html = (ROOT / "web/index.html").read_text()
    for a, b in ((r"<title>.*?</title>", f"<title>{title}</title>"), (r"\?app=centre&look=lumen&palette=teal&mode=dark#donors", f"?look={look}&palette={palette.replace('#', '%23')}&mode=dark"),
                 (r"  const name = .*\n", ""), (r"const wasm = `[^`]*`", f"const wasm = '{name}.wasm'"), (r"work: .*", "work: 'js/work.js'," if want else "work: null,"),
                 (r"\?\? 'lumen'", f"?? '{look}'"), (r"\?\? 'blood'", f"?? '{palette}'"),
                 (r": matchMedia\('\(prefers-color-scheme: dark\)'\)\.matches\n", f": {'true' if mode == 'Dark' else 'false'}\n")):
        html, n = re.subn(a, lambda _: b, html)
        assert n == 1, a
    (to / "index.html").write_text(html)
    return sure


def package(name, app_package, live):
    """`web/package.blood`: RaktUI from where the app has it."""
    said = app_package.read_text()
    source = re.search(r'source: \.Git \{ url: "([^"]+)", (rev|tag|branch): "([^"]+)", path: "raktui(?:/live)?"', said)
    # What the app may reach, its own and what it hands on.
    caps = ", ".join(sorted({c.strip() for some in re.findall(r"\bcaps: \[(.*?)\]", said) for c in some.split(",") if c.strip()}))
    from_git = lambda path: f'            source: .Git {{ url: "{source[1]}", {source[2]}: "{source[3]}", path: "{path}" }}\n' if source else ""
    # An app that has RaktUI by way of `raktui.live` allows it with a grant, and that holds for its page too.
    granted = "grants:" in said and not re.search(r'name: "raktui"', said)
    deps = ""
    for dep, path in RAKTUI.items():
        if dep == "raktui" and granted:
            continue
        more = '            allow_callbacks: ["blood_ui_live_relayout_cb"]\n' if dep == "ui" and source else ""
        deps += f'        Dep {{\n            name: "{dep}"\n{from_git(path)}{"" if dep == "ui" else "            caps: [.Fs]" + chr(10)}            allow_ffi: true\n{more}        }}\n'
    deps += f'        Dep {{ name: "{name}", caps: [{caps}], allow_ffi: true }}\n'
    return f"""/// {name} as one WebAssembly module. Written by RaktUI's tools/page.py the first time, and yours since.
Package {{
    name: "{name}.web"
    deps: [
{deps}    ]
    ffi: Ffi {{
        symbols: ["page_*"{', "work_*"' if live else ''}]
        common: Link {{ ld_flags: ["--allow-undefined"] }}
    }}
}}
"""


def own(check):
    """RaktUI's pages, each a folder of web/ with an `app.blood`."""
    wrong = []
    for file in sorted((ROOT / "web").glob("*/app.blood")):
        folder = file.parent
        text = file.read_text()
        spaces = {m for m in re.findall(r'Dep \{ name: "([\w.]+)"', (folder / "package.blood").read_text())}
        app = App([folder, *(ROOT / "examples" / s.replace(".", "/") for s in spaces), *(p for s in spaces for p in (ROOT / "examples" / s).glob("*/"))])
        want, at = page(f"web.{folder.name}", text, app), folder / "page.blood"
        if not at.exists() or at.read_text() != want:
            wrong.append(folder.name)
            if not check:
                at.write_text(want)
    if check and wrong:
        sys.exit(f"web/{', web/'.join(wrong)}: page.blood is not what tools/page.py writes. Run python3 tools/page.py --own")
    print(f"web: {'as they should be' if not wrong else 'written ' + ', '.join(wrong)}")


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("folder", type=pathlib.Path, nargs="?")
    ask.add_argument("--app", metavar="TYPE", help="which app, where there are more than one")
    ask.add_argument("--write", action="store_true", help="only the code, nothing built")
    ask.add_argument("--own", action="store_true", help="RaktUI's own pages")
    ask.add_argument("--check", action="store_true", help="with --own: say whether they are what would be written")
    want = ask.parse_args()
    if want.own:
        return own(want.check)
    if not want.folder or not (want.folder / "package.blood").exists():
        ask.error("name the folder of an app: the one with its package.blood")

    root = want.folder.resolve()
    said = (root / "package.blood").read_text()
    name = re.search(r'^    name: "([\w.]+)"', said, re.M)[1]
    if '"plain/' in said:
        sys.exit(f"{name} stands on Blood's own toolkit, and RaktUI's pages are for its own: docs/toolkit.md.")
    web = root / "web"
    app = App([root])
    sure = True
    if not (web / "app.blood").exists():
        web.mkdir(exist_ok=True)
        sure = begun(web, name, app, want.app)
    text = (web / "app.blood").read_text()
    code = page(f"{name}.web", text, App([root, web]))
    (web / "page.blood").write_text(code)
    live = "raktui.page.LivePage<" in code
    if not (web / "package.blood").exists():
        (web / "package.blood").write_text(package(name, root / "package.blood", live))
    space = root / "workspace.blood"
    if not space.exists():
        # Which Blood it is for stands in the workspace, once there is one, and no longer in the package.
        said = (root / "package.blood").read_text()
        chain = (re.search(r'toolchain: "[^"]+"', said) or re.search(r'toolchain: "[^"]+"', (ROOT / "workspace.blood").read_text()))[0]
        (root / "package.blood").write_text(re.sub(r'\n *toolchain: "[^"]+",?', "", said))
        space.write_text(f'Workspace {{\n    members: [".", "web"]\n    {chain}\n}}\n')
    elif not re.search(r'members: \[[^\]]*"(?:web|\*)"', space.read_text()):
        sys.exit(f'Add "web" to the members in {space}, then run this again.')
    ignored = root / ".gitignore"
    if "/site/" not in (ignored.read_text() if ignored.exists() else ""):
        with ignored.open("a") as f:
            f.write("/site/\n")
    print(f"{want.folder}/web is written.")
    if not sure:
        sys.exit(f"`{name}.main` opens the app in a way this does not follow. Say it in {want.folder}/web/app.blood, in `opened`, and run this again.")
    if want.write:
        return

    if not shutil.which("blood"):
        sys.exit("There is no `blood` on the path. README.md says under \"Try it\" how to get it, and where it lies once installed.")
    if subprocess.run(["blood", "pkg", "update"], cwd=root, stdout=subprocess.DEVNULL).returncode:
        sys.exit(1)
    spec = importlib.util.spec_from_file_location("build", ROOT / "web/build.py")
    build = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(build)
    site = root / "site"
    site.mkdir(exist_ok=True)
    try:
        build.module(f"{name}.web", site / f"{name}.wasm", root)
    except subprocess.CalledProcessError:
        sys.exit(1)
    build.around(site, root / "assets" if (root / "assets/themes").exists() else ROOT / "assets")
    shutil.copy(web / "index.html", site)
    print(f"\n{want.folder}/site is ready. To look at it:\n\n    python3 -m http.server 8765 -d {want.folder}/site\n\nand open http://localhost:8765")


main()
