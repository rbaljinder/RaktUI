// The API behind the orders example: a Cloudflare Pages Function, so it runs where the page comes from.
//
//     GET /api/orders?page=0&size=10&sort=total&down=true&search=oslo      { rows, total }
//     PUT /api/orders/1001                                                 the order as it would be kept
//     GET /api/orders/news                                                 nothing, and no need to ask again: a 204
//
// The orders are made up, by the same rule as in examples/records/orders.blood, and nothing is stored: an edit is checked and
// answered, and forgotten.

const PEOPLE = ['Ada Berg', 'Bo Lind', 'Cato Moen', 'Dina Holm', 'Eli Strand', 'Finn Dahl', 'Grete Vik', 'Hans Lie', 'Ida Nes', 'Jon Aas', 'Kari Fossum', 'Lars Moe', 'Mia Solberg']
const CITIES = ['Oslo', 'Bergen', 'Tromsø', 'Stavanger', 'Bodø', 'Trondheim', 'Molde']
const STATES = ['Paid', 'Open', 'Paid', 'Late', 'Paid']
const COUNT = 4000, FIRST = 1001, FIELDS = ['id', 'customer', 'city', 'status', 'total']

const order = i => ({
  id: FIRST + i, customer: PEOPLE[(i * 7) % PEOPLE.length], city: CITIES[(i * 5) % CITIES.length],
  status: STATES[(i * 3) % STATES.length], total: ((i * 7919) % 250000) / 100,
})
let all = null

const answer = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const whole = (text, most) => (/^\d{1,9}$/.test(text) && Number(text) <= most ? Number(text) : null)

function list(asked) {
  const page = whole(asked.get('page') ?? '0', 1e9), size = whole(asked.get('size') ?? '10', 100)
  const sort = asked.get('sort') ?? '', down = asked.get('down') === 'true', search = (asked.get('search') ?? '').slice(0, 100).toLowerCase()
  if (page === null || !size) return answer(400, { why: 'page and size are whole numbers, and size at most 100.' })
  if (sort && !FIELDS.includes(sort)) return answer(400, { why: `There is no field ${sort}.` })
  all ??= Array.from({ length: COUNT }, (_, i) => order(i))
  const found = search ? all.filter(o => o.customer.toLowerCase().includes(search) || o.city.toLowerCase().includes(search)) : [...all]
  if (sort) found.sort((a, b) => (a[sort] === b[sort] ? a.id - b.id : (a[sort] < b[sort] ? -1 : 1) * (down ? -1 : 1)))
  return answer(200, { rows: found.slice(page * size, (page + 1) * size), total: found.length })
}

async function save(id, request) {
  if (id === null || id < FIRST || id >= FIRST + COUNT) return answer(404, { why: 'There is no such order.' })
  if (Number(request.headers.get('content-length') ?? 0) > 4096) return answer(413, { why: 'That is too much for an order.' })
  const o = await request.json().catch(() => null)
  const text = s => typeof s === 'string' && s.trim() !== '' && s.length <= 80
  if (!o || !text(o.customer) || !text(o.city) || !STATES.includes(o.status) || !Number.isFinite(o.total) || o.total < 0)
    return answer(422, { why: 'An order needs a customer, a city, a status and a total.' })
  return answer(200, { id, customer: o.customer, city: o.city, status: o.status, total: o.total })
}

export async function onRequest({ request, params }) {
  const path = params.path ?? []
  if (request.method === 'GET' && !path.length) return list(new URL(request.url).searchParams)
  // Nothing is stored, so there is no news of it. `records serve` of examples/records sends it.
  if (request.method === 'GET' && path.length === 1 && path[0] === 'news') return new Response(null, { status: 204 })
  if (request.method === 'PUT' && path.length === 1) return save(whole(path[0], 1e9), request)
  return answer(path.length > 1 ? 404 : 405, { why: 'Only GET /api/orders and PUT /api/orders/<id>.' })
}
