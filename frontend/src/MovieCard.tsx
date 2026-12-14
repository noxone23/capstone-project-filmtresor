import { CARD_POSTER_URL } from "./api";
import type { Movie } from "./api";
import { isSeen, ratingOf } from "./collectionFilter";
import Icon from "./icons";
import { FORMAT_LABELS, PACKAGING_LABELS } from "./labels";

type Props = { movie: Movie; onDelete: (movie: Movie) => void };

// "4K Ultra HD • Steelbook", or only one of the two, or nothing
function badgeText(movie: Movie) {
  const parts = [
    movie.format && (FORMAT_LABELS[movie.format] ?? movie.format),
    movie.packaging && (PACKAGING_LABELS[movie.packaging] ?? movie.packaging),
  ];
  return parts.filter(Boolean).join(" • ");
}

function ratingText(movie: Movie) {
  if (!isSeen(movie)) return "Ungesehen";
  const rating = ratingOf(movie);
  if (rating === undefined) return "Nicht bewertet";
  return `${String(rating).replace(".", ",")}/10`;
}

export default function MovieCard({ movie, onDelete }: Props) {
  const badge = badgeText(movie);
  return (
    <li className="movie-card">
      {movie.posterPath ? (
        <img
          loading="lazy"
          src={`${CARD_POSTER_URL}${movie.posterPath}`}
          alt={`Poster von ${movie.title}`}
        />
      ) : (
        <div className="poster-placeholder" aria-hidden="true" />
      )}
      <h3 title={movie.title}>{movie.title}</h3>
      {movie.crew?.director && (
        <p title={movie.crew.director}>Regie: {movie.crew.director}</p>
      )}
      {movie.releaseYear !== undefined && <p>Jahr: {movie.releaseYear}</p>}
      {badge && <p className="badge">{badge}</p>}
      <div className="card-footer">
        <p>{ratingText(movie)}</p>
        <button
          className="icon-button"
          aria-label="Löschen"
          onClick={() => onDelete(movie)}
        >
          <Icon name="trash" />
        </button>
      </div>
    </li>
  );
}
