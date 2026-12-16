import { useState } from "react";
import { CARD_POSTER_URL, deleteMovie } from "./api";
import type { Movie } from "./api";
import ConfirmDeleteDialog from "./ConfirmDeleteDialog";
import Icon from "./icons";
import { CREW_FIELDS, FORMAT_LABELS, PACKAGING_LABELS } from "./labels";
import PosterPlaceholder from "./PosterPlaceholder";

type Props = { movie: Movie; onDeleted: () => void };

// the cast is cut after this many names, the rest opens with a button
const CAST_SHOWN = 4;

// content of the detail modal, missing details are left out
export default function MovieDetails({ movie, onDeleted }: Props) {
  const [askingToDelete, setAskingToDelete] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [showAllCast, setShowAllCast] = useState(false);

  const badges = [
    movie.format && (FORMAT_LABELS[movie.format] ?? movie.format),
    movie.packaging && (PACKAGING_LABELS[movie.packaging] ?? movie.packaging),
  ].filter(Boolean);
  const crewRows = CREW_FIELDS.filter(({ key }) => movie.crew?.[key]);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteMovie(movie.id);
      onDeleted();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Unbekannter Fehler.",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="movie-details">
      {movie.posterPath ? (
        <img
          src={`${CARD_POSTER_URL}${movie.posterPath}`}
          alt={`Poster von ${movie.title}`}
        />
      ) : (
        <PosterPlaceholder title={movie.title} />
      )}
      {movie.releaseYear !== undefined && (
        <p className="year">{movie.releaseYear}</p>
      )}
      {badges.length > 0 && (
        <p>
          {badges.map((badge) => (
            <span key={String(badge)} className="badge">
              {badge}
            </span>
          ))}
        </p>
      )}
      {movie.genres !== undefined && movie.genres.length > 0 && (
        <p>
          <span className="genres">{movie.genres.join(" • ")}</span>
        </p>
      )}
      {(crewRows.length > 0 || (movie.cast?.length ?? 0) > 0) && (
        <dl>
          {crewRows.map(({ key, label }) => (
            <div key={key}>
              <dt>{label}</dt>
              <dd>{movie.crew?.[key]}</dd>
            </div>
          ))}
          {movie.cast !== undefined && movie.cast.length > 0 && (
            <div>
              <dt>Besetzung</dt>
              <dd>
                {(showAllCast
                  ? movie.cast
                  : movie.cast.slice(0, CAST_SHOWN)
                ).join(", ")}
                {movie.cast.length > CAST_SHOWN && (
                  <button
                    type="button"
                    className="cast-toggle"
                    aria-expanded={showAllCast}
                    onClick={() => setShowAllCast(!showAllCast)}
                  >
                    {showAllCast
                      ? "Weniger anzeigen"
                      : `+ ${movie.cast.length - CAST_SHOWN} weitere (Mehr anzeigen)`}
                  </button>
                )}
              </dd>
            </div>
          )}
        </dl>
      )}
      <button
        type="button"
        className="delete-button"
        onClick={() => {
          setDeleteError("");
          setAskingToDelete(true);
        }}
      >
        <Icon name="trash" />
        Löschen
      </button>
      {askingToDelete && (
        <ConfirmDeleteDialog
          title={movie.title}
          error={deleteError}
          deleting={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setAskingToDelete(false)}
        />
      )}
    </div>
  );
}
