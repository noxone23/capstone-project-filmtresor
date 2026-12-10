import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import { auth } from "../auth.js";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

// pretend that a user is logged in
function loginAs(id: string) {
  vi.spyOn(auth.api, "getSession").mockResolvedValue({
    user: { id, name: "Ada", email: "ada@example.com" },
  } as never);
}

describe("GET /api/tmdb/search", () => {
  it.each([
    ["q is missing", "/api/tmdb/search"],
    ["q is only spaces", "/api/tmdb/search?q=%20%20"],
    [
      "q is longer than 100 characters",
      `/api/tmdb/search?q=${"a".repeat(101)}`,
    ],
  ])("responds 400 when %s, without calling TMDB", async (_name, url) => {
    loginAs("user-1");
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const res = await request(createApp()).get(url);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("maps the hits, asks TMDB in German and does not send the key to the browser", async () => {
    loginAs("user-1");
    vi.stubEnv("TMDB_API_KEY", "secret-key");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () =>
        Response.json({
          results: [
            {
              id: 348,
              title: "Alien",
              release_date: "1979-05-25",
              poster_path: "/alien.jpg",
              overview: "In space no one can hear you scream.",
            },
          ],
        }),
      );

    const res = await request(createApp()).get("/api/tmdb/search?q=alien");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      {
        tmdbId: 348,
        title: "Alien",
        releaseYear: 1979,
        posterPath: "/alien.jpg",
      },
    ]);
    expect(String(fetchSpy.mock.calls[0][0])).toContain("language=de-DE");
    expect(JSON.stringify(res.body)).not.toContain("secret-key");
  });

  it("gives the request to TMDB a time limit, so a hanging TMDB cannot hang the answer", async () => {
    loginAs("user-1");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => Response.json({ results: [] }));

    await request(createApp()).get("/api/tmdb/search?q=alien");

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("responds 502 without TMDB details when TMDB answers with an error", async () => {
    loginAs("user-1");
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json({ status_message: "internal TMDB text" }, { status: 500 }),
    );

    const res = await request(createApp()).get("/api/tmdb/search?q=alien");

    expect(res.status).toBe(502);
    expect(res.body).toHaveProperty("error");
    expect(JSON.stringify(res.body)).not.toContain("internal TMDB text");
  });

  it("responds 502 when TMDB cannot be reached", async () => {
    loginAs("user-1");
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"));

    const res = await request(createApp()).get("/api/tmdb/search?q=alien");

    expect(res.status).toBe(502);
    expect(JSON.stringify(res.body)).not.toContain("network down");
  });
});

describe("GET /api/tmdb/movie/:id", () => {
  it("maps title, year, poster, genres, crew and the first 10 actors", async () => {
    loginAs("user-1");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () =>
        Response.json({
          id: 348,
          title: "Alien",
          release_date: "1979-05-25",
          poster_path: "/alien.jpg",
          overview: "In space no one can hear you scream.",
          genres: [
            { id: 27, name: "Horror" },
            { id: 878, name: "Science Fiction" },
          ],
          credits: {
            cast: Array.from({ length: 12 }, (_, i) => ({
              name: `Actor ${i + 1}`,
            })),
            crew: [
              { name: "Ridley Scott", job: "Director" },
              { name: "Derek Vanlint", job: "Director of Photography" },
              { name: "Dan O'Bannon", job: "Writer" },
              { name: "Terry Rawlings", job: "Editor" },
              { name: "Michael Seymour", job: "Production Design" },
              { name: "Someone Else", job: "Catering" },
            ],
          },
        }),
      );

    const res = await request(createApp()).get("/api/tmdb/movie/348");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      tmdbId: 348,
      title: "Alien",
      releaseYear: 1979,
      posterPath: "/alien.jpg",
      genres: ["Horror", "Science Fiction"],
      overview: "In space no one can hear you scream.",
      crew: {
        director: "Ridley Scott",
        cinematography: "Derek Vanlint",
        writer: "Dan O'Bannon",
        editor: "Terry Rawlings",
        productionDesign: "Michael Seymour",
      },
    });
    expect(res.body.cast).toHaveLength(10);
    expect(res.body.cast[0]).toBe("Actor 1");
    expect(String(fetchSpy.mock.calls[0][0])).toContain(
      "append_to_response=credits",
    );
  });

  it("keeps only the first 10 names of a job, so a long crew list still fits the limit of the movie", async () => {
    loginAs("user-1");
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json({
        id: 1,
        title: "Big Movie",
        poster_path: null,
        overview: "",
        genres: [],
        credits: {
          cast: [],
          crew: Array.from({ length: 15 }, (_, i) => ({
            name: `Editor ${i + 1}`,
            job: "Editor",
          })),
        },
      }),
    );

    const res = await request(createApp()).get("/api/tmdb/movie/1");

    const names = res.body.crew.editor.split(", ");
    expect(names).toHaveLength(10);
    expect(names[0]).toBe("Editor 1");
    expect(names[9]).toBe("Editor 10");
  });

  it.each(["abc", "0", "-5", "1.5"])(
    "responds 404 for the invalid id %s without calling TMDB",
    async (id) => {
      loginAs("user-1");
      const fetchSpy = vi.spyOn(globalThis, "fetch");

      const res = await request(createApp()).get(`/api/tmdb/movie/${id}`);

      expect(res.status).toBe(404);
      expect(fetchSpy).not.toHaveBeenCalled();
    },
  );

  it("responds 502 when TMDB answers with an error", async () => {
    loginAs("user-1");
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json({}, { status: 500 }),
    );

    const res = await request(createApp()).get("/api/tmdb/movie/348");

    expect(res.status).toBe(502);
    expect(res.body).toHaveProperty("error");
  });

  it("responds 404 when TMDB does not know the id", async () => {
    loginAs("user-1");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => Response.json({}, { status: 404 }));

    const res = await request(createApp()).get("/api/tmdb/movie/999999");

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("error");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});

describe("tmdb routes without a login", () => {
  it("search and movie respond 401", async () => {
    const search = await request(createApp()).get("/api/tmdb/search?q=alien");
    const movie = await request(createApp()).get("/api/tmdb/movie/348");

    expect(search.status).toBe(401);
    expect(movie.status).toBe(401);
  });
});
