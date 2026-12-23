// The worker of a page: a second instance of the app's module, which does one want after another. Here a request and a
// database may take their time, so the services the module calls are as plain as anywhere else.

import { refusal } from './hands.js'
import { net } from './net.js'
import { formatTrap } from './trap.js'

let e = null, state = 0n, sqlite = null, wants = [], busy = false, start
const started = new Promise(done => { start = done })
const bytes = (at, n) => new Uint8Array(e.memory.buffer, at >>> 0, Number(n))
const reply = (no, answer) => postMessage({ no, answer }, [answer.buffer])

// SQLite comes when a want first opens a database: that want is refused inside the module, and done anew once it is here.
let missing = false
const does = {
  ...net(bytes),
  work_reply(no, at, n) { if (!missing) reply(BigInt.asUintN(64, no), bytes(at, n).slice()) },
  work_sql_open(at, n) {
    if (!sqlite) { missing = true; return 1 }
    return sqlite.open(new TextDecoder().decode(bytes(at, n)))
  },
  work_sql_kept: () => (sqlite?.kept ? 1 : 0),
  work_sql_run: (at, n) => BigInt(sqlite.run(bytes(at, n))),
  work_sql_take: (at, n) => sqlite.take(bytes(at, n)),
}

async function begin({ module }) {
  const env = {}
  for (const { module: from, name } of WebAssembly.Module.imports(module)) (env[from] ??= {})[name] = does[name] ?? (() => 0n)
  e = (await WebAssembly.instantiate(module, env)).exports
  e.__wasm_call_ctors?.()
  state = e.work_open()
}

function run(no, want) {
  const at = e.blood_alloc(want.length, 16) >>> 0
  if (!at) throw Error('Out of memory')
  new Uint8Array(e.memory.buffer, at, want.length).set(want)
  try { e.work_do(state, no, at, want.length) } catch (error) { throw formatTrap(e, error) }
  e.blood_free(at, want.length)
}

async function next() {
  if (busy) return
  busy = true
  await started
  while (wants.length) {
    const { no, want } = wants.shift()
    missing = false
    run(no, want)
    if (missing) {
      try { sqlite = await (await import('./sqlite.js')).sqlite() } catch (error) {
        reply(no, refusal(`SQLite could not be opened: ${error.message ?? error}`))
        continue
      }
      missing = false
      run(no, want)
    }
    // What has been given up in the meantime is told here.
    await new Promise(done => setTimeout(done, 0))
  }
  busy = false
}

const fail = error => postMessage({ failed: String(error?.message ?? error) })
onmessage = ({ data }) => {
  if (data.module) return begin(data).then(start, fail)
  if (data.stop !== undefined) wants = wants.filter(w => w.no !== data.stop)
  else { wants.push(data); next().catch(fail) }
}
