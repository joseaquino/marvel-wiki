import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { getCatalogList, getCatalogDetail, getRelatedCatalogItems, detailPage, listPage } from '../services/marvelCatalog.mjs'

function mockGateway(t, handler) {
  const credentials = {
    MARVEL_PUBLIC_KEY: 'fixture-public',
    MARVEL_PRIVATE_KEY: 'fixture-private',
  }
  for (const [key, value] of Object.entries(credentials)) {
    const original = process.env[key]
    process.env[key] = value
    t.after(() => {
      if (original === undefined) delete process.env[key]
      else process.env[key] = original
    })
  }
  return t.mock.method(globalThis, 'fetch', handler)
}

const fixtureCharacter = {
  id: 123,
  name: 'Fixture Character',
  thumbnail: { path: 'http://i.annihil.us/u/prod/example', extension: 'jpg' },
}
const result = (...results) => Response.json({ data: { results, total: results.length } })

test('list requests encode filters and sign the fixed Marvel endpoint', async t => {
  const fetch = mockGateway(t, async () => result(fixtureCharacter))
  const searchQuery = 'Cloak & Dagger #1'
  const { cards, total } = await getCatalogList(
    'characters', { sort: 'up', filterBy: 'name', searchQuery }, '20',
  )

  const [address, options] = fetch.mock.calls[0].arguments
  const url = new URL(address)
  const params = url.searchParams
  assert.equal(url.origin + url.pathname, 'https://gateway.marvel.com/v1/public/characters')
  assert.equal(params.get('nameStartsWith'), searchQuery)
  assert.equal(params.get('orderBy'), '-name')
  assert.equal(params.get('offset'), '20')
  assert.equal(params.get('limit'), '20')
  assert.equal(params.get('apikey'), 'fixture-public')
  assert.equal(params.get('hash'), createHash('md5').update(params.get('ts') + 'fixture-privatefixture-public').digest('hex'))
  assert.equal(options.redirect, 'error')
  assert.equal(options.cache, 'no-store')
  assert.ok(options.signal instanceof AbortSignal)
  assert.deepEqual(cards, [{
    id: 123, name: 'Fixture Character', description: '', stories: [],
    thumbnail: 'https://i.annihil.us/u/prod/example.jpg',
  }])
  assert.equal(total, 1)
})

test('invalid catalog input and invalid detail IDs never call Marvel', async t => {
  const fetch = mockGateway(t, async () => result())
  await assert.rejects(getCatalogList('comics', { sort: ['up', 'down'] }), { status: 400 })
  await assert.rejects(getCatalogList('comics', { filterBy: 'name', searchQuery: 'Spider' }), { status: 400 })
  await assert.rejects(getCatalogList('characters', { filterBy: 'comic', searchQuery: 'Spider' }), { status: 400 })
  await assert.rejects(getCatalogList('characters', { filterBy: 'story', searchQuery: '1,2,3,4,5,6,7,8,9,10,11' }), { status: 400 })
  await assert.rejects(getCatalogList('comics', { filterBy: 'format', searchQuery: 'Audio book' }), { status: 400 })
  await assert.rejects(getCatalogList('comics', {}, '25'), { status: 400 })
  await assert.rejects(getCatalogList('characters', {}, '1000020'), { status: 400 })
  assert.equal(await getCatalogDetail('characters', 'unknown'), null)
  await assert.rejects(getRelatedCatalogItems('characters', 'unknown'), { status: 404 })
  await assert.rejects(getRelatedCatalogItems('unknown', '123'), { status: 404 })
  assert.equal(fetch.mock.callCount(), 0)
})

test('normalizes ID separators and formats before calling Marvel', async t => {
  const fetch = mockGateway(t, async () => result())
  await getCatalogList('characters', { filterBy: 'comic', searchQuery: ' 123 , 456 ' })
  await getCatalogList('comics', { filterBy: 'format', searchQuery: ' Graphic Novel ' })
  assert.equal(new URL(fetch.mock.calls[0].arguments[0]).searchParams.get('comics'), '123,456')
  assert.equal(new URL(fetch.mock.calls[1].arguments[0]).searchParams.get('format'), 'graphic novel')
})

test('detail renders from one request and related failures are independent', async t => {
  const fetch = mockGateway(t, async url => {
    if (new URL(url).pathname.endsWith('/999')) return new Response(null, { status: 404 })
    if (new URL(url).pathname.endsWith('/comics')) return new Response(null, { status: 429 })
    return result({ ...fixtureCharacter, thumbnail: { path: 'https://example.com/image', extension: 'jpg' } })
  })
  assert.deepEqual(await detailPage('characters', '999', {}), { notFound: true })
  const { props } = await detailPage('characters', '123', {})
  assert.equal(props.item.thumbnail, null)
  assert.equal(props.item.id, 123)
  assert.equal(fetch.mock.callCount(), 2)
  await assert.rejects(getRelatedCatalogItems('characters', '123'), { status: 503 })
  assert.equal(fetch.mock.callCount(), 3)
})

test('gateway errors and malformed payloads become a sanitized 503', async t => {
  const fetch = mockGateway(t, async () => { throw new Error('untrusted upstream details') })
  await assert.rejects(getCatalogList('comics', {}), {
    message: 'Marvel catalog request failed', status: 503,
  })
  fetch.mock.mockImplementation(async () => Response.json({ error: 'untrusted upstream details' }))
  const res = {}
  assert.deepEqual(await listPage('comics', { query: {}, req: { url: '/comics' }, res }), { props: { error: 503 } })
  assert.equal(res.statusCode, 503)
})

test('missing runtime credentials return 503 before contacting Marvel', async t => {
  const fetch = mockGateway(t, async () => result())
  delete process.env.MARVEL_PRIVATE_KEY
  await assert.rejects(getCatalogList('characters', {}), { status: 503 })
  assert.equal(fetch.mock.callCount(), 0)
})
