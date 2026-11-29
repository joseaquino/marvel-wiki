import { useEffect, useState } from 'react'

export default function RelatedCatalog({ collection, id, label, emptyMessage, Card }) {
  const [items, setItems] = useState(undefined)

  useEffect(() => {
    const controller = new AbortController()
    fetch(`/api/catalog/${collection}/${id}/related`, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Related catalog request failed')
        return response.json()
      })
      .then(setItems)
      .catch(() => {
        if (!controller.signal.aborted) setItems(null)
      })
    return () => controller.abort()
  }, [collection, id])

  if (items === undefined) return <p role="status">Loading related {label}…</p>
  if (items === null) return <p role="status">Related {label} are temporarily unavailable.</p>
  if (items.length === 0) return <span className="no-value">{emptyMessage}</span>
  return (
    <div className="detail-characters">
      {items.map((item, index) => <Card key={`${item.id}-${index}`} {...item} />)}
    </div>
  )
}
