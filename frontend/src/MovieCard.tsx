import { CARD_POSTER_URL } from "./api";
import type { Movie } from "./api";
import { isSeen, ratingOf } from "./collectionFilter";
import {
  FORMAT_LABELS,
  FORMAT_SHORT_LABELS,
  PACKAGING_LABELS,
  PACKAGING_SHORT_LABELS,
} from "./labels";
import Icon from "./icons";
import PosterPlaceholder from "./PosterPlaceholder";

type Props = { movie: Movie; onOpen: (movie: Movie) => void };

// "4K • Steelbook", or only one of the two, or nothing; short is for the small badge on the card
function badgeText(movie: Movie, short: boolean) {
  const formats = short
    ? { ...FORMAT_LABELS, ...FORMAT_SHORT_LABELS }
    : FORMAT_LABELS;
  const packagings = short
    ? { ...PACKAGING_LABELS, ...PACKAGING_SHORT_LABELS }
    : PACKAGING_LABELS;
  const parts = [
    movie.format && (formats[movie.format] ?? movie.format),
    movie.packaging && (packagings[movie.packaging] ?? movie.packaging),
  ];
  return parts.filter(Boolean).join(" • ");
}

function ratingText(movie: Movie) {
  if (!isSeen(movie)) return "";
  const rating = ratingOf(movie);
  if (rating === undefined) return "Nicht bewertet";
  return `${String(rating).replace(".", ",")}/10`;
}

export default function MovieCard({ movie, onOpen }: Props) {
  const badge = badgeText(movie, true);
  const details = [movie.releaseYear, movie.crew?.director]
    .filter(Boolean)
    .join(" • ");
  const rating = ratingText(movie);
  return (
    <li className="movie-card">
      <div className="poster-wrap">
        {movie.posterPath ? (
          <img
            loading="lazy"
            src={`${CARD_POSTER_URL}${movie.posterPath}`}
            alt={`Poster von ${movie.title}`}
          />
        ) : (
          <PosterPlaceholder title={movie.title} />
        )}
        <div className="pills">
          {badge && (
            <span className="pill" title={badgeText(movie, false)}>
              {badge}
            </span>
          )}
          {!isSeen(movie) && (
            <span className="pill pill-unseen" title="Ungesehen">
              <Icon name="eye-off" />
              <span>Ungesehen</span>
            </span>
          )}
        </div>
      </div>
      <h3 title={movie.title}>
        <button type="button" onClick={() => onOpen(movie)}>
          {movie.title}
        </button>
      </h3>
      {details && <p>{details}</p>}
      {rating && <p>{rating}</p>}
    </li>
  );
}
