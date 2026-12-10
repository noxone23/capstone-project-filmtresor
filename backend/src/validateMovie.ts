import { FORMATS, PACKAGINGS, STATUSES } from "./models/Movie.js";
import type { Crew, Movie } from "./models/Movie.js";

export type MovieInput = Omit<Movie, "id">;
type TmdbFields = Pick<
  Movie,
  "tmdbId" | "releaseYear" | "posterPath" | "genres" | "crew" | "cast"
>;

function isOneOf<T extends string>(
  list: readonly T[],
  value: unknown,
): value is T {
  return list.some((item) => item === value);
}

// the form sends "" for fields that were left empty, that counts as "not given"
function given(value: unknown) {
  return value === "" || value === null ? undefined : value;
}

// a text that may be missing, checked after trimming
function isOptionalText(
  value: unknown,
  maxLength: number,
): value is string | undefined {
  return (
    value === undefined ||
    (typeof value === "string" && value.trim().length <= maxLength)
  );
}

const CREW_KEYS = [
  "director",
  "cinematography",
  "writer",
  "editor",
  "productionDesign",
] as const;

// these helpers also accept a missing value, because every TMDB field is optional
function isOptionalWholeNumber(
  value: unknown,
  min: number,
  max: number,
): value is number | undefined {
  return (
    value === undefined ||
    (typeof value === "number" &&
      Number.isInteger(value) &&
      value >= min &&
      value <= max)
  );
}

function isOptionalPosterPath(value: unknown): value is string | undefined {
  return (
    value === undefined ||
    (typeof value === "string" && /^\/[\w.-]{1,100}$/.test(value))
  );
}

function isOptionalTextList(
  value: unknown,
  maxItems: number,
  maxLength: number,
): value is string[] | undefined {
  return (
    value === undefined ||
    (Array.isArray(value) &&
      value.length <= maxItems &&
      value.every(
        (item) => typeof item === "string" && item.length <= maxLength,
      ))
  );
}

// keeps only the five crew texts, false when one of them is wrong
function readCrew(value: unknown): Crew | undefined | false {
  if (value === undefined) return undefined;
  if (typeof value !== "object" || value === null) return false;
  const source = value as Record<string, unknown>;
  const crew: Crew = {};
  for (const key of CREW_KEYS) {
    const text = given(source[key]);
    if (text === undefined) continue;
    if (typeof text !== "string" || text.length > 500) return false;
    crew[key] = text;
  }
  return crew;
}

function validateTmdbFields(
  input: Record<string, unknown>,
): { data: TmdbFields } | { error: string } {
  const tmdbId = given(input.tmdbId);
  const releaseYear = given(input.releaseYear);
  const posterPath = given(input.posterPath);
  const genres = given(input.genres);
  const cast = given(input.cast);
  const crew = readCrew(given(input.crew));

  if (!isOptionalWholeNumber(tmdbId, 1, 99_999_999)) {
    return { error: "Die TMDB-ID ist ungültig." };
  }
  if (!isOptionalWholeNumber(releaseYear, 1888, 2200)) {
    return { error: "Das Erscheinungsjahr ist ungültig." };
  }
  if (!isOptionalPosterPath(posterPath)) {
    return { error: "Der Poster-Pfad ist ungültig." };
  }
  if (!isOptionalTextList(genres, 20, 50)) {
    return { error: "Die Genres sind ungültig." };
  }
  if (!isOptionalTextList(cast, 20, 100)) {
    return { error: "Die Besetzung ist ungültig." };
  }
  if (crew === false) return { error: "Die Crew ist ungültig." };

  return { data: { tmdbId, releaseYear, posterPath, genres, crew, cast } };
}
// takes only the allowed fields, everything else in the body is ignored
export function validateMovie(
  body: unknown,
): { data: MovieInput } | { error: string } {
  const input = (
    typeof body === "object" && body !== null ? body : {}
  ) as Record<string, unknown>;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const status = input.status;
  const format = given(input.format);
  const packaging = given(input.packaging);
  const edition = given(input.edition);

  if (title === "") return { error: "Bitte einen Titel angeben." };
  if (title.length > 200) {
    return { error: "Der Titel darf höchstens 200 Zeichen lang sein." };
  }
  if (!isOneOf(STATUSES, status)) return { error: "Der Status ist ungültig." };
  if (format !== undefined && !isOneOf(FORMATS, format)) {
    return { error: "Das Medium ist ungültig." };
  }
  if (status === "collection" && format === undefined) {
    return { error: "Bitte ein Medium wählen." };
  }
  if (packaging !== undefined && !isOneOf(PACKAGINGS, packaging)) {
    return { error: "Die Verpackung ist ungültig." };
  }
  if (!isOptionalText(edition, 100)) {
    return { error: "Die Edition darf höchstens 100 Zeichen lang sein." };
  }
  const tmdb = validateTmdbFields(input);
  if ("error" in tmdb) return tmdb;

  return {
    data: {
      status,
      title,
      format,
      packaging,
      edition: edition?.trim(),
      ...tmdb.data,
    },
  };
}
