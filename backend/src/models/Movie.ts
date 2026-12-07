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

// the shape the API sends to the frontend: `id`, never `_id`, `__v` or `owner`
export type Movie = {
  id: string;
  status: (typeof STATUSES)[number];
  title: string;
  format?: (typeof FORMATS)[number];
  packaging?: (typeof PACKAGINGS)[number];
  edition?: string;
};

const movieSchema = new Schema(
  {
    owner: { type: String, required: true },
    status: { type: String, enum: STATUSES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    format: { type: String, enum: FORMATS },
    packaging: { type: String, enum: PACKAGINGS },
    edition: { type: String, maxlength: 100 },
  },
  // createdAt is only used to sort the list, newest first
  { timestamps: true },
);

export const MovieModel = model("Movie", movieSchema);

type MovieDoc = {
  _id: unknown;
  status: Movie["status"];
  title: string;
  format?: Movie["format"] | null;
  packaging?: Movie["packaging"] | null;
  edition?: string | null;
};

// turns a database document into the API shape: `_id` becomes `id`, owner and __v stay inside
export function toMovie(doc: MovieDoc): Movie {
  return {
    id: String(doc._id),
    status: doc.status,
    title: doc.title,
    format: doc.format ?? undefined,
    packaging: doc.packaging ?? undefined,
    edition: doc.edition ?? undefined,
  };
}
