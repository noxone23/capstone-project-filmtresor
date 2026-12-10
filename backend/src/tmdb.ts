const TMDB_URL = "https://api.themoviedb.org/3";

// two kinds of error, so the route knows what to answer: 404 for an unknown id, 502 for everything else
export class TmdbNotFoundError extends Error {}
export class TmdbUnavailableError extends Error {}

// asks TMDB in German, the key stays here in the backend and never appears in an answer or a log
export async function tmdbFetch(
  path: string,
  params: Record<string, string> = {},
): Promise<unknown> {
  const url = new URL(`${TMDB_URL}${path}`);
  url.search = new URLSearchParams({
    ...params,
    language: "de-DE",
    api_key: process.env.TMDB_API_KEY ?? "",
  }).toString();

  let res: Response;
  try {
    // a hanging TMDB would hang the answer too, so give up after a few seconds
    res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  } catch {
    throw new TmdbUnavailableError();
  }
  if (res.status === 404) throw new TmdbNotFoundError();
  if (!res.ok) throw new TmdbUnavailableError();

  try {
    return await res.json();
  } catch {
    throw new TmdbUnavailableError();
  }
}

// TMDB sends the date as "1988-03-30", the movie model only wants the year
export function releaseYear(date?: string): number | undefined {
  const year = Number(date?.slice(0, 4));
  return Number.isInteger(year) && year > 0 ? year : undefined;
}
