import { where } from './where.js'

// What this browser lacks to show an app, in words for whoever is looking; empty where it lacks nothing.
export function lacks() {
  if (typeof WebAssembly !== 'object' || !WebAssembly.compileStreaming) return 'This browser cannot run WebAssembly, which this app is built as.'
  const gl = document.createElement('canvas').getContext('webgl2')
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return gl ? '' : 'This browser cannot draw with WebGL 2, which this app is drawn by. It may be switched off, or the graphics driver too old.'
}

// The module at `at`, or an error that says why there is none. `told` hears how much of it has come.
export async function module(at, told) {
  let r = await fetch(where(at))
  if (!r.ok) throw Error(`${at} could not be fetched: ${r.status}`)
  if (told && r.body) r = counted(r, told)
  try {
    return await WebAssembly.compileStreaming(r)
  } catch (error) {
    if (error instanceof WebAssembly.CompileError) throw Error('This browser is too old for this app: it does not know all of the WebAssembly in it.', { cause: error })
    throw error
  }
}

// The same answer, that says of every piece how many bytes there are by now, and how many there will be: 0 where the server presses
// them on their way, as its number is then another.
function counted(r, told) {
  const whole = r.headers.has('content-encoding') ? 0 : Number(r.headers.get('content-length'))
  let come = 0
  const count = new TransformStream({ transform(piece, on) { told(come += piece.length, whole); on.enqueue(piece) } })
  return new Response(r.body.pipeThrough(count), { headers: { 'content-type': r.headers.get('content-type') } })
}
