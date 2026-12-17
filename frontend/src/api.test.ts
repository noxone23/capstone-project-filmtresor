import { afterEach, describe, expect, it, vi } from "vitest";
import { fetcher, getTmdbMovie, NotLoggedInError, updateMovie } from "./api";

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

describe("updateMovie", () => {
  const changes = {
    status: "collection" as const,
    title: "Beetlejuice",
    format: "uhd",
    packaging: "",
  };

  it("sends the movie with PUT to its own address and returns the updated movie", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () =>
        Response.json({ id: "movie-1", ...changes }),
      );

    const movie = await updateMovie("movie-1", changes);

    expect(fetchSpy).toHaveBeenCalledWith("/api/movies/movie-1", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    expect(movie.id).toBe("movie-1");
  });

  it("throws the message of the backend when the movie is rejected", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json({ error: "Bitte einen Titel angeben." }, { status: 400 }),
    );

    await expect(updateMovie("movie-1", changes)).rejects.toThrow(
      "Bitte einen Titel angeben.",
    );
  });
});
