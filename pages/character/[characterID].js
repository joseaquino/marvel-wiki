import Head from "next/head";
import { useEffect, useState } from "react";

import ItemDetailNav from "../../components/itemDetailNav";
import ComicCard from "../../components/comicCard";
import { detailPage } from "../../services/marvelCatalog.mjs";
import CatalogError from "../../components/CatalogError";
import {
  isCharacterBookmarked,
  toggleCharacterBookmark,
} from "../../services/bookmarks.mjs";

const CharacterDetails = ({ character, comics }) => {
  const [isBookmarked, setIsBookmarked] = useState(false);

  useEffect(() => {
    setIsBookmarked(isCharacterBookmarked(character.id));
  }, [character.id]);

  const toggleBookmark = () => {
    toggleCharacterBookmark(character);
    const bookmarked = isCharacterBookmarked(character.id);
    setIsBookmarked(bookmarked);
    return bookmarked;
  };

  return (
    <>
      <Head><title>{character.name}</title></Head>
      <div className="main-container detail-page" role="main">
        <ItemDetailNav
          backUrl="/"
          onBookmark={toggleBookmark}
          text="Back to Characters"
          width="250px"
          isBookmarked={isBookmarked}
          bookmarkLabel={`Add character ${character.name} to the bookmarks`}
        />
        <div className="detail-contents">
          <div className="detail-image character-ratio">
            <span style={{ backgroundImage: character.thumbnail ? `url(${character.thumbnail})` : undefined }} />
          </div>
          <div className="detail-info">
            <h1>{character.name}</h1>
            {character.description === "" ? (
              <span className="no-value">
                No description available for this character.
              </span>
            ) : (
              <p>{character.description}</p>
            )}
            <div className="detail-divider" />
            <h2>Comics</h2>
            {comics === null ? (
              <p>Related comics are temporarily unavailable.</p>
            ) : comics.length === 0 ? (
              <span className="no-value">
                There are no comics listed for this character.
              </span>
            ) : (
              <div className="detail-characters">
                {comics.map((comic, idx) => (
                  <ComicCard key={idx} {...comic} />
                ))}
              </div>
            )}
            <div className="detail-divider" />
            <h2>Stories</h2>
            {character.stories.length === 0 ? (
              <span className="no-value">
                There are no stories associated with this character.
              </span>
            ) : (
              <ul>
                {character.stories.map((story, idx) => (
                  <li key={idx}>
                    <a>{story}</a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export function getServerSideProps({ params, res }) {
  return detailPage("characters", params.characterID, res);
}

export default function CharacterDetailPage({ item, related, error }) {
  return error ? <CatalogError status={error} /> : (
    <CharacterDetails key={item.id} character={item} comics={related} />
  );
}
