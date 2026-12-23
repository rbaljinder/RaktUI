// The worker that does what an app wants done outside its window: begun at the first want, and again after it has failed.
//
//     const work = hands('js/work.js', ({ no, answer }) => …)
//     work.ready({ module, assets })
//     work.begin(no, want)
//
// An answer is a byte and what it says: 0 and JSON, or 1 and why there is none. Every want gets one, unless it was stopped.

const encoder = new TextEncoder()
export const refusal = why => { const b = encoder.encode(` ${why}`); b[0] = 1; return b }

export function hands(url, answered) {
  let worker = null, hello = null
  const going = new Set()

  function fail(why) {
    worker?.terminate()
    worker = null
    const left = [...going]
    going.clear()
    for (const no of left) answered({ no, answer: refusal(why) })
  }

  function start() {
    worker = new Worker(url, { type: 'module' })
    worker.onmessage = ({ data }) => {
      if (data.failed !== undefined) return fail(data.failed)
      if (going.delete(data.no)) answered(data)
    }
    worker.onerror = e => { e.preventDefault(); fail(e.message || 'The page could not start its worker.') }
    worker.postMessage(hello)
  }

  return {
    ready(first) { hello = first },
    begin(no, want) {
      going.add(no)
      // The answer comes later either way: nothing may call back into the module that is asking.
      try {
        if (!worker) start()
        worker.postMessage({ no, want })
      } catch (error) { setTimeout(fail, 0, String(error.message ?? error)) }
    },
    stop(no) { going.delete(no); worker?.postMessage({ stop: no }) },
    end() { worker?.terminate(); worker = null; going.clear() },
  }
}
