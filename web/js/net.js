// Requests that are waited for, as a worker may: the imports of web/page/http.

const encoder = new TextEncoder(), decoder = new TextDecoder()

export function net(bytes) {
  let said = null, slot = 0
  const bodies = new Map()
  return {
    work_http_send(at, n, bodyAt, bodyLen) {
      const head = JSON.parse(decoder.decode(bytes(at, n))), answer = { slot: 0, status: 0, lines: [] }
      try {
        const ask = new XMLHttpRequest()
        ask.open(head.method, head.url, false)
        ask.responseType = 'arraybuffer'
        ask.timeout = head.wait_ms
        for (const { name, value } of head.lines) ask.setRequestHeader(name, value)
        ask.send(Number(bodyLen) ? bytes(bodyAt, bodyLen).slice() : null)
        answer.status = ask.status
        answer.slot = ++slot
        bodies.set(slot, { data: new Uint8Array(ask.response ?? 0), read: 0 })
        for (const line of ask.getAllResponseHeaders().split('\r\n')) {
          const colon = line.indexOf(':')
          if (colon > 0) answer.lines.push({ name: line.slice(0, colon), value: line.slice(colon + 1).trim() })
        }
      } catch (error) { console.warn(error) }
      said = encoder.encode(JSON.stringify(answer))
      return BigInt(said.length)
    },
    work_http_take(at, n) { bytes(at, n).set(said) },
    work_http_read(slot, at, n) {
      const body = bodies.get(slot)
      if (!body) return 0n
      const part = body.data.subarray(body.read, body.read + Number(n))
      bytes(at, part.length).set(part)
      body.read += part.length
      return BigInt(part.length)
    },
    work_http_close(slot) { bodies.delete(slot) },
  }
}
