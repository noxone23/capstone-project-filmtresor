import { Schema, model } from "mongoose";

export const STATUSES = ["collection", "wishlist"] as const;
export const FORMATS = [
  "dvd",
  "bluray",
  "uhd",
  "vhs",
  "digital",
  "other",
] as const;
export const PACKAGINGS = [
  "standard",
  "steelbook",
  "mediabook",
  "slipcase",
  "other",
] as const;

// one text per job, several names are written as "A, B"
export type Crew = {
  director?: string;
  cinematography?: string;
  writer?: string;
  editor?: string;
  productionDesign?: string;
};

// the shape the API sends to the frontend: `id`, never `_id`, `__v` or `owner`
export type Movie = {
  id: string;
  status: (typeof STATUSES)[number];
  title: string;
  format?: (typeof FORMATS)[number];
  packaging?: (typeof PACKAGINGS)[number];
  edition?: string;
  tmdbId?: number;
  releaseYear?: number;
  posterPath?: string;
  genres?: string[];
  crew?: Crew;
  cast?: string[];
};

// no _id for the crew texts, they are part of the movie
const crewSchema = new Schema(
  {
    director: String,
    cinematography: String,
    writer: String,
    editor: String,
    productionDesign: String,
  },
  { _id: false },
);

const movieSchema = new Schema(
  {
    owner: { type: String, required: true },
    status: { type: String, enum: STATUSES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    format: { type: String, enum: FORMATS },
    packaging: { type: String, enum: PACKAGINGS },
    edition: { type: String, maxlength: 100 },
    tmdbId: Number,
    releaseYear: Number,
    posterPath: String,
    // without default: undefined, mongoose would save an empty list for movies without TMDB data
    genres: { type: [String], default: undefined },
    crew: crewSchema,
    cast: { type: [String], default: undefined },
  },
  // createdAt is only used to sort the list, newest first
  { timestamps: true },
);

export const MovieModel = model("Movie", movieSchema);

type CrewDoc = { [K in keyof Crew]?: string | null };

type MovieDoc = {
  _id: unknown;
  status: Movie["status"];
  title: string;
  format?: Movie["format"] | null;
  packaging?: Movie["packaging"] | null;
  edition?: string | null;
  tmdbId?: number | null;
  releaseYear?: number | null;
  posterPath?: string | null;
  genres?: string[] | null;
  crew?: CrewDoc | null;
  cast?: string[] | null;
};

// the database may hold null for a crew text, the API shape has no null
function toCrew(crew: CrewDoc): Crew {
  return {
    director: crew.director ?? undefined,
    cinematography: crew.cinematography ?? undefined,
    writer: crew.writer ?? undefined,
    editor: crew.editor ?? undefined,
    productionDesign: crew.productionDesign ?? undefined,
  };
}

// turns a database document into the API shape: `_id` becomes `id`, owner and __v stay inside
export function toMovie(doc: MovieDoc): Movie {
  return {
    id: String(doc._id),
    status: doc.status,
    title: doc.title,
    format: doc.format ?? undefined,
    packaging: doc.packaging ?? undefined,
    edition: doc.edition ?? undefined,
    tmdbId: doc.tmdbId ?? undefined,
    releaseYear: doc.releaseYear ?? undefined,
    posterPath: doc.posterPath ?? undefined,
    genres: doc.genres ?? undefined,
    crew: doc.crew ? toCrew(doc.crew) : undefined,
    cast: doc.cast ?? undefined,
  };
}
