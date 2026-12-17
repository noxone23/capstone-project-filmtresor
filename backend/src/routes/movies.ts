import { Router } from "express";
import mongoose from "mongoose";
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

moviesRouter.put("/:id", async (req, res) => {
  const { id } = req.params;
  // an invalid id is answered like an unknown one
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ error: "Film nicht gefunden." });
    return;
  }

  const result = validateMovie(req.body);
  if ("error" in result) {
    res.status(400).json({ error: result.error });
    return;
  }

  // PUT replaces everything: fields with a value are set, all other fields are removed
  const $set: Record<string, unknown> = {};
  const $unset: Record<string, ""> = {};
  for (const [key, value] of Object.entries(result.data)) {
    if (value === undefined) $unset[key] = "";
    else $set[key] = value;
  }

  // only a movie of the logged-in user can be changed
  const movie = await MovieModel.findOneAndUpdate(
    { _id: id, owner: res.locals.user.id },
    { $set, $unset },
    { new: true, runValidators: true },
  );
  if (!movie) {
    res.status(404).json({ error: "Film nicht gefunden." });
    return;
  }

  res.json(toMovie(movie));
});

moviesRouter.delete("/:id", async (req, res) => {
  const { id } = req.params;
  // an invalid id is answered like an unknown one, so nobody can tell the difference
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ error: "Film nicht gefunden." });
    return;
  }

  // only a movie of the logged-in user can be deleted
  const movie = await MovieModel.findOneAndDelete({
    _id: id,
    owner: res.locals.user.id,
  });
  if (!movie) {
    res.status(404).json({ error: "Film nicht gefunden." });
    return;
  }

  res.status(204).send();
});
