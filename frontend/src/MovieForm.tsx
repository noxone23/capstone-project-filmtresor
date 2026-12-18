import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import useSWR, { useSWRConfig } from "swr";
import {
  createMovie,
  fetcher,
  getTmdbMovie,
  MOVIES_KEY,
  POSTER_URL,
  updateMovie,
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
  tmdb: Pick<Movie, "tmdbId" | "posterPath"> | null,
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

type Props = {
  // set when an existing movie is edited, then the form sends PUT instead of POST
  movie?: Movie;
  onSaved?: () => void;
  onCancel?: () => void;
};

export default function MovieForm({ movie, onSaved, onCancel }: Props) {
  const [title, setTitle] = useState(movie?.title ?? "");
  const [format, setFormat] = useState(movie?.format ?? "");
  const [packaging, setPackaging] = useState(movie?.packaging ?? "");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tmdb, setTmdb] = useState<TmdbMovie | null>(null);
  const [crew, setCrew] = useState<Crew>(movie?.crew ?? {});
  // the cast is one text with commas, extraFields turns it into a list when saving
  const [cast, setCast] = useState(movie?.cast?.join(", ") ?? "");
  const [year, setYear] = useState(movie?.releaseYear?.toString() ?? "");
  // the genres are one text with commas, like the cast
  const [genres, setGenres] = useState(movie?.genres?.join(", ") ?? "");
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
    !movie &&
    tmdb !== null &&
    movies?.some((item) => item.tmdbId === tmdb.tmdbId);
  // title and medium are required, the button stays locked and the hint shows until both are there
  const missing = !title.trim() || !format;
  // a click on a hit loads the details and fills the title, the rest is kept for saving
  const handleSelect = async (tmdbId: number) => {
    setError("");
    try {
      const hit = await getTmdbMovie(tmdbId);
      setTmdb(hit);
      // editing: only the TMDB id and the poster are taken over, the texts stay
      if (movie) return;
      setTitle(hit.title);
      setCrew(hit.crew);
      setCast(hit.cast.join(", "));
      setYear(hit.releaseYear ? String(hit.releaseYear) : "");
      setGenres(hit.genres.join(", "));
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
      if (movie) {
        // editing: PUT replaces the movie, then the list is reloaded and the modal switches back
        await updateMovie(movie.id, {
          status: movie.status,
          title,
          format,
          packaging,
          ...extraFields(
            tmdb
              ? {
                  tmdbId: tmdb.tmdbId,
                  posterPath: tmdb.posterPath ?? movie.posterPath,
                }
              : movie,
            { crew, cast, year, genres },
          ),
        });
        await mutate(MOVIES_KEY);
        onSaved?.();
        return;
      }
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

  // editing: the hint stands in the bar next to the buttons, adding: it stands under the form
  const hint = missing && !saving && !saved && (
    <p className="save-hint">Zum Speichern bitte Titel und Medium angeben.</p>
  );

  return (
    <>
      {!movie && <h2>Film hinzufügen</h2>}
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
        <div className="form-actions">
          {movie && hint}
          {movie && (
            <button type="button" onClick={onCancel}>
              Abbrechen
            </button>
          )}
          <button
            type="submit"
            className="save-button"
            disabled={saving || missing}
          >
            {saving ? "Speichert …" : "Speichern"}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {saved && <p role="status">Film gespeichert</p>}
        {!movie && hint}
      </form>
    </>
  );
}
