import { FORMATS, PACKAGINGS, STATUSES } from "./models/Movie.js";
import type { Movie } from "./models/Movie.js";

export type MovieInput = Omit<Movie, "id">;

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
  if (
    edition !== undefined &&
    (typeof edition !== "string" || edition.trim().length > 100)
  ) {
    return { error: "Die Edition darf höchstens 100 Zeichen lang sein." };
  }

  return {
    data: {
      status,
      title,
      format,
      packaging,
      edition: typeof edition === "string" ? edition.trim() : undefined,
    },
  };
}
