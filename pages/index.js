import Head from 'next/head'

import { listPage } from '../services/marvelCatalog.mjs'
import CatalogError from '../components/CatalogError'
import CharacterCard from '../components/characterCard'
import ContinuousLoadingGrid from '../components/layouts/ContinuosLoadingGrid'

export default function CharactersPage({ cards, total, listKey, error }) {
  return (
    <>
      <Head><title>List of Marvel Characters</title></Head>
      {error ? <CatalogError status={error} /> : (
        <ContinuousLoadingGrid key={listKey} cards={cards} total={total} collection="characters" cardItemRender={CharacterCard} />
      )}
    </>
  )
}

export const getServerSideProps = context => listPage('characters', context)
