import { createHash } from 'node:crypto'

const ENDPOINT = 'https://gateway.marvel.com/v1/public'
const PAGE_SIZE = 20
const TIMEOUT_MS = 5000
const COMIC_FORMATS = new Set([
  'comic', 'magazine', 'trade paperback', 'hardcover', 'digest',
  'graphic novel', 'digital comic', 'infinite comic',
])
const collections = {
  characters: {
    order: 'name',
    filters: { name: 'nameStartsWith', comic: 'comics', story: 'stories' },
    related: 'comics',
  },
  comics: {
    order: 'issueNumber',
    filters: { format: 'format', title: 'titleStartsWith', issueNumber: 'issueNumber' },
    related: 'characters',
  },
}

export class CatalogError extends Error {
  constructor(status) {
    super('Marvel catalog request failed')
    this.status = status
  }
}

async function request(path, params = {}) {
  const publicKey = process.env.MARVEL_PUBLIC_KEY
  const privateKey = process.env.MARVEL_PRIVATE_KEY
  if (!publicKey || !privateKey) throw new CatalogError(503)

  const ts = String(Date.now())
  const hash = createHash('md5').update(ts + privateKey + publicKey).digest('hex')
  const query = new URLSearchParams({ ...params, ts, apikey: publicKey, hash })

  try {
    const response = await fetch(`${ENDPOINT}/${path}?${query}`, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (response.status === 404) return null
    if (!response.ok) throw new CatalogError(503)

    const { data } = await response.json()
    if (!Array.isArray(data?.results) || !Number.isSafeInteger(data.total) || data.total < 0) {
      throw new CatalogError(503)
    }
    return data
  } catch {
    // Fetch errors may contain the signed URL.
    throw new CatalogError(503)
  }
}

function thumbnailUrl(thumbnail) {
  if (typeof thumbnail?.path !== 'string' || !/^(?:jpe?g|png|gif|webp)$/i.test(thumbnail.extension)) {
    return null
  }
  try {
    const url = new URL(thumbnail.path.replace(/^http:/i, 'https:'))
    if (!['https://i.annihil.us', 'https://cdn.marvel.com'].includes(url.origin) ||
        url.username || url.password || !/^\/[\w./%-]+$/.test(url.pathname)) {
      return null
    }
    return url.origin + url.pathname + '.' + thumbnail.extension
  } catch {
    return null
  }
}

function pickItem(collection, item) {
  const label = collection === 'characters' ? 'name' : 'title'
  if (!Number.isSafeInteger(item?.id) || item.id < 1 || typeof item[label] !== 'string') return null

  const stories = Array.isArray(item.stories?.items) ? item.stories.items : []
  return {
    id: item.id,
    [label]: item[label],
    thumbnail: thumbnailUrl(item.thumbnail),
    description: typeof item.description === 'string' ? item.description : '',
    stories: stories.map(story => story?.name).filter(name => typeof name === 'string'),
    ...(label === 'title' && { issueNumber: Number.isFinite(item.issueNumber) ? item.issueNumber : null }),
  }
}

export async function getCatalogList(collection, query, offset = '0') {
  if (typeof collection !== 'string' || !Object.hasOwn(collections, collection)) throw new CatalogError(404)
  const { order, filters } = collections[collection]
  const { sort, filterBy, searchQuery } = query
  if (typeof offset !== 'string' || !/^(?:0|[1-9]\d{0,6})$/.test(offset) ||
      Number(offset) > 1000000 || Number(offset) % PAGE_SIZE !== 0 ||
      (sort !== undefined && sort !== 'up' && sort !== 'down')) {
    throw new CatalogError(400)
  }

  const params = { limit: PAGE_SIZE, offset: Number(offset), orderBy: sort === 'up' ? '-' + order : order }
  if (filterBy !== undefined || searchQuery !== undefined) {
    if (typeof filterBy !== 'string' || !Object.hasOwn(filters, filterBy) ||
        typeof searchQuery !== 'string' || !searchQuery.trim() || searchQuery.length > 100) {
      throw new CatalogError(400)
    }

    let value = searchQuery.trim()
    if (filterBy === 'comic' || filterBy === 'story') {
      const ids = value.split(',').map(id => id.trim())
      if (ids.length > 10 || !ids.every(isCatalogId)) throw new CatalogError(400)
      value = ids.join(',')
    }
    if (filterBy === 'format') {
      value = value.toLowerCase()
      if (!COMIC_FORMATS.has(value)) throw new CatalogError(400)
    }
    if (filterBy === 'issueNumber' && !/^-?\d+(?:\.\d+)?$/.test(value)) {
      throw new CatalogError(400)
    }
    params[filters[filterBy]] = value
  }

  const data = await request(collection, params)
  if (!data) throw new CatalogError(503)
  return {
    cards: data.results.map(item => pickItem(collection, item)).filter(Boolean),
    total: Math.min(data.total, 1000000 + PAGE_SIZE),
    listKey: JSON.stringify(params),
  }
}

function isCatalogId(id) {
  return typeof id === 'string' && /^[1-9]\d{0,9}$/.test(id)
}

export async function getCatalogDetail(collection, id) {
  if (!isCatalogId(id)) return null

  const data = await request(`${collection}/${id}`)
  if (!data?.results.length) return null
  const item = pickItem(collection, data.results[0])
  if (!item) throw new CatalogError(503)

  return item
}

export async function getRelatedCatalogItems(collection, id) {
  if (typeof collection !== 'string' || !Object.hasOwn(collections, collection) || !isCatalogId(id)) {
    throw new CatalogError(404)
  }
  const { related } = collections[collection]
  const data = await request(`${collection}/${id}/${related}`, { limit: PAGE_SIZE })
  if (!data) throw new CatalogError(404)
  return data.results.map(record => pickItem(related, record)).filter(Boolean)
}

function catalogPageError(error, req, res) {
  if (!(error instanceof CatalogError)) throw error
  // The Pages Router needs a successful data response to render these props in place.
  if (!req.url?.startsWith('/_next/data/')) res.statusCode = error.status
  return { props: { error: error.status } }
}

export async function listPage(collection, { query, req, res }) {
  try {
    return { props: await getCatalogList(collection, query) }
  } catch (error) {
    return catalogPageError(error, req, res)
  }
}

export async function detailPage(collection, id, { req, res }) {
  try {
    const item = await getCatalogDetail(collection, id)
    return item ? { props: { item } } : { notFound: true }
  } catch (error) {
    return catalogPageError(error, req, res)
  }
}
