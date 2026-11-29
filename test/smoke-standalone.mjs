import assert from 'node:assert/strict'

const base = process.argv[2] ?? 'http://127.0.0.1:43127'
async function check(path, status, content, method = 'GET') {
  const response = await fetch(new URL(path, base), { method })
  assert.equal(response.status, status, path)
  const body = await response.text()
  if (content) assert.match(body, content, path)
  assert.doesNotMatch(body, /fixture-private|fixture-public/, path)
  console.log(`${method} ${path} → ${status}`)
  return { body, headers: response.headers }
}

const { body, headers } = await check('/', 200, /Fixture Character/)
assert.equal(headers.get('x-powered-by'), null)
assert.equal(headers.get('x-content-type-options'), 'nosniff')
assert.match(headers.get('content-security-policy'), /script-src 'self';/)
for (const [, attributes, content] of body.matchAll(/<script([^>]*)>(.*?)<\/script>/gs)) {
  if (content.trim()) assert.match(attributes, /type="application\/json"/, 'No executable inline scripts')
}

await check('/comics', 200, /Fixture Comic/)
await check('/bookmarks', 200, /Bookmarked comics and characters/)
const character = await check('/character/123', 200, /Fixture Character/)
const comic = await check('/comic/456', 200, /Fixture Comic/)
assert.doesNotMatch(character.body, /Fixture Comic/)
assert.doesNotMatch(comic.body, /Fixture Character/)
await check('/api/catalog/characters/123/related', 200, /Fixture Comic/)
await check('/api/catalog/characters/124/related', 200, /^\[\]$/)
await check('/api/catalog/characters/999/related', 404)
await check('/api/catalog/comics/456/related', 200, /Fixture Character/)
await check('/api/catalog/characters/unknown/related', 404)
await check('/api/catalog/characters/123/related', 405, undefined, 'POST')
await check('/character/999', 404)
await check('/comic/unknown', 404)
await check('/character/219', 200, /Fixture Character Page Two/)
await check('/comic/457', 200, /Fixture Flashback/)
await check('/api/catalog/characters?offset=25', 400)
await check('/api/catalog/characters?offset=20', 405, undefined, 'POST')
await check('/?sort=up&sort=down', 400, /Check your catalog filters/)
await check('/comic/503', 503, /The Marvel catalog is temporarily unavailable/)

const { buildId } = JSON.parse(body.match(/<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/s)[1])
const dataPath = `/_next/data/${buildId}`
for (const [requestPath, ids, total] of [
  ['/api/catalog/characters?offset=20', [219, 124], 22],
  ['/api/catalog/characters?offset=20&sort=up', [208, 123], 22],
  [`${dataPath}/index.json?filterBy=name&searchQuery=fixture+character+2`, [200, 218], 2],
  [`${dataPath}/index.json?filterBy=comic&searchQuery=457`, [219], 1],
  [`${dataPath}/index.json?filterBy=story&searchQuery=700`, [123], 1],
  [`${dataPath}/comics.json?filterBy=title&searchQuery=fixture+fla`, [457], 1],
  [`${dataPath}/comics.json?filterBy=format&searchQuery=digital+comic`, [457], 1],
  [`${dataPath}/comics.json?filterBy=issueNumber&searchQuery=-1`, [457], 1],
  [`${dataPath}/comics.json`, [457, 456], 2],
  [`${dataPath}/comics.json?sort=up`, [456, 457], 2],
]) {
  const { body: payload } = await check(requestPath, 200)
  const data = JSON.parse(payload)
  const page = data.pageProps ?? data
  assert.equal(page.total, total, requestPath)
  assert.deepEqual(page.cards.map(card => card.id), ids, requestPath)
}
for (const [path, status] of [['index.json?sort=up&sort=down', 400], ['comic/503.json', 503]]) {
  const { body: payload } = await check(`${dataPath}/${path}`, 200)
  assert.equal(JSON.parse(payload).pageProps.error, status)
}
await check('/favicon.ico', 200)
await check('/manifest.json', 200, /Marvel/)
await check('/marvel-wiki-icon-192.png', 200)
const assets = [...new Set([...body.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map(([, url]) => url))]
assert.ok(assets.some(url => url.endsWith('.js')) && assets.some(url => url.endsWith('.css')))
for (const asset of assets) await check(asset, 200)
