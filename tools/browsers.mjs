#!/usr/bin/env node
// Tries `web.trial` in a browser, and `web.fingers` in one that plays a phone: tools/browsers.mjs [DIR]. DIR is what
// `web/build.py trial fingers` built, .artifacts/web otherwise. BROWSER is chromium, firefox or webkit; fingers and the input
// method are Chromium's own there, and made up from the page's events in the others, or with MADE_UP=1. PHONES, with commas, are
// those of Playwright's names to play.
// Playwright is taken from where it is installed, as for the tools.
import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const { devices, ...browsers } = createRequire(import.meta.url)('playwright')
const kind = process.env.BROWSER ?? 'chromium', real = kind === 'chromium' && !process.env.MADE_UP
const root = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '../.artifacts/web')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' }
const server = createServer((ask, answer) => {
  const file = join(root, normalize(decodeURIComponent(new URL(ask.url, 'http://x').pathname)))
  if (!existsSync(file) || statSync(file).isDirectory()) return answer.writeHead(404).end()
  answer.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'content-length': statSync(file).size })
  createReadStream(file).pipe(answer)
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const browser = await browsers[kind].launch(kind === 'chromium' ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } : {})
console.log(kind, browser.version(), real ? '' : 'with fingers made up')
let page = await (await browser.newContext({ viewport: { width: 900, height: 600 }, ...kind === 'chromium' && { permissions: ['clipboard-read', 'clipboard-write'] } })).newPage()
const wrong = []
page.on('pageerror', e => wrong.push(String(e.stack)))

let failed = 0
async function expect(what, wanted, read) {
  let got
  for (const until = Date.now() + 5000; Date.now() < until; await page.waitForTimeout(50)) if ((got = await read()) === wanted) break
  const ok = got === wanted
  if (!ok) failed++
  console.log(ok ? 'ok  ' : 'FAIL', what, ok ? '' : `\n     wanted ${wanted}\n     got    ${got}`)
  last = Date.now()
}
// A page that hangs, or a wait that never ends, says where it was and not only that the time was up.
let last = Date.now()
setInterval(async () => {
  if (Date.now() - last < 120000) return
  const at = await Promise.race([page.evaluate(async () => JSON.stringify({ draws: await Promise.race([new Promise(done => requestAnimationFrame(() => done(true))), new Promise(done => setTimeout(done, 2000, false))]), busy: app.busy, frames: app.view.stats.frames, says: document.querySelector('[role=button][aria-label]')?.getAttribute('aria-label') })), new Promise(done => setTimeout(done, 5000, 'the page does not answer'))]).catch(String)
  console.log('FAIL nothing for two minutes after the line above:', at)
  process.exit(1)
}, 5000).unref()
// The state is read as a screen reader finds it.
const label = () => page.evaluate(() => document.querySelector('[role=button][aria-label^="Name "]')?.getAttribute('aria-label'))
const box = name => page.evaluate(name => {
  const at = [...document.querySelectorAll('[data-id]')].find(e => e.getAttribute('aria-label')?.startsWith(name)).getBoundingClientRect()
  return [at.x + Math.min(at.width / 2, 40), at.y + at.height / 2]
}, name)
const click = async name => page.mouse.click(...await box(name))

// Who asked for each drawing, for one that nobody should have.
await page.addInitScript(() => {
  const ask = window.requestAnimationFrame
  window.asked = []
  for (const kind of ['pointermove', 'pointerout', 'focusin', 'focusout', 'resize', 'keyup', 'message']) addEventListener(kind, e => asked.push(`${Math.round(performance.now())} ${kind} ${e.clientX ?? ''} ${e.clientY ?? ''} ${e.target?.getAttribute?.('aria-label') ?? e.target?.nodeName ?? ''}`), true)
  window.requestAnimationFrame = f => {
    if (f.name === 'turn') asked.push(`${Math.round(performance.now())} after drawing ${window.app?.view?.stats.frames} ${new Error().stack.replace(/https?:\S*\//g, '').replace(/\s+/g, ' ')}`)
    return ask.call(window, f)
  }
})
// An app that does not come up says why, and what it had got to.
async function started() {
  try { await page.waitForFunction(() => document.querySelector('p').hidden, null, { timeout: 60000 }) } catch {
    const at = await Promise.race([page.evaluate(() => JSON.stringify({ note: document.querySelector('p').textContent, app: !!window.app, frames: window.app?.view?.stats.frames, seen: document.visibilityState,
      got: performance.getEntriesByType('resource').map(r => `${r.name.split('/').pop()} ${Math.round(r.responseEnd)}`), asked: window.asked?.slice(-8) })), new Promise(done => setTimeout(done, 5000, 'the page does not answer'))])
    console.log('FAIL the app is not up after a minute:', at, wrong)
    process.exit(1)
  }
}
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?app=trial&mode=light`)
await started()
await expect('a first visit sees how much has come', 1, () => page.evaluate(() => document.querySelector('progress').value))
await expect('starts empty', 'Name ; notes ; ticks 0; found 0', label)

// Whether the page keeps a key from the browser.
const kept = how => page.evaluate(how => {
  const e = new KeyboardEvent('keydown', { ...how, bubbles: true, cancelable: true })
  document.querySelector('textarea').dispatchEvent(e)
  return e.defaultPrevented
}, how)
// On a Mac Alt with an arrow goes a word on in a field, and is the app's.
const mac = await page.evaluate(() => /Mac/.test(navigator.platform))
await expect('finding, printing and going back are the browser’s, the rest the app’s', `false false ${mac} true true`, async () =>
  (await Promise.all([{ key: 'f', metaKey: true }, { key: 'p', metaKey: true }, { key: 'ArrowLeft', altKey: true }, { key: 'j', metaKey: true }, { key: 'ArrowLeft' }].map(kept))).join(' '))
await page.evaluate(() => app.tell('order', 'seven'))
await expect('the app is told what it has not asked for', true, () => page.evaluate(() => !!document.querySelector('[role=button][aria-label="Told order seven"]')))
const hash = () => page.evaluate(() => location.hash)
const here = words => page.evaluate(words => !!document.querySelector(`[role=button][aria-label="${words}"]`), words)
await click('Go away')
await expect('a step in the app is one in the address', '#away', hash)
await page.goBack()
await expect('and back in the browser is back in the app', true, () => here('Go away'))
await page.goForward()
await expect('and forward', true, () => here('Come back'))
await page.goBack()
await expect('the browser finds words where they are drawn', true, () => page.evaluate(() => {
  getSelection().removeAllRanges()
  if (!window.find('elsewhere')) return 'not found'
  const word = getSelection().getRangeAt(0).getBoundingClientRect()
  const at = document.querySelector('a[aria-label="A page elsewhere"]').getBoundingClientRect()
  getSelection().removeAllRanges()
  return word.left > at.left + at.width * 0.25 && word.right < at.right && word.top >= at.top && word.bottom <= at.bottom
}))

// Words that are only read are taken with the pointer and copied.
const copied = async () => {
  await page.keyboard.press('ControlOrMeta+c')
  await page.waitForTimeout(100)
  return page.evaluate(() => navigator.clipboard.readText()).catch(e => String(e))
}
const words = await page.evaluate(() => {
  const at = [...document.querySelectorAll('[data-id]')].find(e => e.textContent === 'Words that are only there to be read.').getBoundingClientRect()
  return [at.x, at.y + at.height / 2, at.width]
})
if (kind === 'chromium') {
  await page.mouse.click(words[0] + 20, words[1], { clickCount: 2 })
  await expect('two presses take a word', 'Words', copied)
  await page.mouse.move(words[0] + words[2] + 40, words[1])
  await page.mouse.down()
  await page.mouse.move(words[0] - 4, words[1], { steps: 5 })
  await page.mouse.up()
  await expect('and a pull all that it goes over', 'Words that are only there to be read.', copied)
}

await click('Name')
await page.keyboard.type('Añe b')
await expect('typing', 'Name Añe b; notes ; ticks 0; found 0', label)
await page.keyboard.press('Backspace')
await page.keyboard.press('Home')
await page.keyboard.type('X')
await expect('Backspace and Home', 'Name XAñe ; notes ; ticks 0; found 0', label)
// Firefox gives a made-up event nothing to paste, so there it is copied in another page and pasted with the keys.
const paste = async text => {
  if (kind !== 'firefox') return dispatch(text)
  const other = await page.context().newPage()
  await other.setContent('<textarea autofocus></textarea>')
  await other.fill('textarea', text)
  await other.focus('textarea')
  await other.keyboard.press('ControlOrMeta+a')
  await other.keyboard.press('ControlOrMeta+c')
  await other.close()
  await page.bringToFront()
  await page.keyboard.press('ControlOrMeta+v')
}
const dispatch = text => page.evaluate(text => {
  const data = new DataTransfer()
  data.setData('text/plain', text)
  document.querySelector('textarea').dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
}, text)
await paste('pasted ')
await expect('paste', 'Name Xpasted Añe ; notes ; ticks 0; found 0', label)
await page.keyboard.press('ControlOrMeta+a')
await page.keyboard.press('ControlOrMeta+x')
await expect('select all and cut', 'Name ; notes ; ticks 0; found 0', label)
await page.keyboard.press('ControlOrMeta+v')
await expect('and Ctrl+V', 'Name Xpasted Añe ; notes ; ticks 0; found 0', label)
if (kind !== 'firefox') {
  // A browser that takes its time to store what was cut still hands out what it had before.
  await page.evaluate(() => { navigator.clipboard.writeText = () => new Promise(done => setTimeout(done, 1500)) })
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.press('ControlOrMeta+x')
  await expect('cut again', 'Name ; notes ; ticks 0; found 0', label)
  await dispatch('something older')
  await expect('and pasted at once, before the browser has it', 'Name Xpasted Añe ; notes ; ticks 0; found 0', label)
  await page.evaluate(() => { delete navigator.clipboard.writeText })
  await page.waitForTimeout(1600)
}
await page.keyboard.press('ControlOrMeta+a')
await paste('Mira')
await expect('paste over', 'Name Mira; notes ; ticks 0; found 0', label)

if (real) {
  const ime = await page.context().newCDPSession(page)
  await ime.send('Input.imeSetComposition', { selectionStart: 2, selectionEnd: 2, text: 'にほ' })
  await page.waitForTimeout(100)
  await ime.send('Input.insertText', { text: '日本' })
} else {
  const compose = (type, data) => page.evaluate(([type, data]) => document.querySelector('textarea').dispatchEvent(new CompositionEvent(type, { data, bubbles: true })), [type, data])
  await compose('compositionstart', '')
  await compose('compositionupdate', 'にほ')
  await page.waitForTimeout(100)
  await compose('compositionend', '日本')
}
await expect('an input method', 'Name Mira日本; notes ; ticks 0; found 0', label)

await page.mouse.click(200, 120)
await page.keyboard.type('one')
await page.keyboard.press('Enter')
await page.keyboard.type('two')
await expect('two lines in the text area', 'Name Mira日本; notes one\ntwo; ticks 0; found 0', label)
// Ctrl+K is a Mac's own, to delete to the end of a line.
await page.keyboard.press(mac ? 'Meta+k' : 'Control+k')
await page.keyboard.press('Meta+k')
await expect(mac ? 'Meta+K' : 'Ctrl+K and Meta+K', 'Name Mira日本; notes one\ntwo; ticks 0; found 2', label)

await click('Name Mira')
await expect('timers, with nothing else going on', 'Name Mira日本; notes one\ntwo; ticks 3; found 2', label)
const frames = () => page.evaluate(() => app.view.stats.frames)
// Between two timers of what still moves nothing is asked for either: it has settled once nothing was drawn for a while.
const settled = async () => {
  let was = -1, since = Date.now()
  for (const until = Date.now() + 5000; Date.now() < until; await page.waitForTimeout(50)) {
    const now = await frames()
    if (now !== was) { was = now; since = Date.now() } else if (Date.now() - since > 500) break
  }
  return was
}
const before = await settled()
await page.waitForTimeout(700)
const still = failed
await expect('no frames while nothing moves', before, frames)
if (failed > still) console.log(await page.evaluate(() => asked.slice(-14).join('\n')))

const opened = []
page.context().on('page', other => opened.push(other))
await page.context().route('https://example.com/**', route => route.fulfill({ body: 'there' }))
await click('A page elsewhere')
await expect('a link opens in a tab of its own', 'https://example.com/there', async () => opened.map(other => other.url()).join())
await page.bringToFront()
// The browser opens it by itself, and the app hears nothing of it.
await page.keyboard.down(mac ? 'Meta' : 'Control')
await page.mouse.click(...await box('A page elsewhere'))
await page.keyboard.up(mac ? 'Meta' : 'Control')
await expect('a press with the key for another tab opens one', 'https://example.com/there', async () => opened.splice(1).map(other => other.url()).join())
await page.bringToFront()
// What the wheel does with a link is the browser's own: Chromium and Firefox open a tab, and WebKit without Safari round it goes there
// in the same one. So a plain link on a plain page says what is wanted of ours.
await page.context().route('**/plain.html', route => route.fulfill({ contentType: 'text/html', body: '<a href="https://example.com/there" style="position:fixed;left:0;top:0;font-size:60px">there</a>' }))
async function wheel(address, ready, find) {
  const on = await page.context().newPage(), more = []
  await on.goto(`http://127.0.0.1:${server.address().port}/${address}`)
  await on.waitForFunction(ready, null, { timeout: 60000 })
  const at = await on.evaluate(find)
  on.context().on('page', other => more.push(other))
  await on.mouse.click(...at, { button: 'middle' })
  const there = one => one.url() === 'https://example.com/there'
  for (const until = Date.now() + 5000; Date.now() < until && !there(on) && !more.some(there);) await page.waitForTimeout(50)
  const said = more.some(there) ? 'in a tab of its own' : there(on) ? 'in the same tab' : 'nowhere'
  for (const other of [on, ...more]) await other.close()
  return said
}
const plain = await wheel('plain.html', () => document.querySelector('a'), () => [30, 30])
await expect('the wheel opens a plain link', true, async () => plain !== 'nowhere')
await expect('and one of ours just as that', plain, () => wheel('index.html?app=trial&mode=light', () => document.querySelector('a[aria-label="A page elsewhere"]'), () => {
  const at = document.querySelector('a[aria-label="A page elsewhere"]').getBoundingClientRect()
  return [at.x + 40, at.y + at.height / 2]
}))
await page.bringToFront()
await expect('the right button has the browser’s menu for a link, and none beside it', 'false true', () => page.evaluate(() => {
  const asks = e => { const ask = new MouseEvent('contextmenu', { button: 2, bubbles: true, cancelable: true }); e.dispatchEvent(ask); return ask.defaultPrevented }
  return `${asks(document.querySelector('a[aria-label="A page elsewhere"]'))} ${asks(document.querySelector('canvas'))}`
}))

// What is on show, kept as a file with real words and the icon in it.
const [drawing] = await Promise.all([page.waitForEvent('download'), click('Keep')])
await expect('a drawing is kept', 'trial.svg', () => drawing.suggestedFilename())
const drawn = await (async () => { let said = ''; for await (const part of await drawing.createReadStream()) said += part; return said })()
await expect('its words are words', true, () => /<text [^>]*>Words that are only there to be read\.<\/text>/.test(drawn))
await expect('its icon is a shape', true, () => /<path transform="translate[^>]* d="M/.test(drawn))
// A board as a picture, drawn in a window nobody sees, with words that stand slanted.
const [snapped] = await Promise.all([page.waitForEvent('download'), click('Board')])
await expect('a board is kept as a picture', 'trial.png', () => snapped.suggestedFilename())
const snap = await (async () => { const all = []; for await (const part of await snapped.createReadStream()) all.push(part); return Buffer.concat(all).toString('base64') })()
await expect('sharp, all of it, and its words are turned', '828x528 red written downwards', () => page.evaluate(async said => {
  const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${said}`)).blob())
  const paper = new OffscreenCanvas(picture.width, picture.height).getContext('2d')
  paper.drawImage(picture, 0, 0)
  const at = (x, y, w, h) => paper.getImageData(x, y, w, h).data
  const [r, g] = at(700, 264, 1, 1), ground = at(4, 4, 1, 1)
  // Where dots differ from the ground in the middle of the first box: a word that is turned is taller than it is wide.
  const rows = new Set(), columns = new Set(), within = at(94, 94, 140, 340)
  for (let i = 0; i < within.length; i += 4) if (Math.abs(within[i] - ground[0]) > 60) { rows.add(Math.floor(i / 4 / 140)); columns.add(i / 4 % 140) }
  return `${picture.width}x${picture.height} ${r > g ? 'red' : 'not red'} ${rows.size > 2 * columns.size && columns.size > 5 ? 'written downwards' : `${rows.size} by ${columns.size}`}`
}, snap))
// Two pages for the printer, which is not asked here: they are written in fonts the page has, and are not to be seen on it.
await page.evaluate(() => { window.print = () => { window.printed = document.title } })
await click('Print')
await page.waitForFunction(() => window.printed, null, { timeout: 10000 })
await expect('pages are printed', 'Two pages, 2, none, true, Page 1 Page 2', () => page.evaluate(() => {
  const paper = document.querySelector('.raktui-paper'), words = [...paper.querySelectorAll('text')]
  const known = new Set([...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replaceAll('"', '')))
  return [window.printed, paper.querySelectorAll('svg').length, getComputedStyle(paper).display,
    words.every(at => known.has(at.parentNode.getAttribute('font-family').split(',')[0].replaceAll('"', ''))),
    words.map(at => at.textContent).filter(said => said.startsWith('Page')).join(' ')].join(', ')
}))
if (await page.pdf().catch(() => null)) await expect('and nothing else is on the paper', '2 true true', async () => {
  const said = (await page.pdf({ preferCSSPageSize: true })).toString('latin1'), box = said.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/)
  // It takes sheets in whole units of its own.
  const near = (said, wanted) => Math.abs(said / 0.75 - wanted) < 1.5
  return `${said.match(/\/Type \/Page\b/g).length} ${near(box[1], 480)} ${near(box[2], 270)}`
})
await click('Another look')
await expect('its pages are put away', 0, () => page.evaluate(() => document.querySelectorAll('.raktui-paper').length))
await expect('the app asks for a look', 'lumen #2d4fd6 true', () => page.evaluate(() => `${app.worn.look} ${app.worn.palette} ${app.worn.dark}`))
await page.waitForTimeout(500)
await expect('and keeps what it had', 'Name Mira日本; notes one\ntwo; ticks 3; found 2', label)
const well = () => expect('nothing went wrong', '', async () => [...wrong, ...await page.evaluate(() => app.view.text.failed)].join('\n'))
await well()
if (process.argv[3]) await page.screenshot({ path: process.argv[3] })
await page.close()

// An app in a frame of a page that is longer than the window: whose the wheel is. A phone that is played has no wheel in WebKit.
{
  page = await (await browser.newContext({ viewport: { width: 700, height: 600 } })).newPage()
  page.on('pageerror', e => wrong.push(String(e.stack)))
  const html = (at, body) => page.route(at, to => to.fulfill({ contentType: 'text/html', body: `<!doctype html>${body}` }))
  await html('**/round.html', '<body style="margin:0;height:3000px"><iframe src="framed.html" style="position:absolute;top:80px;left:100px;width:400px;height:480px;border:0"></iframe>')
  await html('**/framed.html', `<style>html,body{margin:0;height:100%;overflow:hidden}canvas{width:100%;height:100%}</style><canvas></canvas><script type="module">
    import { open } from './js/page.js'
    window.app = await open(document.querySelector('canvas'), { wasm: 'fingers.wasm', assets: 'assets', look: 'lumen', palette: 'crimson', embedded: true })</script>`)
  await page.goto(`http://127.0.0.1:${server.address().port}/round.html`)
  const inner = page.frames()[1]
  await inner.waitForFunction(() => window.app && document.querySelectorAll('[data-id]').length > 5)
  const top = () => page.evaluate(() => Math.round(scrollY))
  // Which of them went on: the page, what is in the frame, or neither.
  const turn = async by => {
    const row = () => inner.evaluate(() => Math.round(document.querySelector('[role=button][aria-label^="Taps "]')?.getBoundingClientRect().y ?? -9999))
    await page.waitForTimeout(400)
    const [was, at] = [await top(), await row()]
    await page.mouse.move(300, 300)
    await page.mouse.wheel(0, by)
    await page.waitForTimeout(500)
    return `${await top() !== was ? 'page' : ''}${await row() !== at ? 'app' : ''}`
  }
  await expect('the wheel is the page’s until the app in it is pressed', 'page', () => turn(60))
  await page.evaluate(() => scrollTo(0, 0))
  await page.mouse.click(108, 90)
  await expect('then it is the app’s', 'app', () => turn(60))
  await expect('as far as that goes', 'app', () => turn(9000))
  await expect('and at its end the page’s', 'page', () => turn(60))
  await page.evaluate(() => scrollTo(0, 0))
  await page.mouse.click(20, 300)
  await expect('and once the page round it is pressed', 'page', () => turn(60))
  await page.close()
}

// A phone, as far as Chromium plays one: touches, its size and its scale, but not its keyboard or its notch.
for (const device of (process.env.PHONES ?? 'iPhone 14,Pixel 7,iPhone 14 landscape').split(',')) {
  try { await phone(device) } catch (e) {
    const at = await page.evaluate(() => JSON.stringify({ busy: app.busy, stats: app.view.stats, failed: app.view.text.failed,
      seen: [...document.querySelectorAll('[data-id]')].map(e => `${(e.getAttribute('aria-label') ?? e.textContent).slice(0, 20)} ${Math.round(e.getBoundingClientRect().y)}`) })).catch(String)
    console.log(`FAIL ${device}: stopped by ${e.stack}\n     went wrong: ${wrong.join(' ')}\n     the page: ${at}`)
    process.exit(1)
  }
}
async function phone(device) {
  const { isMobile, defaultBrowserType, ...plays } = devices[device]
  const context = await browser.newContext(kind === 'firefox' ? plays : { ...plays, isMobile }) // Firefox plays no phones
  page = await context.newPage()
  page.on('pageerror', e => wrong.push(String(e.stack)))
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html?app=fingers&mode=light`)
  await started()
  const cdp = real && await context.newCDPSession(page)
  let last = [0, 0]
  const touch = (type, ...at) => real ? cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y], id) => ({ x, y, id })) })
    : page.evaluate(([type, x, y]) => {
      const as = { touchStart: 'pointerdown', touchMove: 'pointermove', touchEnd: 'pointerup' }[type]
      document.querySelector('canvas').dispatchEvent(new PointerEvent(as, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, buttons: as === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true }))
    }, [type, ...last = at[0] ?? last])
  // `steps` moves of a frame each, the finger down for `rest` milliseconds first and as long again before it lifts.
  async function drag([x, y], [dx, dy], { rest = 0, steps = 8, linger = 0 } = {}) {
    const to = i => touch('touchMove', [x + dx * i / steps, y + dy * i / steps])
    // One that does not rest is on its way with the touch itself: a busy machine would have it lie there until it holds.
    const off = rest ? 0 : Math.min(steps, Math.ceil(9 * steps / Math.max(Math.hypot(dx, dy), 1)))
    await Promise.all([touch('touchStart', [x, y]), ...Array.from({ length: off }, (_, i) => to(i + 1))])
    await page.waitForTimeout(rest)
    for (let i = off + 1; i <= steps; i++) {
      await to(i)
      await page.waitForTimeout(16)
    }
    if (typeof linger === 'number') await page.waitForTimeout(linger); else for (let i = 0; i < 50 && !await linger(); i++) await page.waitForTimeout(100)
    await touch('touchEnd')
  }
  // Quick, however busy the machine is.
  const flick = ([x, y], [dx, dy]) => Promise.all([touch('touchStart', [x, y]), ...[1, 2, 3, 4].map(i => touch('touchMove', [x + dx * i / 4, y + dy * i / 4])), touch('touchEnd')])
  const tap = async ([x, y]) => real ? page.touchscreen.tap(x, y) : (await touch('touchStart', [x, y]), touch('touchEnd'))
  const said = () => page.evaluate(() => document.querySelector('[role=button][aria-label^="Taps "]')?.getAttribute('aria-label'))
  const part = name => async () => (await said())?.match(new RegExp(`${name} ([^,]*)`))?.[1]
  const where = name => page.evaluate(name => {
    const e = [...document.querySelectorAll('[data-id]')].find(e => (e.getAttribute('aria-label') ?? e.textContent) === name && e.getBoundingClientRect().height > 0)
    if (!e) return null
    const at = e.getBoundingClientRect()
    return [at.x + at.width / 2, at.y + at.height / 2]
  }, name)
  const still = () => page.waitForFunction(() => !app.busy, null, { polling: 50 })
  // What a flick has carried out of sight is above all that is in it.
  const GONE = -100000
  const stands = async name => { await still(); return (await where(name))?.[1] ?? GONE }
  const between = (a, b, read) => async () => { const n = +await read(); return n >= a && n <= b ? `${a} to ${b}` : n }
  const note = what => `${device}: ${what}`

  await tap(await where((await said())))
  await expect(note('a tap presses'), '1', part('Taps'))
  const small = await where('Small')
  await tap([small[0] + 18, small[1] - 16])
  await expect(note('a small button is as large as a finger'), '1', part('small'))
  await tap([small[0] + 40, small[1]])
  await page.waitForTimeout(200)
  await expect(note('and no larger'), '1', part('small'))
  await expect(note('nothing is left lit'), 'default', () => page.evaluate(() => document.querySelector('canvas').style.cursor || 'default'))

  // On its side a phone shows too little of the page for these.
  if (page.viewportSize().height > 500) {
    let head = await stands('Card')
    await drag(await where(await said()), [0, -120], { linger: 150 })
    await expect(note('a drag that began on a button scrolls'), '-120 to -95', between(-120, -95, async () => await stands('Card') - head))
    await expect(note('and does not press it'), '1', part('Taps'))
    await flick(await where('Thing'), [0, -60])
    await expect(note('a flick glides on'), true, async () => await stands('Card') - head < -220)
    // To the top, however far the flick went.
    const top = head, heads = [head = await stands('Card')]
    while (head !== top && heads.length < 25) {
      await drag([30, 60], [0, 400], { linger: 150 })
      heads.push(head = await stands('Card'))
    }
    await expect(note('drags bring it back to the top'), top, () => head === top ? top : heads.join(' '))
    await drag([30, 300], [0, -100], { steps: 1, linger: 150 })
    await expect(note('one move behind a slow frame is a whole drag'), '-95 to -85', between(-95, -85, async () => await stands('Card') - top))
    await drag([30, 200], [0, 300], { linger: 150 })
    await expect(note('and back from it'), top, () => stands('Card'))

    const row = await stands('Row 1')
    await drag(await where('Row 2'), [0, -100], { linger: 150 })
    await expect(note('a box in the page scrolls first'), '-100 to -80', between(-100, -80, async () => await stands('Row 1') - row))
    await expect(note('and the page does not'), head, () => stands('Card'))
    await drag(await where('Row 4'), [0, -100], { linger: 150 })
    await drag(await where('Row 5'), [0, -160], { linger: 150 })
    await expect(note('and hands over at its end'), true, async () => await stands('Card') < head - 40)
    const inSight = async () => {
      for (const n of [5, 4, 3, 2, 1]) { const at = await where(`Row ${n}`); if (at?.[1] > 20 && at[1] < page.viewportSize().height - 20) return at }
      return [30, 100]
    }
    for (let i = 0; i < 8 && await stands('Card') < head; i++) await drag(await inSight(), [0, 300], { linger: 150 })
    await expect(note('and back'), true, async () => await stands('Card') >= head)

    const volume = await page.evaluate(() => { const at = document.querySelector('[aria-label="Volume"][role=slider]').getBoundingClientRect(); return [at.x, at.y + at.height / 2, at.width] })
    const knob = [volume[0] + volume[2] * 0.4, volume[1]]
    await drag(knob, [volume[2] * 0.3, 4])
    await expect(note('a slider goes along at once'), '66 to 74', between(66, 74, part('volume')))
    await drag([volume[0] + volume[2] * 0.7, volume[1]], [2, -50], { linger: 150 })
    await expect(note('and scrolls the other way'), '66 to 74', between(66, 74, part('volume')))
    await drag(await where('Card'), [0, 200], { linger: 150 })
    await stands('Card')

    await drag(await where('Card'), [0, 30], { linger: 150 })
    await expect(note('a short drag on a card carries nothing'), '0', part('dropped'))
    await drag(await where('Card'), [0, 70], { rest: 600 })
    await expect(note('one held first is carried'), '1', part('dropped'))
    await expect(note('as far as the finger goes'), '70 to 120', between(70, 120, part('carried')))

    await drag(await where('Thing'), [0, 0], { rest: 600 })
    await expect(note('held, a menu opens'), true, async () => (await where('Bin')) !== null)
    await still()
    await tap(await where('Bin'))
    await expect(note('and is tapped'), 'bin', part('picked'))
  }

  const board = () => page.evaluate(() => { const f = document.activeElement; return f?.tagName === 'TEXTAREA' ? `${f.inputMode} ${f.getAttribute('autocapitalize')}` : 'none' })
  const type = text => page.evaluate(text => { for (const c of text) document.execCommand('insertText', false, c) }, text)
  const show = async name => { for (let i = 0; i < 30 && (await where(name))[1] > page.viewportSize().height - 60; i++) await drag([30, page.viewportSize().height * 0.6], [0, -100], { linger: 120 }) ; await stands(name) }
  await show('Email')
  await tap(await where('Email'))
  await expect(note('a field brings its keyboard'), 'email off', board)
  await type('a@b.co')
  await expect(note('what it writes arrives'), 'a@b.co', part('email'))
  await page.evaluate(() => { document.execCommand('delete'); document.execCommand('delete') })
  await expect(note('and what it takes back'), 'a@b.', part('email'))
  await page.evaluate(() => { const f = document.activeElement; f.value = 'ann@b.'; f.dispatchEvent(new InputEvent('input', { inputType: 'insertReplacementText' })) })
  await expect(note('and what it corrects'), 'ann@b.', part('email'))
  await show('Amount')
  await tap(await where('Amount'))
  await expect(note('another field, another keyboard'), 'decimal off', board)

  // The keyboard itself is made up: the part of the page still seen, as a phone's browser tells it.
  await show('Last')
  await tap(await where('Last'))
  await expect(note('sentences begin with a capital'), 'text sentences', board)
  const over = lost => page.evaluate(lost => {
    if (lost) Object.defineProperty(visualViewport, 'height', { value: innerHeight - lost, configurable: true })
    else delete visualViewport.height
    visualViewport.dispatchEvent(new Event('resize'))
  }, lost)
  const tall = page.viewportSize().height
  const lost = Math.round(tall * 0.45)
  await over(lost)
  await expect(note('the keyboard leaves the field in sight'), true, async () => { const y = await stands('Last'); return y > 0 && y < tall - lost })
  await over(0)
  await expect(note('and gives the page back'), tall, () => page.evaluate(() => Math.round(document.querySelector('canvas').getBoundingClientRect().height)))
  // What comes from below leaves its field alone until that is pressed, and a finger pulls it down.
  const sheet = () => page.evaluate(() => document.querySelector('[role=dialog]') ? 'open' : 'shut'), edge = async () => { await still(); return page.evaluate(() => { const at = document.querySelector('[role=dialog]')?.getBoundingClientRect(); return at && [at.x + at.width / 2, at.y + 11] }) }
  const typing = () => page.evaluate(() => document.activeElement?.tagName === 'TEXTAREA' && document.activeElement.inputMode !== 'none')
  await show('Tables')
  await tap(await where('Tables'))
  await expect(note('a sheet comes from below'), 'open', sheet)
  await still()
  await expect(note('with no keyboard over it'), false, typing)
  await tap(await where('Find a table'))
  await expect(note('until its field is pressed'), true, typing)
  await drag(await edge(), [0, 20], { linger: 60 })
  await expect(note('a short pull leaves it'), 'open', sheet)
  await drag(await edge(), [0, 120], { linger: 60 })
  await expect(note('a longer one puts it away'), 'shut', sheet)
  await tap(await where('Tables'))
  await expect(note('it comes again'), 'open', sheet)
  await tap(await edge())
  await expect(note('and goes by a press on its grip'), 'shut', sheet)
  await still()
  // Words that are only read are taken by a finger that rests on them.
  if (real && page.viewportSize().height > 500) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const clip = () => page.evaluate(() => navigator.clipboard.readText())
    // The boxes around it have its words too.
    const copy = async () => { await still(); return page.evaluate(() => { const at = [...document.querySelectorAll('[data-id]')].filter(e => e.textContent === 'Copy').pop()?.getBoundingClientRect(); return at ? [at.x + at.width / 2, at.y + at.height / 2] : null }) }
    const bar = async () => (await copy()) !== null
    // Where the letters from..to of the words `name` stand.
    const letters = (name, from, to) => page.evaluate(([name, from, to]) => {
      const text = document.createTreeWalker([...document.querySelectorAll('[data-id]')].find(e => e.textContent === name), NodeFilter.SHOW_TEXT).nextNode()
      const range = document.createRange()
      range.setStart(text, from)
      range.setEnd(text, to)
      const at = range.getBoundingClientRect()
      return [at.left, at.right, at.y + at.height / 2]
    }, [name, from, to])
    await show('After 5')
    const [left, right, y] = await letters('After 3', 0, 5)
    await drag([(left + right) / 2, y], [0, 0], { rest: 600 })
    await expect(note('a finger that rests on a word takes it'), true, bar)
    await tap(await copy())
    await expect(note('and the bar copies it'), 'After', clip)
    const [, end, below] = await letters('After 4', 0, 7)
    await drag([right, y + 14], [end + 4 - right, below - y], { rest: 60, linger: 100 })
    await expect(note('its end is taken further'), true, bar)
    await page.waitForTimeout(1600)
    await tap(await copy())
    await expect(note('over more than one line'), 'After 3\nAfter 4', clip)
    const before = await stands('After 4')
    // Held there until it does, for a slow machine draws few pictures in a second.
    await drag([end + 2, below + 14], [0, page.viewportSize().height - below - 24], { rest: 60, linger: async () => ((await where('After 4'))?.[1] ?? GONE) < before - 60 })
    await expect(note('past the edge the page goes along'), true, async () => await stands('After 4') < before - 40)
    await drag([30, page.viewportSize().height * 0.6], [0, 60], { linger: 120 })
    await expect(note('a drag elsewhere scrolls and leaves it taken'), true, bar)
    await tap([right + 60, 40])
    await expect(note('a tap beside it lets go'), false, bar)
  }
  if (!device.includes('landscape')) await drag([30, 100], [0, 200], { linger: 150 })
  await expect(note('the page stays where it is'), '0 1', () => page.evaluate(() => `${scrollY} ${visualViewport.scale}`))
  await show('Pinch')
  const [px, py] = await where('Pinch')
  await page.evaluate(([x, y]) => {
    const c = document.querySelector('canvas')
    const send = (type, id, cx, cy, buttons) => c.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 11, clientX: cx, clientY: cy, buttons, bubbles: true, cancelable: true }))
    send('pointerdown', 11, x - 20, y, 1)
    send('pointerdown', 12, x + 20, y, 1)
    for (let i = 1; i <= 4; i++) {
      send('pointermove', 11, x - 20 - i * 10, y, 1)
      send('pointermove', 12, x + 20 + i * 10, y, 1)
    }
    send('pointerup', 11, x - 60, y, 0)
    send('pointerup', 12, x + 60, y, 0)
  }, [px, py])
  await expect(note('two fingers pinch to zoom'), true, async () => Number(await part('zoom')()) !== 0)
  const [w, h] = [page.viewportSize().width, page.viewportSize().height]
  await page.setViewportSize({ width: h, height: w })
  await expect(note('turned round'), `${Math.round(h * devices[device].deviceScaleFactor)} ${Math.round(w * devices[device].deviceScaleFactor)}`, () => page.evaluate(() => { const c = document.querySelector('canvas'); return `${c.width} ${c.height}` }))
  await well()
  await context.close()
}

// Where it cannot run, the page says why.
for (const [what, spoil, words] of [
  ['without WebGL 2', () => { const was = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return kind === 'webgl2' ? null : was.call(this, kind, ...more) } }, 'cannot draw with WebGL 2'],
  ['without WebAssembly', () => { delete window.WebAssembly }, 'cannot run WebAssembly'],
  ['with less WebAssembly than it takes', () => { WebAssembly.compileStreaming = async () => { throw new WebAssembly.CompileError('no') } }, 'too old for this app'],
]) {
  page = await browser.newPage()
  await page.addInitScript(spoil)
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html?app=trial`)
  await expect(what, true, () => page.evaluate(words => !document.querySelector('p').hidden && document.querySelector('p').textContent.includes(words), words))
  await page.close()
}
page = await browser.newPage()
await page.clock.install()
await page.route('**/trial.wasm', () => {})
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?app=trial`)
await page.clock.runFor(21000)
await expect('with nothing drawn in 20 seconds', true, () => page.evaluate(() => document.querySelector('p').textContent.includes('Nothing has been drawn')))
await page.close()
await browser.close()
server.close()
process.exit(failed ? 1 : 0)
