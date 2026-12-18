import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import useSWR from "swr";
import { fetcher, MOVIES_KEY } from "./api";
import type { Movie } from "./api";
import CollectionFilters from "./CollectionFilters";
import {
  DEFAULT_FILTERS,
  filterAndSort,
  type Filters,
} from "./collectionFilter";
import Modal from "./Modal";
import MovieCard from "./MovieCard";
import MovieDetails from "./MovieDetails";
import MovieForm from "./MovieForm";

export default function MovieList() {
  const {
    data: movies,
    error,
    isLoading,
    mutate,
  } = useSWR<Movie[]>(MOVIES_KEY, fetcher);
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const countRef = useRef<HTMLParagraphElement>(null);
  const emptyRef = useRef<HTMLParagraphElement>(null);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  // the cards build up one after the other only until this timer has run out
  const [intro, setIntro] = useState(true);
  const loaded = movies !== undefined;
  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(() => setIntro(false), 1500);
    return () => clearTimeout(timer);
  }, [loaded]);

  const openMovie = movies?.find((movie) => movie.id === openId);

  const openDetails = (movie: Movie) => {
    setOpenId(movie.id);
    setEditing(false);
  };

  // closing also ends the editing, otherwise the next movie would open in the form
  const closeModal = () => {
    setOpenId(null);
    setEditing(false);
  };

  const handleDeleted = async () => {
    setOpenId(null);
    await mutate();
    (countRef.current ?? emptyRef.current)?.focus();
  };

  if (isLoading) return <p>Lädt …</p>;
  if (error) {
    return <p role="alert">Die Filme konnten nicht geladen werden.</p>;
  }
  if (!movies || movies.length === 0) {
    return (
      <p ref={emptyRef} tabIndex={-1} className="empty-state">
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
      <p ref={countRef} tabIndex={-1} className="result-count">
        {shown.length} von {movies.length} Filmen
      </p>
      {shown.length === 0 ? (
        <p>Keine Filme gefunden</p>
      ) : (
        <ul className={intro ? "movie-grid intro" : "movie-grid"}>
          {shown.map((movie) => (
            <MovieCard key={movie.id} movie={movie} onOpen={openDetails} />
          ))}
        </ul>
      )}
      {openMovie && (
        <Modal
          // a new modal for each view, so the focus starts inside it again (the clicked button is gone)
          key={editing ? "edit" : "details"}
          title={editing ? "Eintrag bearbeiten" : openMovie.title}
          subtitle={editing ? openMovie.title : undefined}
          onClose={closeModal}
        >
          {editing ? (
            <MovieForm
              movie={openMovie}
              onSaved={() => setEditing(false)}
              onCancel={() => setEditing(false)}
            />
          ) : (
            <MovieDetails
              movie={openMovie}
              onDeleted={handleDeleted}
              onEdit={() => setEditing(true)}
            />
          )}
        </Modal>
      )}
    </>
  );
}
