import { useState } from "react";
import useSWR from "swr";
import { deleteMovie, fetcher, MOVIES_KEY } from "./api";
import type { Movie } from "./api";
import ConfirmDeleteDialog from "./ConfirmDeleteDialog";

const FORMAT_LABELS: Record<string, string> = {
  dvd: "DVD",
  bluray: "Blu-ray",
  uhd: "4K Ultra HD",
  vhs: "VHS",
  digital: "Digital",
  other: "Anderes",
};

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
    return <p>Noch keine Filme in der Sammlung.</p>;
  }
  return (
    <>
      <ul>
        {movies.map((movie) => (
          <li key={movie.id}>
            {movie.title}
            {movie.format &&
              ` (${FORMAT_LABELS[movie.format] ?? movie.format})`}{" "}
            <button onClick={() => askToDelete(movie)}>Löschen</button>
          </li>
        ))}
      </ul>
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
