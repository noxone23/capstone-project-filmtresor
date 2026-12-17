import { useState } from "react";
import { CARD_POSTER_URL } from "./api";
import type { Movie } from "./api";
import PosterPlaceholder from "./PosterPlaceholder";

// the poster of a movie, or the placeholder made of the title when there is none or it cannot be loaded
export default function MoviePoster({ movie }: { movie: Movie }) {
  // remembers which path failed, so a new poster (after editing) is tried again
  const [failedPath, setFailedPath] = useState<string>();

  if (!movie.posterPath || failedPath === movie.posterPath) {
    return <PosterPlaceholder title={movie.title} />;
  }
  return (
    <img
      loading="lazy"
      src={`${CARD_POSTER_URL}${movie.posterPath}`}
      alt={`Poster von ${movie.title}`}
      onError={() => setFailedPath(movie.posterPath)}
    />
  );
}
