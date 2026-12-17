import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import { auth } from "../auth.js";
import { MovieModel } from "../models/Movie.js";

afterEach(() => {
  vi.restoreAllMocks();
});

// pretend that a user is logged in
function loginAs(id: string) {
  vi.spyOn(auth.api, "getSession").mockResolvedValue({
    user: { id, name: "Ada", email: "ada@example.com" },
  } as never);
}

describe("POST /api/movies", () => {
  it("saves the movie and responds 201 with id, without _id, __v and owner", async () => {
    loginAs("user-1");
    vi.spyOn(MovieModel, "create").mockResolvedValue({
      _id: "movie-1",
      __v: 0,
      owner: "user-1",
      status: "collection",
      title: "Beetlejuice",
      format: "uhd",
    } as never);

    const res = await request(createApp())
      .post("/api/movies")
      .send({ status: "collection", title: "Beetlejuice", format: "uhd" });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: "movie-1",
      status: "collection",
      title: "Beetlejuice",
      format: "uhd",
    });
  });

  it("takes the owner from the session and ignores owner and unknown fields in the body", async () => {
    loginAs("user-1");
    const create = vi.spyOn(MovieModel, "create").mockResolvedValue({
      _id: "movie-1",
      status: "collection",
      title: "Beetlejuice",
      format: "uhd",
    } as never);

    await request(createApp()).post("/api/movies").send({
      status: "collection",
      title: "Beetlejuice",
      format: "uhd",
      owner: "someone-else",
      isAdmin: true,
    });

    expect(create).toHaveBeenCalledWith({
      status: "collection",
      title: "Beetlejuice",
      format: "uhd",
      packaging: undefined,
      owner: "user-1",
    });
  });
  it("saves the TMDB data and answers with it", async () => {
    loginAs("user-1");
    const tmdb = {
      tmdbId: 348,
      releaseYear: 1979,
      posterPath: "/alien.jpg",
      genres: ["Horror", "Science Fiction"],
      crew: {
        director: "Ridley Scott",
        cinematography: "Derek Vanlint",
        writer: "Dan O'Bannon",
        editor: "Terry Rawlings",
        productionDesign: "Michael Seymour",
      },
      cast: ["Sigourney Weaver", "Tom Skerritt"],
    };
    const create = vi.spyOn(MovieModel, "create").mockResolvedValue({
      _id: "movie-1",
      status: "collection",
      title: "Alien",
      format: "uhd",
      ...tmdb,
    } as never);

    const res = await request(createApp())
      .post("/api/movies")
      .send({ status: "collection", title: "Alien", format: "uhd", ...tmdb });

    expect(create).toHaveBeenCalledWith(expect.objectContaining(tmdb));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject(tmdb);
  });
  it.each([
    ["title is missing", { status: "collection", format: "uhd" }],
    ["title is empty", { status: "collection", title: "   ", format: "uhd" }],
    [
      "title is too long",
      { status: "collection", title: "a".repeat(201), format: "uhd" },
    ],
    [
      "status is unknown",
      { status: "archive", title: "Beetlejuice", format: "uhd" },
    ],
    [
      "format is unknown",
      { status: "collection", title: "Beetlejuice", format: "laserdisc" },
    ],
    [
      "packaging is unknown",
      {
        status: "collection",
        title: "Beetlejuice",
        format: "uhd",
        packaging: "box",
      },
    ],
    [
      "format is missing for a collection movie",
      { status: "collection", title: "Beetlejuice" },
    ],
    [
      "tmdbId is not a positive whole number",
      { status: "wishlist", title: "Alien", tmdbId: "abc" },
    ],
  ])(
    "responds 400 with an error and saves nothing when %s",
    async (_reason, body) => {
      loginAs("user-1");
      const create = vi.spyOn(MovieModel, "create").mockResolvedValue({
        _id: "movie-1",
        status: "collection",
        title: "Beetlejuice",
      } as never);

      const res = await request(createApp()).post("/api/movies").send(body);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("error");
      expect(create).not.toHaveBeenCalled();
    },
  );
});

describe("GET /api/movies", () => {
  it("lists only the movies of the logged-in user, newest first, in the API shape", async () => {
    loginAs("user-1");
    const sort = vi.fn().mockResolvedValue([
      {
        _id: "movie-2",
        __v: 0,
        owner: "user-1",
        status: "collection",
        title: "Heat",
        format: "bluray",
      },
      {
        _id: "movie-1",
        __v: 0,
        owner: "user-1",
        status: "collection",
        title: "Beetlejuice",
        format: "uhd",
      },
    ]);
    const find = vi
      .spyOn(MovieModel, "find")
      .mockReturnValue({ sort } as never);

    const res = await request(createApp()).get("/api/movies");

    expect(find).toHaveBeenCalledWith({ owner: "user-1" });
    expect(sort).toHaveBeenCalledWith({ createdAt: -1 });
    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      {
        id: "movie-2",
        status: "collection",
        title: "Heat",
        format: "bluray",
      },
      {
        id: "movie-1",
        status: "collection",
        title: "Beetlejuice",
        format: "uhd",
      },
    ]);
  });

  it.each(["collection", "wishlist"])(
    "filters by ?status=%s",
    async (status) => {
      loginAs("user-1");
      const find = vi
        .spyOn(MovieModel, "find")
        .mockReturnValue({ sort: vi.fn().mockResolvedValue([]) } as never);

      const res = await request(createApp()).get(
        `/api/movies?status=${status}`,
      );

      expect(res.status).toBe(200);
      expect(find).toHaveBeenCalledWith({ owner: "user-1", status });
    },
  );

  it("responds 400 for an unknown status and does not query", async () => {
    loginAs("user-1");
    const find = vi.spyOn(MovieModel, "find");

    const res = await request(createApp()).get("/api/movies?status=archive");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
    expect(find).not.toHaveBeenCalled();
  });
});

describe("PUT /api/movies/:id", () => {
  const movieId = "64b7f0c2a1b2c3d4e5f60718";
  const body = { status: "collection", title: "Beetlejuice", format: "uhd" };

  it("updates an own movie and responds 200 with the new movie in the API shape", async () => {
    loginAs("user-1");
    vi.spyOn(MovieModel, "findOneAndUpdate").mockResolvedValue({
      _id: movieId,
      __v: 1,
      owner: "user-1",
      status: "collection",
      title: "Beetlejuice",
      format: "uhd",
      packaging: "steelbook",
    } as never);

    const res = await request(createApp())
      .put(`/api/movies/${movieId}`)
      .send({ ...body, packaging: "steelbook" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: movieId,
      status: "collection",
      title: "Beetlejuice",
      format: "uhd",
      packaging: "steelbook",
    });
  });

  it("only looks for the own movies and ignores owner and unknown fields in the body", async () => {
    loginAs("user-1");
    const update = vi
      .spyOn(MovieModel, "findOneAndUpdate")
      .mockResolvedValue({ _id: movieId, ...body } as never);

    await request(createApp())
      .put(`/api/movies/${movieId}`)
      .send({ ...body, owner: "someone-else", isAdmin: true });

    const [filter, changes] = update.mock.calls[0] as unknown as [
      Record<string, unknown>,
      { $set: Record<string, unknown> },
    ];
    expect(filter).toEqual({ _id: movieId, owner: "user-1" });
    expect(changes.$set).toEqual(body);
    expect(Object.keys(changes.$set)).not.toContain("owner");
    expect(Object.keys(changes.$set)).not.toContain("isAdmin");
  });

  it("removes the fields that are no longer sent, because PUT replaces everything", async () => {
    loginAs("user-1");
    const update = vi
      .spyOn(MovieModel, "findOneAndUpdate")
      .mockResolvedValue({ _id: movieId, ...body } as never);

    await request(createApp()).put(`/api/movies/${movieId}`).send(body);

    const [, changes] = update.mock.calls[0] as unknown as [
      unknown,
      { $set: Record<string, unknown>; $unset: Record<string, unknown> },
    ];
    expect(Object.keys(changes.$set).sort()).toEqual([
      "format",
      "status",
      "title",
    ]);
    expect(Object.keys(changes.$unset).sort()).toEqual([
      "cast",
      "crew",
      "genres",
      "packaging",
      "posterPath",
      "releaseYear",
      "tmdbId",
    ]);
  });

  it("responds 400 with an error and changes nothing for invalid input", async () => {
    loginAs("user-1");
    const update = vi.spyOn(MovieModel, "findOneAndUpdate");

    const res = await request(createApp())
      .put(`/api/movies/${movieId}`)
      .send({ status: "collection", title: "   ", format: "uhd" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
    expect(update).not.toHaveBeenCalled();
  });

  it("responds 404 for an unknown movie or one of someone else", async () => {
    loginAs("user-1");
    vi.spyOn(MovieModel, "findOneAndUpdate").mockResolvedValue(null as never);

    const res = await request(createApp())
      .put(`/api/movies/${movieId}`)
      .send(body);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Film nicht gefunden." });
  });

  it("responds 404 for an invalid id without asking the database", async () => {
    loginAs("user-1");
    const update = vi.spyOn(MovieModel, "findOneAndUpdate");

    const res = await request(createApp()).put("/api/movies/abc").send(body);

    expect(res.status).toBe(404);
    expect(update).not.toHaveBeenCalled();
  });

  it("responds 401 without a login", async () => {
    const res = await request(createApp())
      .put(`/api/movies/${movieId}`)
      .send(body);

    expect(res.status).toBe(401);
  });
});

describe("DELETE /api/movies/:id", () => {
  // a valid id has 24 hex characters, like the ones MongoDB creates
  const movieId = "64b7f0c2a1b2c3d4e5f60718";

  it("deletes an own movie and responds 204 without a body", async () => {
    loginAs("user-1");
    vi.spyOn(MovieModel, "findOneAndDelete").mockResolvedValue({
      _id: movieId,
    } as never);

    const res = await request(createApp()).delete(`/api/movies/${movieId}`);

    expect(res.status).toBe(204);
    expect(res.body).toEqual({});
  });

  it("responds 404 for a movie of someone else and only looks for the own movies", async () => {
    loginAs("user-1");
    const findOneAndDelete = vi
      .spyOn(MovieModel, "findOneAndDelete")
      .mockResolvedValue(null as never);

    const res = await request(createApp()).delete(`/api/movies/${movieId}`);

    expect(res.status).toBe(404);
    expect(findOneAndDelete).toHaveBeenCalledWith({
      _id: movieId,
      owner: "user-1",
    });
  });

  it("responds 404 for an invalid id without asking the database", async () => {
    loginAs("user-1");
    const findOneAndDelete = vi.spyOn(MovieModel, "findOneAndDelete");

    const res = await request(createApp()).delete("/api/movies/abc");

    expect(res.status).toBe(404);
    expect(findOneAndDelete).not.toHaveBeenCalled();
  });

  it("responds 401 without a login", async () => {
    const res = await request(createApp()).delete(`/api/movies/${movieId}`);

    expect(res.status).toBe(401);
  });
});

describe("movies routes without a login", () => {
  it("POST and GET respond 401", async () => {
    const post = await request(createApp())
      .post("/api/movies")
      .send({ status: "collection", title: "Beetlejuice", format: "uhd" });
    const get = await request(createApp()).get("/api/movies");

    expect(post.status).toBe(401);
    expect(get.status).toBe(401);
  });
});
