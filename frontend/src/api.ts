export type User = {
  name: string;
  email?: string;
  image?: string;
};

export class NotLoggedInError extends Error {}

// 401 means "not logged in", everything else that is not ok means the backend has a problem
export async function fetchMe(): Promise<User> {
  const res = await fetch("/api/me");
  if (res.status === 401) throw new NotLoggedInError();
  if (!res.ok) throw new Error(`Backend answered with ${res.status}`);
  return res.json();
}

export type Crew = {
  director?: string;
  cinematography?: string;
  writer?: string;
  editor?: string;
  productionDesign?: string;
};

export type Movie = {
  id: string;
  status: "collection" | "wishlist";
  title: string;
  format?: string;
  packaging?: string;
  edition?: string;
  tmdbId?: number;
  releaseYear?: number;
  posterPath?: string;
  genres?: string[];
  crew?: Crew;
  cast?: string[];
};

// the form sends empty strings for fields the person left empty
export type NewMovie = {
  status: Movie["status"];
  title: string;
  format: string;
  packaging: string;
  edition: string;
} & Partial<
  Pick<
    Movie,
    "tmdbId" | "releaseYear" | "posterPath" | "genres" | "crew" | "cast"
  >
>;

// SWR key and URL at once, so the form can reload the list after saving
export const MOVIES_KEY = "/api/movies?status=collection";

export async function fetchMovies(): Promise<Movie[]> {
  const res = await fetch(MOVIES_KEY);
  if (!res.ok) throw new Error(`Backend answered with ${res.status}`);
  return res.json();
}

// a rejected movie throws an Error with the message of the backend
export async function createMovie(movie: NewMovie): Promise<Movie> {
  const res = await fetch("/api/movies", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(movie),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Backend answered with ${res.status}`);
  }
  return res.json();
}

// DELETE answers 204 without a body, so there is no res.json(), errors come back like at createMovie
export async function deleteMovie(id: string): Promise<void> {
  const res = await fetch(`/api/movies/${id}`, { method: "DELETE" });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Backend answered with ${res.status}`);
  }
}

// what the backend answers for GET /api/tmdb/search
export type TmdbHit = {
  tmdbId: number;
  title: string;
  releaseYear?: number;
  posterPath?: string;
};

// TMDB only sends the end of the poster path, the frontend adds the host and a small size
export const POSTER_URL = "https://image.tmdb.org/t/p/w92";

// errors come back like at createMovie, the backend message is meant for the person
export async function searchTmdb(query: string): Promise<TmdbHit[]> {
  const params = new URLSearchParams({ q: query });
  const res = await fetch(`/api/tmdb/search?${params}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Backend answered with ${res.status}`);
  }
  return res.json();
}

// what the backend answers for GET /api/tmdb/movie/:id, "overview" is shown nowhere and not saved
export type TmdbMovie = TmdbHit & {
  genres: string[];
  crew: Crew;
  cast: string[];
};

export async function getTmdbMovie(tmdbId: number): Promise<TmdbMovie> {
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) {
    throw new Error("Ungültige TMDB-ID.");
  }
  const res = await fetch(
    `/api/tmdb/movie/${encodeURIComponent(String(tmdbId))}`,
  );
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Backend answered with ${res.status}`);
  }
  return res.json();
}
