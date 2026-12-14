import { useEffect, useState } from "react";
import { Link } from "react-router";
import useSWR from "swr";
import { deleteMovie, fetcher, MOVIES_KEY } from "./api";
import type { Movie } from "./api";
import CollectionFilters from "./CollectionFilters";
import {
  DEFAULT_FILTERS,
  filterAndSort,
  type Filters,
} from "./collectionFilter";
import ConfirmDeleteDialog from "./ConfirmDeleteDialog";
import MovieCard from "./MovieCard";

export default function MovieList() {
  const {
    data: movies,
    error,
    isLoading,
    mutate,
  } = useSWR<Movie[]>(MOVIES_KEY, fetcher);
  const [movieToDelete, setMovieToDelete] = useState<Movie | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  // the cards build up one after the other only until this timer has run out
  const [intro, setIntro] = useState(true);
  const loaded = movies !== undefined;
  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(() => setIntro(false), 1500);
    return () => clearTimeout(timer);
  }, [loaded]);

  const askToDelete = (movie: Movie) => {
    setDeleteError("");
    setMovieToDelete(movie);
  };

  const confirmDelete = async () => {
    if (!movieToDelete) return;
    setDeleting(true);
    try {
      await deleteMovie(movieToDelete.id);
      setMovieToDelete(null);
      await mutate();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Unbekannter Fehler.",
      );
    } finally {
      setDeleting(false);
    }
  };

  if (isLoading) return <p>Lädt …</p>;
  if (error) {
    return <p role="alert">Die Filme konnten nicht geladen werden.</p>;
  }
  if (!movies || movies.length === 0) {
    return (
      <p>
        Noch keine Filme in der Sammlung.{" "}
        <Link to="/">Neuen Eintrag anlegen</Link>
      </p>
    );
  }
  const shown = filterAndSort(movies, filters);
  return (
    <>
      <CollectionFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />
      <p className="result-count">
        {shown.length} von {movies.length} Filmen
      </p>
      {shown.length === 0 ? (
        <p>Keine Filme gefunden</p>
      ) : (
        <ul className={intro ? "movie-grid intro" : "movie-grid"}>
          {shown.map((movie) => (
            <MovieCard key={movie.id} movie={movie} onDelete={askToDelete} />
          ))}
        </ul>
      )}
      {movieToDelete && (
        <ConfirmDeleteDialog
          title={movieToDelete.title}
          error={deleteError}
          deleting={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setMovieToDelete(null)}
        />
      )}
    </>
  );
}
