import { Router } from "express";
import { releaseYear, TmdbNotFoundError, tmdbFetch } from "../tmdb.js";

export const tmdbRouter = Router();

type SearchResult = {
  id: number;
  title: string;
  release_date?: string;
  poster_path: string | null;
};

tmdbRouter.get("/search", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (q === "" || q.length > 100) {
    res.status(400).json({
      error: "Bitte einen Suchbegriff mit 1 bis 100 Zeichen angeben.",
    });
    return;
  }

  try {
    const data = (await tmdbFetch("/search/movie", { query: q })) as {
      results: SearchResult[];
    };
    res.json(
      data.results.map((hit) => ({
        tmdbId: hit.id,
        title: hit.title,
        releaseYear: releaseYear(hit.release_date),
        posterPath: hit.poster_path ?? undefined,
      })),
    );
  } catch {
    // no TMDB details for the person, whatever went wrong
    res.status(502).json({ error: "TMDB ist gerade nicht erreichbar." });
  }
});

type CrewMember = { name: string; job: string };

type MovieDetails = {
  id: number;
  title: string;
  release_date?: string;
  poster_path: string | null;
  overview: string;
  genres: { name: string }[];
  credits: { cast: { name: string }[]; crew: CrewMember[] };
};

// the names of the first 10 people with one of the given jobs, as one text: "A, B"
// a long crew list would not fit the limit of 500 characters when the movie is saved
function namesOf(crew: CrewMember[], jobs: string[]) {
  const names = crew
    .filter((member) => jobs.includes(member.job))
    .map((member) => member.name);
  return names.slice(0, 10).join(", ");
}

tmdbRouter.get("/movie/:id", async (req, res) => {
  const { id } = req.params;
  // anything that is not a positive whole number is answered like an unknown id
  if (!/^[1-9]\d*$/.test(id)) {
    res.status(404).json({ error: "Film nicht gefunden." });
    return;
  }

  try {
    const movie = (await tmdbFetch(`/movie/${id}`, {
      append_to_response: "credits",
    })) as MovieDetails;
    const { crew, cast } = movie.credits;
    res.json({
      tmdbId: movie.id,
      title: movie.title,
      releaseYear: releaseYear(movie.release_date),
      posterPath: movie.poster_path ?? undefined,
      genres: movie.genres.map((genre) => genre.name),
      overview: movie.overview,
      crew: {
        director: namesOf(crew, ["Director"]),
        cinematography: namesOf(crew, ["Director of Photography"]),
        writer: namesOf(crew, ["Screenplay", "Writer"]),
        editor: namesOf(crew, ["Editor"]),
        productionDesign: namesOf(crew, ["Production Design"]),
      },
      cast: cast.slice(0, 10).map((person) => person.name),
    });
  } catch (err) {
    if (err instanceof TmdbNotFoundError) {
      res.status(404).json({ error: "Film nicht gefunden." });
      return;
    }
    res.status(502).json({ error: "TMDB ist gerade nicht erreichbar." });
  }
});
