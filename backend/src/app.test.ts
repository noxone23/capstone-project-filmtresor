import express from "express";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, errorHandler } from "./app.js";
import { auth } from "./auth.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("app", () => {
  it("GET /api/health responds 200 with status ok", async () => {
    const res = await request(createApp()).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("responds 404 with an error object for unknown routes", async () => {
    const res = await request(createApp()).get("/api/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("error");
  });

  it("responds 500 in the error format when a route throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const app = express();
    app.get("/boom", () => {
      throw new Error("boom");
    });
    app.use(errorHandler);

    const res = await request(app).get("/boom");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Internal server error" });
  });
});

describe("authentication", () => {
  it("GET /api/me responds 401 without a login", async () => {
    const res = await request(createApp()).get("/api/me");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Not logged in" });
  });

  it.each(["/api/movies", "/api/tmdb/search"])(
    "GET %s responds 401 without a login",
    async (path) => {
      const res = await request(createApp()).get(path);

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error: "Not logged in" });
    },
  );

  it("GET /api/health stays public", async () => {
    const res = await request(createApp()).get("/api/health");

    expect(res.status).toBe(200);
  });

  it("GET /api/me responds 200 with name, email and image when logged in", async () => {
    vi.spyOn(auth.api, "getSession").mockResolvedValue({
      user: {
        id: "user-1",
        name: "Ada",
        email: "ada@example.com",
        image: "https://example.com/ada.png",
      },
    } as never);

    const res = await request(createApp()).get("/api/me");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      name: "Ada",
      email: "ada@example.com",
      image: "https://example.com/ada.png",
    });
  });
});
