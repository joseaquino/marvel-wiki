// Preloaded only for local standalone smoke tests.
const originalFetch = globalThis.fetch
const characters = [
  {
    id: 123,
    name: 'Fixture Character',
    comicIds: [456],
    stories: { items: [{ id: 700, name: 'Fixture Story' }] },
  },
  ...Array.from({ length: 19 }, (_, i) => ({ id: 200 + i, name: `Fixture Character ${i + 2}` })),
  { id: 219, name: 'Fixture Character Page Two', comicIds: [457] },
  { id: 124, name: 'Fixture Character Without Comics' },
]
const comics = [
  { id: 456, title: 'Fixture Comic', issueNumber: 1, format: 'comic' },
  { id: 457, title: 'Fixture Flashback', issueNumber: -1, format: 'digital comic' },
]

function startsWith(label, prefix) {
  return label.toLowerCase().startsWith((prefix ?? '').toLowerCase())
}

function matchesIds(ids, filter) {
  return filter === null || filter.split(',').every(id => ids.includes(Number(id)))
}

function page(results, params) {
  const offset = Number(params.get('offset'))
  const limit = Number(params.get('limit') ?? 20)
  return Response.json({ data: { results: results.slice(offset, offset + limit), total: results.length } })
}

globalThis.fetch = async (input, options) => {
  const url = new URL(typeof input === 'string' ? input : input.url ?? input.href)
  if (url.origin !== 'https://gateway.marvel.com') return originalFetch(input, options)

  if (url.pathname === '/v1/public/comics/503') {
    return new Response(null, { status: 503 })
  }

  const params = url.searchParams
  if (url.pathname === '/v1/public/characters') {
    const results = characters.filter(item =>
      startsWith(item.name, params.get('nameStartsWith')) &&
      matchesIds(item.comicIds ?? [], params.get('comics')) &&
      matchesIds(item.stories?.items.map(story => story.id) ?? [], params.get('stories')),
    ).sort((a, b) => a.name.localeCompare(b.name, 'en'))
    if (params.get('orderBy') === '-name') results.reverse()
    return page(results, params)
  }
  if (url.pathname === '/v1/public/comics') {
    const issueNumber = params.get('issueNumber')
    const format = params.get('format')
    const results = comics.filter(item =>
      startsWith(item.title, params.get('titleStartsWith')) &&
      (issueNumber === null || Number(issueNumber) === item.issueNumber) &&
      (format === null || format === item.format),
    ).sort((a, b) => a.issueNumber - b.issueNumber)
    if (params.get('orderBy') === '-issueNumber') results.reverse()
    return page(results, params)
  }

  const [, collection, id, related] = url.pathname.match(/^\/v1\/public\/(characters|comics)\/(\d+)(?:\/(characters|comics))?$/) ?? []
  const records = collection === 'characters' ? characters : comics
  const item = records.find(record => record.id === Number(id))
  if (!item) return new Response(null, { status: 404 })
  if (!related) return page([item], params)
  if (collection === 'characters' && related === 'comics') {
    return page(comics.filter(record => item.comicIds?.includes(record.id)), params)
  }
  if (collection === 'comics' && related === 'characters') {
    return page(characters.filter(record => record.comicIds?.includes(item.id)), params)
  }
  return new Response(null, { status: 404 })
}
