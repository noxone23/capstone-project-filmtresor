import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp, errorHandler } from "./app.js";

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
