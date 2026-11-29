const STORAGE_KEY = 'marvelWikiBookmarks'

const CHARACTERS_KEY = 'characters'
const COMIC_KEY = 'comics'

let _loaded = false

let _bookmarks = {
	comics: [],
	characters: []
}

export const getBookmarks = () => {
	if (typeof window !== 'undefined' && !_loaded) {
		_loaded = true
		try {
			const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY))
			for (const type of [CHARACTERS_KEY, COMIC_KEY]) {
				if (Array.isArray(stored?.[type])) {
					const label = type === CHARACTERS_KEY ? 'name' : 'title'
					_bookmarks[type] = stored[type]
						.filter(item => Number.isSafeInteger(item?.id) && item.id > 0 && typeof item[label] === 'string')
						.map(item => item.thumbnail == null || typeof item.thumbnail === 'string'
							? item
							: { ...item, thumbnail: null })
				}
			}
		} catch {
			// Browsers may block storage or contain invalid data.
		}
	}

	return _bookmarks
}

const isBookmarked = type => id => {
	const bookmarks = getBookmarks()

	return (
		bookmarks[type]
		? bookmarks[type].reduce(
			(hasMatchFound, bookmark) =>
				hasMatchFound || bookmark.id === id,
			false
		)
		: false
	)
}

const addToBookmarks = type => value => {
	if (!isBookmarked(type)(value.id)) {
		let bookmarks = getBookmarks()
		saveBookmarks({
			...bookmarks,
			[type]: bookmarks[type].concat(value)
		})
	}
}


const removeABookmark = type => id => {
	const bookmarks = getBookmarks()
	saveBookmarks({
		...bookmarks,
		[type]: bookmarks[type].filter(mark => mark.id !== id)
	})
}

const toggleBookmark = type => value => {
	if (isBookmarked(type)(value.id)) {
		removeABookmark(type)(value.id)
	} else {
		addToBookmarks(type)(value)
	}
}

const saveBookmarks = bookmarks => {
	if (typeof window !== 'undefined') {
		try {
			window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks))
		} catch {
			// Keep bookmarks available for this session if storage is full or blocked.
		}
	}
	_bookmarks = bookmarks
}

export const isComicBookmarked = isBookmarked(COMIC_KEY)

export const addComicToBookmarks = addToBookmarks(COMIC_KEY)

export const removeComicBookmark = removeABookmark(COMIC_KEY)

export const toggleComicBookmark = toggleBookmark(COMIC_KEY)

export const isCharacterBookmarked = isBookmarked(CHARACTERS_KEY)

export const addCharacterToBookmarks = addToBookmarks(CHARACTERS_KEY)

export const removeCharacterBookmark = removeABookmark(CHARACTERS_KEY)

export const toggleCharacterBookmark = toggleBookmark(CHARACTERS_KEY)

export const removeMarkedBookmarks = bookmarks => {
	const comics = bookmarks.comics.filter(bookmark => bookmark.markedForRemoval)
	const characters = bookmarks.characters.filter(character => character.markedForRemoval)

	comics.map(comic => comic.id).map(removeABookmark(COMIC_KEY))
	characters.map(character => character.id).map(removeABookmark(CHARACTERS_KEY))
}
