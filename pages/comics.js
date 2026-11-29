import Head from 'next/head'

import { listPage } from '../services/marvelCatalog.mjs'
import CatalogError from '../components/CatalogError'
import ComicCard from '../components/comicCard'
import ContinuousLoadingGrid from '../components/layouts/ContinuosLoadingGrid'

export default function ComicsPage({ cards, total, listKey, error }) {
  return (
    <>
      <Head><title>List of Marvel Comics</title></Head>
      {error ? <CatalogError status={error} /> : (
        <ContinuousLoadingGrid key={listKey} cards={cards} total={total} collection="comics" cardItemRender={ComicCard} />
      )}
    </>
  )
}

export const getServerSideProps = context => listPage('comics', context)
