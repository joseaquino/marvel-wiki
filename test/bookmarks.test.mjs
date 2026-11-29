import assert from 'node:assert/strict'
import { test } from 'node:test'

test('loads existing saved bookmarks and persists a toggle', async t => {
  const old = { id: 123, name: 'Saved character' }
  const comic = { id: 456, title: 'Saved comic', thumbnail: null }
  let stored = JSON.stringify({
    characters: [old, { id: 42, name: { label: 'Invalid' } }],
    comics: [null, { id: 44, title: ['Invalid'] }, { ...comic, thumbnail: { path: 'old' } }],
  })
  t.mock.method(globalThis, 'fetch', () => assert.fail('bookmarks should stay local'))
  globalThis.window = {
    localStorage: {
      getItem: () => stored,
      setItem: (key, value) => {
        assert.equal(key, 'marvelWikiBookmarks')
        stored = value
      },
    },
  }
  t.after(() => delete globalThis.window)

  const { getBookmarks, toggleCharacterBookmark } = await import('../services/bookmarks.mjs')
  assert.deepEqual(getBookmarks(), { characters: [old], comics: [comic] })
  toggleCharacterBookmark(old)
  assert.deepEqual(JSON.parse(stored), { characters: [], comics: [comic] })
})

test('invalid saved data and blocked storage keep bookmarks usable', async t => {
  globalThis.window = {
    localStorage: {
      getItem: () => '{',
      setItem: () => { throw new Error('Storage unavailable') },
    },
  }
  t.after(() => delete globalThis.window)

  const { getBookmarks, toggleComicBookmark } = await import('../services/bookmarks.mjs?blocked')
  const comic = { id: 456, title: 'Saved comic' }
  assert.deepEqual(getBookmarks(), { characters: [], comics: [] })
  toggleComicBookmark(comic)
  assert.deepEqual(getBookmarks().comics, [comic])
})
