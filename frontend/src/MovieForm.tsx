import { useState, type SyntheticEvent } from "react";
import useSWR, { useSWRConfig } from "swr";
import {
  createMovie,
  fetchMovies,
  getTmdbMovie,
  MOVIES_KEY,
  POSTER_URL,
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
      <p>
        {movie.releaseYear} · {movie.genres.join(", ")}
      </p>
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
function castNames(text: string): string[] {
  return text
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
}

// everything the form sends besides title, medium, packaging and edition
function extraFields(tmdb: TmdbMovie | null, crew: Crew, castText: string) {
  const crewTexts = filledCrew(crew);
  const names = castNames(castText);
  return {
    ...(tmdb && {
      tmdbId: tmdb.tmdbId,
      releaseYear: tmdb.releaseYear,
      posterPath: tmdb.posterPath,
      genres: tmdb.genres,
    }),
    ...(Object.keys(crewTexts).length > 0 && { crew: crewTexts }),
    ...(names.length > 0 && { cast: names }),
  };
}

export default function MovieForm() {
  const [title, setTitle] = useState("");
  const [format, setFormat] = useState("");
  const [packaging, setPackaging] = useState("");
  const [edition, setEdition] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tmdb, setTmdb] = useState<TmdbMovie | null>(null);
  const [crew, setCrew] = useState<Crew>({});
  // the cast is one text with commas, extraFields turns it into a list when saving
  const [cast, setCast] = useState("");
  const { mutate } = useSWRConfig();
  // same key as the list, so there is only one request and one cache
  const { data: movies } = useSWR(MOVIES_KEY, fetchMovies);
  // without the check for tmdb, movies that have no tmdbId would count as equal to "no movie chosen"
  const isDuplicate =
    tmdb !== null && movies?.some((movie) => movie.tmdbId === tmdb.tmdbId);
  // a click on a hit loads the details and fills the title, the rest is kept for saving
  const handleSelect = async (tmdbId: number) => {
    setError("");
    try {
      const movie = await getTmdbMovie(tmdbId);
      setTmdb(movie);
      setTitle(movie.title);
      setCrew(movie.crew);
      setCast(movie.cast.join(", "));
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
        edition,
        ...extraFields(tmdb, crew, cast),
      });
      setTitle("");
      setCrew({});
      setCast("");
      setFormat("");
      setPackaging("");
      setEdition("");
      setTmdb(null);
      setSaved(true);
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
      <MovieSearch onSelect={handleSelect} />
      <form onSubmit={handleSubmit}>
        {tmdb && <TmdbSummary movie={tmdb} />}
        <CrewFields
          crew={crew}
          cast={cast}
          onCrewChange={(key, value) =>
            setCrew((old) => ({ ...old, [key]: value }))
          }
          onCastChange={setCast}
        />
        {isDuplicate && (
          <p role="status">Dieser Film ist schon in deiner Sammlung.</p>
        )}
        <p>
          <label>
            Titel{" "}
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
        </p>
        <p>
          <label>
            Medium{" "}
            <select value={format} onChange={(e) => setFormat(e.target.value)}>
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
            Verpackung{" "}
            <select
              value={packaging}
              onChange={(e) => setPackaging(e.target.value)}
            >
              <option value="">keine Angabe</option>
              <option value="standard">Standard</option>
              <option value="steelbook">Steelbook</option>
              <option value="mediabook">Mediabook</option>
              <option value="slipcase">Schuber</option>
              <option value="other">Andere</option>
            </select>
          </label>
        </p>
        <p>
          <label>
            Edition{" "}
            <input
              value={edition}
              onChange={(e) => setEdition(e.target.value)}
            />
          </label>
        </p>
        {error && <p role="alert">{error}</p>}
        {saved && <p role="status">Film gespeichert</p>}
        <button type="submit" disabled={saving}>
          Speichern
        </button>
      </form>
    </>
  );
}
