import { afterEach, describe, expect, it, vi } from "vitest";
import { fetcher, getTmdbMovie, NotLoggedInError } from "./api";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("fetcher", () => {
  it("throws NotLoggedInError when the backend answers 401", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () => new Response(null, { status: 401 }),
    );

    await expect(fetcher("/api/movies")).rejects.toBeInstanceOf(
      NotLoggedInError,
    );
  });

  it("throws the message of the backend when it answers with an error", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json({ error: "Film nicht gefunden." }, { status: 404 }),
    );

    await expect(fetcher("/api/movies/1")).rejects.toThrow(
      "Film nicht gefunden.",
    );
  });

  it("falls back to the status when the error has no message", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () => new Response("kaputt", { status: 500 }),
    );

    await expect(fetcher("/api/movies")).rejects.toThrow(
      "Backend answered with 500",
    );
  });
});

describe("getTmdbMovie", () => {
  it.each([0, -5, 1.5, Number.NaN])(
    "throws for the invalid id %s without calling the backend",
    async (id) => {
      const fetchSpy = vi.spyOn(globalThis, "fetch");

      await expect(getTmdbMovie(id)).rejects.toThrow("Ungültige TMDB-ID.");

      expect(fetchSpy).not.toHaveBeenCalled();
    },
  );
});
