import { afterEach, describe, expect, it, vi } from "vitest";
import { getTmdbMovie } from "./api";

afterEach(() => {
  vi.restoreAllMocks();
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
