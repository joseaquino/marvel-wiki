// Preloaded only for local standalone smoke tests.
const originalFetch = globalThis.fetch
const character = { id: 123, name: 'Fixture Character' }
const comic = { id: 456, title: 'Fixture Comic', issueNumber: 1 }
const flashback = { id: 457, title: 'Fixture Flashback', issueNumber: -1 }
const characters = [
  character,
  ...Array.from({ length: 19 }, (_, i) => ({ id: 200 + i, name: `Fixture Character ${i + 2}` })),
  { id: 999, name: 'Fixture Character Page Two' },
]

globalThis.fetch = (input, options) => {
  const url = new URL(typeof input === 'string' ? input : input.url ?? input.href)
  if (url.origin !== 'https://gateway.marvel.com') return originalFetch(input, options)

  const routes = {
    '/v1/public/characters/123': [character],
    '/v1/public/characters/123/comics': [comic],
    '/v1/public/characters/124': [{ id: 124, name: 'Fixture Character Without Comics' }],
    '/v1/public/characters/124/comics': [],
    '/v1/public/comics/456': [comic],
    '/v1/public/comics/456/characters': [character],
  }

  if (url.pathname === '/v1/public/comics') {
    const number = url.searchParams.get('issueNumber')
    const results = [comic, flashback].filter(issue => number === null || number === String(issue.issueNumber))
    return Promise.resolve(Response.json({ data: { results, total: results.length } }))
  }

  if (url.pathname === '/v1/public/comics/503') {
    return Promise.resolve(new Response(null, { status: 503 }))
  }

  if (url.pathname === '/v1/public/characters') {
    const offset = Number(url.searchParams.get('offset'))
    const filter = url.searchParams.get('nameStartsWith') ?? ''
    const sorted = characters.filter(item => item.name.startsWith(filter))
    if (url.searchParams.get('orderBy') === '-name') sorted.reverse()
    return Promise.resolve(Response.json({ data: { results: sorted.slice(offset, offset + 20), total: sorted.length } }))
  }

  const results = routes[url.pathname]
  return Promise.resolve(results
    ? Response.json({ data: { results, total: results.length } })
    : new Response(null, { status: 404 }))
}
