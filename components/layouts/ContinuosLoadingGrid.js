import { useRef, useState } from "react";
import { useRouter } from "next/router";
import LoadMoreBtn from "../buttons/loadMoreBtn";

const PAGE_SIZE = 20;

export default function ContinuousLoadingGrid({ cards, total, collection, cardItemRender: CardItem }) {
  const { query } = useRouter();
  const nextOffset = useRef(PAGE_SIZE);
  const [items, setItems] = useState(cards);
  const [remaining, setRemaining] = useState(total > PAGE_SIZE);

  const loadMore = async () => {
    const params = new URLSearchParams({ offset: nextOffset.current });
    for (const name of ["sort", "filterBy", "searchQuery"]) {
      if (typeof query[name] === "string") params.set(name, query[name]);
    }
    const response = await fetch(`/api/catalog/${collection}?${params}`);
    if (!response.ok) throw new Error("Catalog request failed");

    const { cards: nextItems, total: nextTotal } = await response.json();
    nextOffset.current += PAGE_SIZE;
    setItems(current => current.concat(nextItems));
    setRemaining(nextOffset.current < nextTotal);
  };

  return (
    <div className="main-container" role="main">
      <div className="info-cards">
        {items.map((card, index) => <CardItem key={`${card.id}-${index}`} {...card} />)}
      </div>
      {remaining ? <LoadMoreBtn loaderFunc={loadMore} /> : null}
    </div>
  );
}
