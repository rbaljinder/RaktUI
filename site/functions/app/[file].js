// The apps' modules, pressed as far as they go when the site is built: a third less to fetch than what the host presses in passing.
// Whatever is not a module, and a browser that does not read Brotli, gets the file as it stands.
export async function onRequest({ request, env, params }) {
  const plain = () => env.ASSETS.fetch(request)
  if (!/^\w+\.wasm$/.test(params.file) || !['GET', 'HEAD'].includes(request.method)) return plain()
  if (!/\bbr\b/.test(request.cf?.clientAcceptEncoding ?? request.headers.get('accept-encoding') ?? '')) return plain()
  const pressed = await env.ASSETS.fetch(new Request(`${request.url.split('?')[0]}.br`, request))
  if (pressed.status !== 200 && pressed.status !== 304) return plain()
  const headers = new Headers({ 'content-type': 'application/wasm', 'cache-control': 'public, max-age=0, must-revalidate', vary: 'accept-encoding' })
  if (pressed.headers.has('etag')) headers.set('etag', pressed.headers.get('etag'))
  if (pressed.status === 304) return new Response(null, { status: 304, headers })
  headers.set('content-encoding', 'br')
  return new Response(pressed.body, { headers, encodeBody: 'manual' })
}
