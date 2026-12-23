// The official SQLite for WebAssembly (web/records/files.py fetches it), for web/page/sql. In a worker, with the site's own
// private files: once they are open every call returns with its answer, and what is written is there after a reload.

import init from '../sqlite/index.mjs'

const decoder = new TextDecoder(), encoder = new TextEncoder()

export async function sqlite() {
  const lib = await init(), { capi } = lib
  let db = null, name = null, said = null, pool = null
  // A browser that has no such files gives memory. One that has them and refuses, as when another tab holds them, is an error.
  if (globalThis.FileSystemFileHandle?.prototype.createSyncAccessHandle && navigator.storage?.getDirectory) {
    // A page that was just reloaded may still hold them for a moment.
    for (let left = 10; !pool; left--) {
      try { pool = await lib.installOpfsSAHPoolVfs({ name: 'rakt', forceReinitIfPreviouslyFailed: true }) } catch (error) {
        if (error?.name !== 'NoModificationAllowedError') throw error
        if (!left) throw Error('it is open in another tab.')
        await new Promise(done => setTimeout(done, 100))
      }
    }
  }

  const cell = (stmt, i) => {
    switch (capi.sqlite3_column_type(stmt.pointer, i)) {
      case capi.SQLITE_NULL: return 'Null'
      case capi.SQLITE_INTEGER: return { Int: { 0: String(capi.sqlite3_column_int64(stmt.pointer, i)) } }
      case capi.SQLITE_FLOAT: return { Real: { 0: stmt.get(i, capi.SQLITE_FLOAT) } }
      case capi.SQLITE_TEXT: return { Text: { 0: stmt.get(i, capi.SQLITE_TEXT) } }
      default: return { Blob: { 0: [...stmt.get(i, capi.SQLITE_BLOB)] } }
    }
  }
  const value = c => {
    if (c === 'Null') return null
    if (c.Int) return BigInt(c.Int[0])
    if (c.Real) return c.Real[0]
    return c.Text ? c.Text[0] : new Uint8Array(c.Blob[0])
  }

  function rows({ sql, params }) {
    if (!params.length) {
      // A script may hold many statements; one that answers is run below.
      if (!/^\s*(select|with|pragma|values)/i.test(sql) && !/\breturning\b/i.test(sql)) {
        db.exec(sql)
        return { Rows: { columns: [], rows: [], changes: db.changes() } }
      }
    }
    const stmt = db.prepare(sql), out = []
    try {
      if (params.length) params.forEach((c, i) => bind(stmt, i + 1, c))
      while (stmt.step()) out.push(Array.from({ length: stmt.columnCount }, (_, i) => cell(stmt, i)))
      return { Rows: { columns: stmt.columnCount ? stmt.getColumnNames() : [], rows: out, changes: db.changes() } }
    } finally { stmt.finalize() }
  }
  // A whole number in a REAL parameter stays one: SQLite would else compare and keep it as an integer.
  function bind(stmt, at, c) {
    if (c.Real) capi.sqlite3_bind_double(stmt.pointer, at, c.Real[0])
    else stmt.bind(at, value(c))
  }

  return {
    kept: !!pool,
    open(want) {
      if (want === name) return 0
      db?.close()
      db = pool ? new pool.OpfsSAHPoolDb(want) : new lib.oo1.DB(':memory:')
      name = want
      return 0
    },
    run(ask) {
      try { said = rows(JSON.parse(decoder.decode(ask))) } catch (error) {
        console.warn(error)
        said = { Wrong: { code: error.resultCode ?? 1 } }
      }
      said = encoder.encode(JSON.stringify(said))
      return said.length
    },
    take(into) { into.set(said) },
  }
}
