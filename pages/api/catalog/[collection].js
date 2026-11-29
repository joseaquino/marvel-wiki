import { CatalogError, getCatalogList } from '../../../services/marvelCatalog.mjs'

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).end()
  }
  const { collection, offset } = req.query
  // The listing pages already serve the first page.
  if (offset === undefined || offset === '0') return res.status(400).end()

  try {
    const { cards, total } = await getCatalogList(collection, req.query, offset)
    return res.status(200).json({ cards, total })
  } catch (error) {
    if (!(error instanceof CatalogError)) throw error
    return res.status(error.status).end()
  }
}
