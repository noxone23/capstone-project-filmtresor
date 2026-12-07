import { Router } from "express";
import { MovieModel, STATUSES, toMovie } from "../models/Movie.js";
import type { Movie } from "../models/Movie.js";
import { validateMovie } from "../validateMovie.js";

export const moviesRouter = Router();

const isStatus = (value: unknown): value is Movie["status"] =>
  STATUSES.some((status) => status === value);

moviesRouter.get("/", async (req, res) => {
  const { status } = req.query;
  if (status !== undefined && !isStatus(status)) {
    res.status(400).json({ error: "Der Status ist ungültig." });
    return;
  }

  // only the movies of the logged-in user, newest first, optionally filtered by status
  const movies = await MovieModel.find({
    owner: res.locals.user.id,
    ...(status && { status }),
  }).sort({ createdAt: -1 });

  res.json(movies.map(toMovie));
});

moviesRouter.post("/", async (req, res) => {
  const result = validateMovie(req.body);
  if ("error" in result) {
    res.status(400).json({ error: result.error });
    return;
  }

  // the owner always comes from the session, never from the request body
  const movie = await MovieModel.create({
    ...result.data,
    owner: res.locals.user.id,
  });

  res.status(201).json(toMovie(movie));
});
