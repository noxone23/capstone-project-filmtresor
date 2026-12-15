import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import useSWR, { useSWRConfig } from "swr";
import {
  createMovie,
  fetcher,
  getTmdbMovie,
  MOVIES_KEY,
  POSTER_URL,
  type Movie,
  type Crew,
  type TmdbMovie,
} from "./api";
import CrewFields from "./CrewFields";
import MovieSearch from "./MovieSearch";

// the TMDB data of the chosen hit, not editable (that comes with ticket 12)
function TmdbSummary({ movie }: { movie: TmdbMovie }) {
  return (
    <div>
      {movie.posterPath && (
        <img
          src={`${POSTER_URL}${movie.posterPath}`}
          alt={`Poster von ${movie.title}`}
        />
      )}
    </div>
  );
}

// only filled crew texts are sent, an untouched form sends no crew at all
function filledCrew(crew: Crew): Crew {
  return Object.fromEntries(
    Object.entries(crew).filter(([, text]) => text?.trim()),
  );
}

// "A, B" becomes ["A", "B"], empty names are dropped
function listFromText(text: string): string[] {
  return text
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
}

// what the person can change besides title, medium and packaging, all of it as text
type Details = { crew: Crew; cast: string; year: string; genres: string };

// everything the form sends besides title, medium and packaging
function extraFields(
  tmdb: TmdbMovie | null,
  { crew, cast, year, genres }: Details,
) {
  const crewTexts = filledCrew(crew);
  const castNames = listFromText(cast);
  const genreNames = listFromText(genres);
  return {
    ...(tmdb && { tmdbId: tmdb.tmdbId, posterPath: tmdb.posterPath }),
    ...(year.trim() !== "" && { releaseYear: Number(year) }),
    ...(genreNames.length > 0 && { genres: genreNames }),
    ...(Object.keys(crewTexts).length > 0 && { crew: crewTexts }),
    ...(castNames.length > 0 && { cast: castNames }),
  };
}

export default function MovieForm() {
  const [title, setTitle] = useState("");
  const [format, setFormat] = useState("");
  const [packaging, setPackaging] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tmdb, setTmdb] = useState<TmdbMovie | null>(null);
  const [crew, setCrew] = useState<Crew>({});
  // the cast is one text with commas, extraFields turns it into a list when saving
  const [cast, setCast] = useState("");
  const [year, setYear] = useState("");
  // the genres are one text with commas, like the cast
  const [genres, setGenres] = useState("");
  // the search field belongs to MovieSearch, the form only needs it to put the focus back after saving
  const searchRef = useRef<HTMLInputElement>(null);
  const { mutate } = useSWRConfig();
  // same key as the list, so there is only one request and one cache
  const { data: movies } = useSWR<Movie[]>(MOVIES_KEY, fetcher);
  // the success message goes away by itself, the cleanup stops the timer if the form is left earlier
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 3000);
    return () => clearTimeout(timer);
  }, [saved]);
  // without the check for tmdb, movies that have no tmdbId would count as equal to "no movie chosen"
  const isDuplicate =
    tmdb !== null && movies?.some((movie) => movie.tmdbId === tmdb.tmdbId);
  // title and medium are required, the button stays locked and the hint shows until both are there
  const missing = !title.trim() || !format;
  // a click on a hit loads the details and fills the title, the rest is kept for saving
  const handleSelect = async (tmdbId: number) => {
    setError("");
    try {
      const movie = await getTmdbMovie(tmdbId);
      setTmdb(movie);
      setTitle(movie.title);
      setCrew(movie.crew);
      setCast(movie.cast.join(", "));
      setYear(movie.releaseYear ? String(movie.releaseYear) : "");
      setGenres(movie.genres.join(", "));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler.");
    }
  };

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSaved(false);
    setSaving(true);
    try {
      await createMovie({
        status: "collection",
        title,
        format,
        packaging,
        ...extraFields(tmdb, { crew, cast, year, genres }),
      });
      setTitle("");
      setCrew({});
      setCast("");
      setYear("");
      setGenres("");
      setFormat("");
      setPackaging("");
      setTmdb(null);
      setSaved(true);
      searchRef.current?.focus();
      await mutate(MOVIES_KEY);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <h2>Film hinzufügen</h2>
      <MovieSearch onSelect={handleSelect} inputRef={searchRef} />
      <form onSubmit={handleSubmit}>
        {tmdb && <TmdbSummary movie={tmdb} />}
        {isDuplicate && (
          <p role="status">Dieser Film ist schon in deiner Sammlung.</p>
        )}
        <div className="form-grid">
          <p>
            <label>
              <span className="required">Titel</span>{" "}
              <input
                value={title}
                placeholder="Batman"
                aria-required="true"
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
          </p>
          <p>
            <label>
              Jahr{" "}
              <input
                type="number"
                placeholder="1989"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </label>
          </p>
          <p>
            <label>
              Genre{" "}
              <input
                value={genres}
                placeholder="Action, Thriller"
                onChange={(e) => setGenres(e.target.value)}
              />
            </label>
          </p>
          <p>
            <label>
              <span className="required">Medium</span>{" "}
              <select
                aria-required="true"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
              >
                <option value="">Bitte wählen</option>
                <option value="dvd">DVD</option>
                <option value="bluray">Blu-ray</option>
                <option value="uhd">4K Ultra HD</option>
                <option value="vhs">VHS</option>
                <option value="digital">Digital</option>
                <option value="other">Anderes</option>
              </select>
            </label>
          </p>
          <p>
            <label>
              Verpackung (Edition){" "}
              <select
                value={packaging}
                onChange={(e) => setPackaging(e.target.value)}
              >
                <option value="">keine Angabe</option>
                <option value="standard">Standard</option>
                <option value="steelbook">Steelbook</option>
                <option value="mediabook">Mediabook</option>
                <option value="slipcase">Schuber</option>
                <option value="collectors">Collector's Edition</option>
                <option value="other">Andere</option>
              </select>
            </label>
          </p>
        </div>
        <CrewFields
          crew={crew}
          cast={cast}
          onCrewChange={(key, value) =>
            setCrew((old) => ({ ...old, [key]: value }))
          }
          onCastChange={setCast}
        />
        <button
          type="submit"
          className="save-button"
          disabled={saving || missing}
        >
          {saving ? "Speichert …" : "Speichern"}
        </button>
        {error && <p role="alert">{error}</p>}
        {saved && <p role="status">Film gespeichert</p>}
        {missing && !saving && !saved && (
          <p className="save-hint">
            Zum Speichern bitte Titel und Medium angeben.
          </p>
        )}
      </form>
    </>
  );
}
