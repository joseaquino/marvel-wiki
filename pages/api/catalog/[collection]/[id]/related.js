import { CatalogError, getRelatedCatalogItems } from '../../../../../services/marvelCatalog.mjs'

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).end()
  }

  try {
    const { collection, id } = req.query
    return res.status(200).json(await getRelatedCatalogItems(collection, id))
  } catch (error) {
    if (!(error instanceof CatalogError)) throw error
    return res.status(error.status).end()
  }
}
