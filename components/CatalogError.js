export default function CatalogError({ status }) {
  return (
    <main className="main-container">
      <p role="alert" className="catalog-alert">
        {status === 400 ? 'Check your catalog filters and try again.' : 'The Marvel catalog is temporarily unavailable.'}
      </p>
    </main>
  )
}
