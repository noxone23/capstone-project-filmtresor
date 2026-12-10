import express from "express";
import type { ErrorRequestHandler, RequestHandler } from "express";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./auth.js";
import { requireAuth } from "./middleware/requireAuth.js";
import { moviesRouter } from "./routes/movies.js";
import { tmdbRouter } from "./routes/tmdb.js";

const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Route not found" });
};

// Express recognises an error handler by its four parameters, so `_next` must stay.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
};

export function createApp() {
  const app = express();

  // Better Auth reads the request body itself, so it comes before express.json()
  app.all("/api/auth/*splat", toNodeHandler(auth));

  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.get("/api/me", requireAuth, (_req, res) => {
    const { name, email, image } = res.locals.user;
    res.status(200).json({ name, email, image });
  });

  // every movie and TMDB route needs a login
  app.use("/api/movies", requireAuth, moviesRouter);
  app.use("/api/tmdb", requireAuth, tmdbRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
