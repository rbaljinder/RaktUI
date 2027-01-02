# In a browser

The same library and the same app, built as WebAssembly and drawn on a canvas with WebGL 2. The page is not HTML: `web/js` is one
more host for the toolkit's `ui.WindowHost`, beside the ones for macOS, Windows and Linux, and hands it a window, a pointer, keys
and somewhere to draw. The browser draws the letters, a line at a time, from the fonts of the look worn.

    python3 web/build.py centre ask showcase    into .artifacts/web
    python3 -m http.server -d .artifacts/web      then /index.html, /?app=ask, /showcase.html or /embed.html
    node tools/browsers.mjs                            after web/build.py trial fingers

On a Mac the compiler has to be Homebrew's, as Apple's clang does not build WebAssembly. Nobody has tried this yet:

    brew install llvm lld
    BLOOD_CC=/opt/homebrew/opt/llvm/bin/clang python3 web/build.py centre ask showcase

The files are static, but have to be served: opened from a folder a browser runs none of it. The server has to say `application/wasm` for the modules and ought to compress them.

## An app of your own

One command puts an app you began with `tools/start.py`, or any other that has RaktUI from GitHub, in a browser:

    python3 tools/page.py ../my-app
    python3 -m http.server 8765 -d ../my-app/site

`site/` is all of it, with the looks and fonts in the app's own `assets` and no others: 3.3 MB for the smallest app, of which a page fetches
what it draws with. In `web/` in the app's folder two files are yours, `app.blood` and `index.html`, the page round the app:

```blood
const TITLE: str = "Counter"

/// With `mut t` it can give the theme what `main` gives it: pictures, and shaders of the app's own.
fn opened(_t: raktui.Theme) -> my_app.Counter { my_app.Counter { count: 0 } }

/// Optional, for an app of many places: where it stands, for the page's address, and the message that goes where an address says.
fn place(s: my_app.Counter) -> str { … }
fn go(link: str) -> my_app.Msg { … }

/// Optional: the message for what the page says with `app.tell(what, said)`, such as news from a server.
fn told(what: str, said: str) -> my_app.Msg { … }
```

An app that loads its data (`raktui.LiveApp`) has two more there: `first()`, the message it starts with, and `work(want)`, which does what it
wants in a worker. A page has no files, so `work` begins by saying that it cannot do that yet; `web/records/app.blood` asks a server and a
database. `page.blood` beside it, what the browser calls, is written anew by the command each time: `--write` does only that.

A page of your own opens the app so:

    import { open } from './js/page.js'
    const app = await open(canvas, { wasm: 'centre.wasm', assets: 'assets', look: 'lumen', palette: 'teal', dark: true })
    app.dress({ palette: '#2d4fd6' })

`js/embed.js` does it within a page of other things: it starts when the page is idle and the app near, leaves a picture standing
until the first frame, and for good where the app cannot run. The wheel is the page's until the app has been
pressed, and again where what is under the pointer goes no further; the same holds for an app in a frame, opened with `embedded: true`. What reads files, a database or a server runs in a worker: see
`docs/state.md`.

An app of many places keeps the page's address, and the browser's Back and Forward walk through them. Its `page_link` says where it
stands, `page_go` takes it where an address says, and `index.html` puts the two together: Drop Inn's donors are `?app=centre#donors`.

    const app = await open(canvas, { …, link: 'donors', onlink: (link, moved) => { … } })
    app.go('stock')

## With a server of its own

- `app.tell('order', JSON.stringify(order))` tells the app what nobody in it asked for, as when the server sends a change. Its export
  `page_told` gets both and makes a message of them: `Page.tell`, or `LivePage.tell` for an app that loads its data.
- A `SideItem`, a `Crumb`, a `MenuLink` and a `MenuEntry` take an `address`, such as `#donors`. In the browser each is then a real link: its
  address shows under the pointer, the wheel or Ctrl opens it in a new tab, and the right button brings the browser's menu for it. A plain
  press stays the app's. `v.leads_to(address)` does the same for the control you just drew yourself.
- `open(canvas, { hands: answered => … })` has the page do what the app wants instead of a worker, with its own `fetch` and session. The
  function returns what `hands` in `js/hands.js` does: `begin(no, want)`, and `stop(no)`. It answers with `answered({ no, answer })`.
- `python3 web/build.py shop --names` puts every module and asset there once more under a name that says what is in it, such as
  `shop.1a2b3c4d5e.wasm`, so that browsers may keep them for good. The page is told of the names:

      const names = await (await fetch('names.json')).json()
      const app = await open(canvas, { …, where: path => names[path] ?? path })

While the module comes `open` tells `onfetch` how many bytes there are and how many there will be, 0 where the server presses it and so cannot
say. `index.html` draws a bar of it on a first visit. If your server presses what it sends, put the module's length in `SIZE` there.

Where a browser cannot run it, `open` fails with a sentence that says what is missing, and `index.html` and `showcase.html` show it.

## Fingers

A tap presses at once and leaves nothing lit behind it. A drag scrolls, glides on when let go, and never presses what it began on;
at the end of a box that scrolls, the one around it goes on. Sliders, dividers and resize lines follow at once along their own
way, and scroll the other way (`v.grab`). Whatever else can be dragged, a card or a row, is held for half a second first. Held on
something with a right-click menu, the menu opens (`v.menus`). Controls smaller than 44 points are pressed from as far around as
44 points reach. Two fingers zoom the page, as they should.

A tapped field brings up the keyboard its `keys` names: email, phone, number and so on. What is typed is told apart from what the
keyboard corrects or takes back. The app gives way to the keyboard and scrolls the field into view.

In the middle of another page, one finger scrolls that page until the app has been tapped.

## What it leaves out

- Glass and vibrancy, which no component of RaktUI uses, and pointers of one's own.
- The shortcuts a browser keeps to itself: Ctrl or Command with R, T, N, W and L, the F keys, and Alt with an arrow to go
  back. Find in page, print and zooming (0, plus and minus) are the browser's too, unless the app asks for them:
  `open(canvas, { keys: 'fp0+-=', … })`.
- Find in page marks the words that are drawn. Rows a list has not drawn yet are not found: give a long list a search of its own.
- Translation, password managers and autofill: there are no elements for them to find.
- On a phone: handles to select text by, and the bubble with copy and paste. Text is pasted from the keyboard, if it offers that.
- Assistive technology is told of the app through hidden elements beside the canvas, as natively through the system's own tree. In
  the showcase it hears of Bloodpanel, not of the controls inside a story.

WebGL 2 and not WebGPU, because it is in every browser of the last years and draws all this; `js/draw.js` is the only file that
knows. `js/trap.js` is Blood's, under the licence in `pkg/LICENSE`.

## What has been tried

Built with `--opt z`, on 24 December 2026:

| | on disk | with gzip | with Brotli, pressed beforehand |
|---|---|---|---|
| `centre.wasm`, Drop Inn | 2.5 MB | 1.1 MB | 0.73 MB |
| `showcase.wasm`, Bloodpanel with every story | 10.7 MB | 4.4 MB | 2.1 MB |

`--opt z` makes a module a fifth smaller than `s`; scrolling a table took 7.5 ms a picture and not 7.0, which is within what one run
differs from the next. A page fetches the fonts of the look it wears and no others.

A host has to compress `.wasm` itself. Many do not by default, and those that do press lightly, as they do it while the visitor waits.
RaktUI's own site presses the modules as far as they go when it is built (`pressed` in `site/build.py`), and
`site/functions/app/[file].js` hands those out on Cloudflare Pages: a quarter to a third less. On another host the same is a rule for
files that end in `.br`.

The specimens folded away under the stories are not in the browser's Bloodpanel: they are for holding against pictures of the
original. The app on the desktop has them.

All 197 stories of Bloodpanel were opened one after another in Chromium with no page error, and once more on 24 December in the
smaller module. The first time half were drawn within 0.34 s, 95% within 0.73 s. Bloodpanel showed itself 1.7 to 3.6 s after its address was opened,
from the same machine's disk. Drop Inn's pages but Team and Rota, its search window and its booking form were opened by clicking,
in light, and it was dressed in other looks and in dark. All of this was drawn by the processor, with no graphics card, on a
machine busy with other work, so the times say little about yours.

While Drop Inn's search window, menu and sidebar opened and closed and its pages changed, at 1280 by 800, the page's own part of a
picture took 10 ms at the middle and 33 at the longest where something was on its way. The first after a click took up to 52, and
107 the first time the search window opened. Those over the 16 a screen has are put down to the busy machine and to the letters,
the layout and the hidden elements that are new in them; it was not looked into further. Nothing was drawn once it stood still.

`tools/browsers.mjs` tries typing, the clipboard, input methods, shortcuts, timers and looks, and then fingers, on an iPhone 14,
upright and on its side, and a Pixel 7. `.github/workflows/browsers.yml` runs it in Chromium on Linux, and in Firefox and
WebKit, which Safari is made of, on a Mac: all of it passes in all three. In the last two the fingers and the input method are
made up from the page's own events. `tools/live.mjs` opens the site in the same three each time it is put online. A played phone
is not the phone: its keyboard, its notch and the browser's moving bars are made up or missing. **Not tried: any real phone,
Safari itself, a browser on Windows, a real screen reader.**
`embed.html` has not been tried since the pages learnt to say why they cannot run.
