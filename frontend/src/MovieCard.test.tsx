import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Movie } from "./api";
import MovieCard from "./MovieCard";

function renderCard(movie: Movie, onDelete = vi.fn()) {
  // a card is a list item, so it needs a list around it
  render(
    <ul>
      <MovieCard movie={movie} onDelete={onDelete} />
    </ul>,
  );
  return onDelete;
}

describe("MovieCard", () => {
  it("shows poster, title, year, director, the badge and that the movie is unseen", () => {
    renderCard({
      id: "movie-1",
      status: "collection",
      title: "Beetlejuice",
      format: "uhd",
      packaging: "steelbook",
      releaseYear: 1988,
      posterPath: "/beetlejuice.jpg",
      crew: { director: "Tim Burton" },
    });

    expect(
      screen.getByRole("img", { name: "Poster von Beetlejuice" }),
    ).toHaveAttribute("src", expect.stringContaining("/beetlejuice.jpg"));
    const card = screen.getByRole("listitem");
    expect(card).toHaveTextContent("Beetlejuice");
    expect(card).toHaveTextContent("1988");
    expect(card).toHaveTextContent("Regie: Tim Burton");
    expect(card).toHaveTextContent("4K Ultra HD • Steelbook");
    expect(card).toHaveTextContent("Ungesehen");
  });

  it("shows the rating instead of Ungesehen when the movie was seen and rated", () => {
    renderCard({
      id: "movie-1",
      status: "collection",
      title: "Beetlejuice",
      watchLogs: [{ date: "2026-02-03" }],
      ratings: { overall: 7.5 },
    });

    const card = screen.getByRole("listitem");
    expect(card).toHaveTextContent("7,5/10");
    expect(card).not.toHaveTextContent("Ungesehen");
  });

  it("never shows undefined for a movie with only the required fields", () => {
    renderCard({ id: "movie-1", status: "collection", title: "Alien" });

    const card = screen.getByRole("listitem");
    expect(card).toHaveTextContent("Alien");
    expect(card).toHaveTextContent("Ungesehen");
    expect(card).not.toHaveTextContent("undefined");
    expect(card).not.toHaveTextContent("Regie");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("tells the list which movie should be deleted", async () => {
    const movie: Movie = {
      id: "movie-1",
      status: "collection",
      title: "Alien",
    };
    const onDelete = renderCard(movie);

    await userEvent.click(screen.getByRole("button", { name: "Löschen" }));

    expect(onDelete).toHaveBeenCalledWith(movie);
  });
});
