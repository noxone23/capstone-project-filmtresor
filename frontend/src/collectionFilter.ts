import type { Movie } from "./api";

export type Filters = {
  search: string;
  format: string;
  packaging: string;
  status: "all" | "seen" | "unseen";
  sort: "added" | "title" | "year" | "rating";
};

export const DEFAULT_FILTERS: Filters = {
  search: "",
  format: "",
  packaging: "",
  status: "all",
  sort: "added",
};

// a movie counts as seen when it has at least one watch
export function isSeen(movie: Movie): boolean {
  return (movie.watchLogs?.length ?? 0) > 0;
}

export function ratingOf(movie: Movie): number | undefined {
  return movie.ratings?.overall;
}

// movies without a value go to the end, equal values keep their order
function byNumberDescending(value: (movie: Movie) => number | undefined) {
  return (a: Movie, b: Movie) =>
    (value(b) ?? -Infinity) - (value(a) ?? -Infinity);
}

const SORTERS: Record<Filters["sort"], (a: Movie, b: Movie) => number> = {
  added: () => 0,
  title: (a, b) => a.title.localeCompare(b.title, "de"),
  year: byNumberDescending((movie) => movie.releaseYear),
  rating: byNumberDescending(ratingOf),
};

export function filterAndSort(movies: Movie[], filters: Filters): Movie[] {
  const search = filters.search.trim().toLowerCase();
  return movies
    .filter((movie) => movie.title.toLowerCase().includes(search))
    .filter((movie) => !filters.format || movie.format === filters.format)
    .filter(
      (movie) => !filters.packaging || movie.packaging === filters.packaging,
    )
    .filter(
      (movie) =>
        filters.status === "all" ||
        isSeen(movie) === (filters.status === "seen"),
    )
    .sort(SORTERS[filters.sort]);
}
