import Head from 'next/head'
import { useEffect, useState } from 'react'

import ItemDetailNav from '../../components/itemDetailNav'
import CharacterCard from '../../components/characterCard'
import { detailPage } from '../../services/marvelCatalog.mjs'
import CatalogError from '../../components/CatalogError'
import RelatedCatalog from '../../components/RelatedCatalog'
import { toggleComicBookmark, isComicBookmarked } from '../../services/bookmarks.mjs'

const ComicDetails = ({ comic }) => {
	const [isBookmarked, setIsBookmarked] = useState(false)

	useEffect(() => {
		setIsBookmarked(isComicBookmarked(comic.id))
	}, [comic.id])

	const toggleBookmark = () => {
		toggleComicBookmark(comic)
		const bookmarked = isComicBookmarked(comic.id)
		setIsBookmarked(bookmarked)
		return bookmarked
	}

	return (
		<>
			<Head><title>{comic.title}</title></Head>
			<div className="main-container detail-page" role="main">
				<ItemDetailNav
					backUrl="/comics"
					onBookmark={toggleBookmark}
					text="Back to Comics"
					width="215px"
					isBookmarked={isBookmarked}
					bookmarkLabel={`Add comic ${comic.title} to the bookmarks`}
				/>
				<div className="detail-contents">
					<div className="detail-image comic-ratio">
						<span style={{ backgroundImage: comic.thumbnail ? `url(${comic.thumbnail})` : undefined }}/>
					</div>
					<div className="detail-info">
						<h1>{ comic.title }</h1>
						{ 
							comic.description === ''
								? <span className="no-value">No description available for this comic book.</span>
								: <p>{ comic.description }</p>
						}
						<div className="detail-divider" />
						<h2>Characters</h2>
						<RelatedCatalog
							collection="comics"
							id={comic.id}
							label="characters"
							emptyMessage="There are no characters listed for this comic book."
							Card={CharacterCard}
						/>
						<div className="detail-divider" />
						<h2>Stories</h2>
						{
							comic.stories.length === 0
								? <span className="no-value">There are no stories associated with this comic book</span>
								: <ul>
									{ comic.stories.map((story, idx) => <li key={idx}><a>{ story }</a></li>) }
								</ul>
						}
					</div>
				</div>
			</div>
		</>
	)
}

export function getServerSideProps({ params, req, res }) {
	return detailPage('comics', params.comicID, { req, res })
}

export default function ComicDetailPage({ item, error }) {
	return error ? <CatalogError status={error} /> : (
		<ComicDetails key={item.id} comic={item} />
	)
}
