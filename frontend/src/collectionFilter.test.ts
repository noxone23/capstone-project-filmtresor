import { describe, expect, it } from "vitest";
import type { Movie } from "./api";
import {
  DEFAULT_FILTERS,
  filterAndSort,
  isSeen,
  ratingOf,
  type Filters,
} from "./collectionFilter";

function movie(id: string, title: string, extra: Partial<Movie> = {}): Movie {
  return { id, status: "collection", title, ...extra };
}

// the order of the API: newest first
const heat = movie("1", "Heat", { format: "bluray", releaseYear: 1995 });
const alien = movie("2", "alien", {
  format: "uhd",
  packaging: "steelbook",
  releaseYear: 1979,
  watchLogs: [{ date: "2026-01-02" }],
  ratings: { overall: 9 },
});
const arger = movie("3", "Ärger im Paradies", {
  format: "dvd",
  packaging: "standard",
});
const beetlejuice = movie("4", "Beetlejuice", {
  format: "uhd",
  packaging: "mediabook",
  releaseYear: 1988,
  watchLogs: [{ date: "2026-02-03" }],
  ratings: { overall: 7.5 },
});
const all = [heat, alien, arger, beetlejuice];

function filtered(filters: Partial<Filters>, movies: Movie[] = all) {
  return filterAndSort(movies, { ...DEFAULT_FILTERS, ...filters }).map(
    (m) => m.id,
  );
}

describe("filterAndSort", () => {
  it("returns all movies in the given order without filters", () => {
    expect(filtered({})).toEqual(["1", "2", "3", "4"]);
  });

  it("searches the title, ignores upper and lower case and the spaces around", () => {
    expect(filtered({ search: "  ALIEN " })).toEqual(["2"]);
    expect(filtered({ search: "e" })).toEqual(["1", "2", "3", "4"]);
    expect(filtered({ search: "xyz" })).toEqual([]);
  });

  it("filters by format", () => {
    expect(filtered({ format: "uhd" })).toEqual(["2", "4"]);
  });

  it("filters by packaging", () => {
    expect(filtered({ packaging: "steelbook" })).toEqual(["2"]);
  });

  it("filters by seen and unseen", () => {
    expect(filtered({ status: "seen" })).toEqual(["2", "4"]);
    expect(filtered({ status: "unseen" })).toEqual(["1", "3"]);
  });

  it("combines all filters", () => {
    expect(filtered({ format: "uhd", status: "seen", search: "bee" })).toEqual([
      "4",
    ]);
    expect(filtered({ format: "uhd", status: "unseen" })).toEqual([]);
  });

  it("sorts by title from A to Z, ignoring case and treating Ä like A", () => {
    expect(filtered({ sort: "title" })).toEqual(["2", "3", "4", "1"]);
  });

  it("sorts by year, newest first, movies without a year at the end", () => {
    expect(filtered({ sort: "year" })).toEqual(["1", "4", "2", "3"]);
  });

  it("sorts by rating, best first, unrated movies at the end in the given order", () => {
    expect(filtered({ sort: "rating" })).toEqual(["2", "4", "1", "3"]);
  });

  it("does not change the list it is given", () => {
    const input = [...all];

    filterAndSort(input, { ...DEFAULT_FILTERS, sort: "title" });

    expect(input).toEqual(all);
  });
});

describe("isSeen and ratingOf", () => {
  it("counts a movie as seen when it has at least one watch", () => {
    expect(isSeen(alien)).toBe(true);
    expect(isSeen(heat)).toBe(false);
    expect(isSeen(movie("5", "Leer", { watchLogs: [] }))).toBe(false);
  });

  it("reads the overall rating and gives undefined without one", () => {
    expect(ratingOf(beetlejuice)).toBe(7.5);
    expect(ratingOf(heat)).toBeUndefined();
  });
});
