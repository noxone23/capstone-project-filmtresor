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

export type Movie = {
  id: string;
  status: "collection" | "wishlist";
  title: string;
  format?: string;
  packaging?: string;
  edition?: string;
};

// the form sends empty strings for fields the person left empty
export type NewMovie = {
  status: Movie["status"];
  title: string;
  format: string;
  packaging: string;
  edition: string;
};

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
