import useSWR from "swr";
import { fetchMovies, MOVIES_KEY } from "./api";

const FORMAT_LABELS: Record<string, string> = {
  dvd: "DVD",
  bluray: "Blu-ray",
  uhd: "4K Ultra HD",
  vhs: "VHS",
  digital: "Digital",
  other: "Anderes",
};

export default function MovieList() {
  const { data: movies, error, isLoading } = useSWR(MOVIES_KEY, fetchMovies);

  if (isLoading) return <p>Lädt …</p>;
  if (error) {
    return <p role="alert">Die Filme konnten nicht geladen werden.</p>;
  }
  if (!movies || movies.length === 0) {
    return <p>Noch keine Filme in der Sammlung.</p>;
  }
  return (
    <ul>
      {movies.map((movie) => (
        <li key={movie.id}>
          {movie.title}
          {movie.format && ` (${FORMAT_LABELS[movie.format] ?? movie.format})`}
        </li>
      ))}
    </ul>
  );
}
