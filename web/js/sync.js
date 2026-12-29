// Live multi-tab and multi-device whiteboard sync transport for RaktUI web pages.
//
// Zero-config same-origin multi-tab sync uses the browser's `BroadcastChannel`.
// Pass `relay: 'http://localhost:8787'` (running `python3 tools/whiteboard_relay.py`)
// to also sync across browsers or devices over Server-Sent Events + HTTP POST.
//
//     import { whiteboardSync } from './js/sync.js'
//     const sync = whiteboardSync(app, { room: 'sprint-4' })
//     sync.send(wireJson)
//     // Incoming remote frames arrive in Blood via `fn told(what: str, said: str)` with what == "whiteboard_sync".

export function whiteboardSync(app, { room = 'default', channel = 'raktui-whiteboard', relay = null, topic = 'whiteboard_sync' } = {}) {
  const name = `${channel}:${room}`
  let closed = false
  const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(name) : null
  const deliver = wire => {
    if (closed || typeof wire !== 'string' || !wire.length) return
    app?.tell?.(topic, wire)
  }

  if (bc) bc.onmessage = ev => deliver(ev.data)

  let events = null
  const base = relay ? relay.replace(/\/$/, '') : null
  if (base && typeof EventSource !== 'undefined') {
    events = new EventSource(`${base}/events?room=${encodeURIComponent(room)}`)
    events.onmessage = ev => deliver(ev.data)
  }

  return {
    send(wire) {
      if (closed || typeof wire !== 'string' || !wire.length) return
      bc?.postMessage(wire)
      if (base) {
        fetch(`${base}/send?room=${encodeURIComponent(room)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: wire,
        }).catch(() => {})
      }
    },
    close() {
      closed = true
      bc?.close()
      events?.close()
    },
  }
}
