#!/usr/bin/env node
// Tries `web.records` in Chromium, with its API beside it: web/records/check.mjs [DIR] [--shots DIR]. DIR is what
// `web/build.py records` built, .artifacts/web otherwise. Playwright is taken from where it is installed.
import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, extname, join, normalize } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url)), top = join(here, '../..')
const args = process.argv.slice(2), at = args.indexOf('--shots'), shots = at < 0 ? null : args.splice(at, 2)[1]
const root = args[0] ?? join(top, '.artifacts/web')
const { chromium } = createRequire(import.meta.url)('playwright')
const { onRequest } = await import(pathToFileURL(join(top, 'site/functions/api/orders/[[path]].js')))
if (shots) mkdirSync(shots, { recursive: true })

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm' }
let away = false, slow = 0
const asked = [], ears = new Set()
// What the site's API forgets at once is kept here, so that another window's change can be told and found.
const saved = new Map()
const tell = order => { saved.set(order.id, order); for (const ear of ears) ear.write(`event: order\ndata: ${JSON.stringify(order)}\n\n`) }
const server = createServer(async (ask, answer) => {
  const url = new URL(ask.url, 'http://127.0.0.1')
  asked.push(`${ask.method} ${url.pathname}${url.search}`)
  if (url.pathname.startsWith('/api/orders')) {
    if (away) return ask.socket.destroy()
    if (url.pathname === '/api/orders/news') {
      answer.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }).write('retry: 300\n\n')
      ears.add(answer)
      return ask.on('close', () => ears.delete(answer))
    }
    const parts = []
    for await (const part of ask) parts.push(part)
    const request = new Request(url, { method: ask.method, headers: ask.headers, body: parts.length ? Buffer.concat(parts) : undefined })
    const path = url.pathname.split('/').slice(3)
    const got = await onRequest({ request, params: path.length ? { path } : {} })
    if (slow) await new Promise(done => setTimeout(done, slow))
    let said = await got.json()
    if (got.ok && ask.method === 'PUT') tell(said)
    if (said.rows) said = { ...said, rows: said.rows.map(o => saved.get(o.id) ?? o) }
    return answer.writeHead(got.status, Object.fromEntries(got.headers)).end(JSON.stringify(said))
  }
  const file = join(root, normalize(decodeURIComponent(url.pathname)))
  if (!existsSync(file) || statSync(file).isDirectory()) return answer.writeHead(404).end()
  answer.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const address = `http://127.0.0.1:${server.address().port}/index.html?app=records&mode=light`

let failed = 0
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const context = await browser.newContext({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: 2 })

async function open() {
  const page = await context.newPage()
  page.on('pageerror', e => { failed++; console.log('FAIL', e.stack) })
  await page.goto(address)
  await page.waitForFunction(() => document.querySelector('p').hidden, null, { timeout: 60000 })
  return page
}
// The page is read as a screen reader finds it.
const words = page => page.evaluate(() => [...new Set([...document.querySelectorAll('[data-id]')].map(e => e.getAttribute('aria-label') || e.textContent))].join('\n'))
async function expect(page, what, test) {
  let got = ''
  for (const until = Date.now() + 15000; Date.now() < until; await page.waitForTimeout(50)) if (test(got = await words(page))) return console.log('ok  ', what)
  failed++
  console.log('FAIL', what, `\n${got.split('\n')[0]}`)
}
const shot = async (page, name) => { if (shots) { await page.waitForTimeout(400); await page.screenshot({ path: join(shots, `${name}.png`) }) } }
async function press(page, name) {
  const spot = await page.evaluate(name => {
    const all = [...document.querySelectorAll('[data-id]')].filter(e => (e.getAttribute('aria-label') || e.textContent).startsWith(name)).map(e => e.getBoundingClientRect())
    const at = all.filter(r => r.width && r.height).sort((a, b) => a.width * a.height - b.width * b.height)[0]
    return at && [at.x + Math.min(at.width / 2, 30), at.y + at.height / 2]
  }, name)
  if (!spot) throw Error(`There is no ${name}\n${await words(page)}`)
  await page.mouse.click(...spot)
}
async function rename(page, from, to) {
  await press(page, from)
  await page.waitForTimeout(300)
  await page.keyboard.press('Control+a')
  await page.keyboard.type(to)
  await page.keyboard.press('Enter')
}

let page = await open()
await expect(page, 'rows from SQLite', w => w.includes('Ada Berg'))
await shot(page, 'sqlite')
await rename(page, 'Ada Berg', 'Nora Quist')
await expect(page, 'an edit shows', w => w.includes('Nora Quist'))
await page.waitForTimeout(1000)
await page.reload()
await page.waitForFunction(() => document.querySelector('p').hidden, null, { timeout: 60000 })
await expect(page, 'an edit is there after a reload', w => w.includes('#1001Nora Quist'))
await shot(page, 'sqlite-reloaded')
await rename(page, 'Nora Quist', ' ')
await expect(page, 'a refused edit goes back and is told', w => w.includes('Nora Quist') && w.includes('An order needs a customer.'))
await shot(page, 'refused')

const second = await open()
await expect(second, 'a second tab is told the database is taken', w => w.includes('another tab') && w.includes('Try again'))
await shot(second, 'second-tab')
await press(second, 'Memory')
await expect(second, 'memory answers all the same', w => w.includes('Ada Berg') && w.includes('Kept until'))
await second.close()

await press(page, 'API')
await expect(page, 'rows from the API', w => w.includes('Ada Berg') && !w.includes('Nora Quist'))
await shot(page, 'api')
slow = 700
asked.length = 0
await press(page, 'Search orders')
await page.keyboard.type('mol', { delay: 30 })
await page.waitForTimeout(400)
await page.keyboard.press('Control+a')
await page.keyboard.type('bergen', { delay: 30 })
await expect(page, 'the last search is shown', w => w.includes('Bergen') && !w.includes('Molde'))
console.log('     asked', asked.join(', '))
slow = 0

// What another window changes shows here by itself.
await press(page, 'Search orders')
await page.keyboard.press('Control+a')
await page.keyboard.press('Delete')
await expect(page, 'all of them again', w => w.includes('Ada Berg') && w.includes('Molde'))
tell({ id: 1001, customer: 'Yrsa Lund', city: 'Oslo', status: 'Paid', total: 0 })
await expect(page, 'a change made elsewhere shows by itself', w => w.includes('Yrsa Lund'))
await shot(page, 'told')

// A long way down: only what is in sight is read.
asked.length = 0
await page.mouse.move(500, 500)
await page.mouse.wheel(0, 60000)
await expect(page, 'rows far down are read when they are scrolled to', w => Number(/Showing (\d+)/.exec(w)?.[1]) > 500 && /#1[5-9]\d\d[A-Z]/.test(w) && !w.includes('Yrsa Lund'))
const pages = asked.filter(a => a.startsWith('GET /api/orders?')).length
if (pages > 8) { failed++; console.log('FAIL', `${pages} pages were read on the way`) } else console.log('ok  ', `${pages} pages were read on the way`)
await shot(page, 'far-down')
await page.mouse.wheel(0, -90000)
await expect(page, 'and the top is back', w => w.includes('Yrsa Lund'))

// Without a connection: changes show, wait, and are sent.
away = true
for (const ear of ears) ear.destroy()
await rename(page, 'Yrsa Lund', 'Signe Rud')
await expect(page, 'a change made without a connection shows, and that it waits', w => w.includes('Signe Rud') && w.includes('1 change is kept'))
await shot(page, 'offline')
await page.waitForTimeout(500)
await page.reload()
await page.waitForFunction(() => document.querySelector('p').hidden, null, { timeout: 60000 })
await expect(page, 'the page opens again', w => w.includes('Nora Quist'))
away = false
await press(page, 'API')
await expect(page, 'what was changed before the reload is sent', w => w.includes('Signe Rud') && !w.includes('is kept on this device'))
if (saved.get(1001)?.customer === 'Signe Rud') console.log('ok  ', 'the server has it'); else { failed++; console.log('FAIL', 'the server has', saved.get(1001)) }

away = true
for (const ear of ears) ear.destroy()
await press(page, 'Memory')
await expect(page, 'memory again', w => w.includes('Kept until'))
await press(page, 'API')
await expect(page, 'an API that is away is told', w => w.includes('cannot be reached') && w.includes('Try again'))
await shot(page, 'away')
away = false
await expect(page, 'and it is asked again once it is back', w => w.includes('Signe Rud') && !w.includes('cannot be reached'))

await page.close()
const without = async (file, answer) => { await context.route(`**/${file}`, answer); return open() }
page = await without('js/work.js', route => route.abort())
await expect(page, 'a worker that does not start is told', w => w.includes('could not be loaded') && w.includes('Try again'))
await shot(page, 'no-worker')
await context.unroute('**/js/work.js')
await press(page, 'Try again')
await expect(page, 'and starts when asked again', w => w.includes('Nora Quist'))
await page.close()

page = await without('sqlite/sqlite3.wasm', route => route.abort())
await expect(page, 'SQLite that cannot be fetched is told', w => w.includes('SQLite could not be opened') && w.includes('Try again'))
await context.unroute('**/sqlite/sqlite3.wasm')
await press(page, 'Try again')
await expect(page, 'and is fetched when asked again', w => w.includes('Nora Quist'))
await page.close()

page = await without('js/sqlite.js', async route => {
  const got = await route.fetch()
  await route.fulfill({ response: got, body: `${await got.text()}\ndelete FileSystemFileHandle.prototype.createSyncAccessHandle` })
})
await expect(page, 'a browser without files for a page has a database in memory, and is told', w => w.includes('Ada Berg') && w.includes('keeps no files'))
await shot(page, 'no-files')

await browser.close()
server.close()
console.log(failed ? `${failed} failed` : 'all well')
process.exit(failed ? 1 : 0)
