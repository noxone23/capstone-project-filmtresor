import type { Movie } from "./api";
import { isSeen, ratingOf } from "./collectionFilter";
import {
  FORMAT_LABELS,
  FORMAT_SHORT_LABELS,
  PACKAGING_LABELS,
  PACKAGING_SHORT_LABELS,
} from "./labels";
import Icon from "./icons";
import MoviePoster from "./MoviePoster";

type Props = { movie: Movie; onOpen: (movie: Movie) => void };

type Badge = { text: string; title: string };

// one small badge: the short name on the card, the full name in the title; nothing when the value is missing
function badge(
  value: string | undefined,
  labels: Record<string, string>,
  shortLabels: Record<string, string>,
): Badge | undefined {
  if (!value) return undefined;
  const title = labels[value] ?? value;
  return { text: shortLabels[value] ?? title, title };
}

function ratingText(movie: Movie) {
  if (!isSeen(movie)) return "";
  const rating = ratingOf(movie);
  if (rating === undefined) return "Nicht bewertet";
  return `${String(rating).replace(".", ",")}/10`;
}

export default function MovieCard({ movie, onOpen }: Props) {
  const badges = [
    badge(movie.format, FORMAT_LABELS, FORMAT_SHORT_LABELS),
    badge(movie.packaging, PACKAGING_LABELS, PACKAGING_SHORT_LABELS),
  ].filter((item) => item !== undefined);
  const details = [movie.releaseYear, movie.crew?.director]
    .filter(Boolean)
    .join(" • ");
  const rating = ratingText(movie);
  return (
    <li className="movie-card">
      <div className="poster-wrap">
        <MoviePoster movie={movie} />
        <div className="pills">
          {badges.length > 0 && (
            <div className="pill-stack">
              {badges.map(({ text, title }) => (
                <span key={text} className="pill" title={title}>
                  {text}
                </span>
              ))}
            </div>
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
