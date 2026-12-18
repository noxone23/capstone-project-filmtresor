import { useEffect, useState, type Ref } from "react";
import { POSTER_URL, searchTmdb, type TmdbHit } from "./api";
import Icon from "./icons";

type Props = {
  onSelect: (tmdbId: number) => void;
  inputRef?: Ref<HTMLInputElement>;
};

export default function MovieSearch({ onSelect, inputRef }: Props) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<TmdbHit[]>([]);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  // the hit is handed over, the field is emptied, and with it the list of hits is gone
  const handleClick = (tmdbId: number) => {
    setQuery("");
    onSelect(tmdbId);
  };

  // debounce: every keystroke restarts the 400 ms timer, only the last one sends a request
  useEffect(() => {
    const text = query.trim();
    if (!text) {
      setHits([]);
      setNotFound(false);
      setError("");
      return;
    }
    // an answer of an old search must not overwrite the newer one
    let outdated = false;
    const timer = setTimeout(() => {
      searchTmdb(text)
        .then((found) => {
          if (outdated) return;
          setHits(found);
          setNotFound(found.length === 0);
          setError("");
        })
        .catch((err: Error) => {
          if (outdated) return;
          setHits([]);
          setNotFound(false);
          setError(err.message);
        });
    }, 400);
    return () => {
      outdated = true;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="movie-search">
      <label>
        Film bei TMDB suchen
        <span className="search-input">
          <Icon name="search" />
          <input
            type="search"
            ref={inputRef}
            value={query}
            placeholder="z. B. Alien"
            maxLength={100}
            onChange={(e) => setQuery(e.target.value)}
          />
        </span>
      </label>
      {notFound && (
        <p role="status" className="hint">
          Nichts gefunden? Titel unten von Hand eintragen.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <ul>
        {/* only the first five hits, so the form below does not move far down */}
        {hits.slice(0, 5).map((hit) => (
          <li key={hit.tmdbId}>
            <button type="button" onClick={() => handleClick(hit.tmdbId)}>
              {hit.posterPath && (
                <img src={`${POSTER_URL}${hit.posterPath}`} alt="" />
              )}
              {hit.title}
              {hit.releaseYear ? ` (${hit.releaseYear})` : ""}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
