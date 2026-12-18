import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Movie } from "./api";
import MovieCard from "./MovieCard";

function renderCard(movie: Movie, onOpen = vi.fn()) {
  // a card is a list item, so it needs a list around it
  render(
    <ul>
      <MovieCard movie={movie} onOpen={onOpen} />
    </ul>,
  );
  return onOpen;
}

describe("MovieCard", () => {
  it("shows poster, title, year and director in one line and the short badge on the poster", () => {
    renderCard({
      id: "movie-1",
      status: "collection",
      title: "Beetlejuice",
      format: "uhd",
      packaging: "collectors",
      releaseYear: 1988,
      posterPath: "/beetlejuice.jpg",
      crew: { director: "Tim Burton" },
    });

    expect(
      screen.getByRole("img", { name: "Poster von Beetlejuice" }),
    ).toHaveAttribute("src", expect.stringContaining("/beetlejuice.jpg"));
    const card = screen.getByRole("listitem");
    expect(card).toHaveTextContent("Beetlejuice");
    expect(card).toHaveTextContent("1988 • Tim Burton");
    expect(card).not.toHaveTextContent("Regie:");
    expect(card).not.toHaveTextContent("Jahr:");
    expect(screen.getByText("4K")).toBeInTheDocument();
    expect(screen.getByText("Collector's")).toBeInTheDocument();
  });

  it("keeps the full names of format and packaging in the title of their badges", () => {
    renderCard({
      id: "movie-1",
      status: "collection",
      title: "Beetlejuice",
      format: "uhd",
      packaging: "collectors",
    });

    expect(screen.getByText("4K")).toHaveAttribute("title", "4K Ultra HD");
    expect(screen.getByText("Collector's")).toHaveAttribute(
      "title",
      "Collector's Edition",
    );
  });

  it("uses the normal name when a format or packaging has no short name", () => {
    renderCard({
      id: "movie-1",
      status: "collection",
      title: "Beetlejuice",
      format: "bluray",
      packaging: "steelbook",
    });

    expect(screen.getByText("Blu-ray")).toBeInTheDocument();
    expect(screen.getByText("Steelbook")).toBeInTheDocument();
  });

  it("shows format and packaging as two separate badges, so neither one is cut off", () => {
    renderCard({
      id: "movie-1",
      status: "collection",
      title: "Beetlejuice",
      format: "bluray",
      packaging: "mediabook",
    });

    const format = screen.getByText("Blu-ray");
    const packaging = screen.getByText("Mediabook");
    expect(format).not.toBe(packaging);
    expect(format.parentElement).toBe(packaging.parentElement);
    expect(screen.getByRole("listitem")).not.toHaveTextContent("•");
  });

  it("shows only one badge when only the format or only the packaging is set", () => {
    renderCard({
      id: "movie-1",
      status: "collection",
      title: "Beetlejuice",
      packaging: "steelbook",
    });

    expect(screen.getByText("Steelbook")).toBeInTheDocument();
    expect(screen.getByText("Steelbook").parentElement?.children).toHaveLength(
      1,
    );
  });

  it("shows only the year or only the director without a stray separator", () => {
    renderCard({
      id: "movie-1",
      status: "collection",
      title: "Beetlejuice",
      releaseYear: 1988,
    });

    expect(screen.getByText("1988")).toBeInTheDocument();
    expect(screen.getByRole("listitem")).not.toHaveTextContent("•");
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

  it("says Nicht bewertet for a seen movie without a rating", () => {
    renderCard({
      id: "movie-1",
      status: "collection",
      title: "Beetlejuice",
      watchLogs: [{ date: "2026-02-03" }],
    });

    expect(screen.getByRole("listitem")).toHaveTextContent("Nicht bewertet");
  });

  it("marks an unseen movie on the poster and shows no rating line for it", () => {
    renderCard({ id: "movie-1", status: "collection", title: "Alien" });

    const pill = screen.getByText("Ungesehen");
    expect(pill.closest(".poster-wrap")).not.toBeNull();
    expect(screen.getByRole("listitem")).not.toHaveTextContent(
      "Nicht bewertet",
    );
  });

  it("never shows undefined for a movie with only the required fields", () => {
    renderCard({ id: "movie-1", status: "collection", title: "Alien" });

    const card = screen.getByRole("listitem");
    expect(card).toHaveTextContent("Alien");
    expect(card).not.toHaveTextContent("undefined");
    expect(card).not.toHaveTextContent("Regie");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("shows a placeholder instead of a poster when the movie has none", () => {
    renderCard({ id: "movie-1", status: "collection", title: "Alien" });

    expect(document.querySelector(".poster-placeholder")).toHaveTextContent(
      "A",
    );
  });

  it("shows no placeholder when the movie has a poster", () => {
    renderCard({
      id: "movie-1",
      status: "collection",
      title: "Alien",
      posterPath: "/alien.jpg",
    });

    expect(document.querySelector(".poster-placeholder")).toBeNull();
  });

  it("tells the list which movie should be opened and has no delete button", async () => {
    const movie: Movie = {
      id: "movie-1",
      status: "collection",
      title: "Alien",
    };
    const onOpen = renderCard(movie);

    await userEvent.click(screen.getByRole("button", { name: "Alien" }));

    expect(onOpen).toHaveBeenCalledWith(movie);
    expect(
      screen.queryByRole("button", { name: /Löschen/ }),
    ).not.toBeInTheDocument();
  });
});

describe("MovieCard with a broken poster", () => {
  it("shows the placeholder when the poster cannot be loaded", () => {
    renderCard({
      id: "movie-1",
      status: "collection",
      title: "Alien",
      posterPath: "/gone.jpg",
    });

    fireEvent.error(screen.getByRole("img", { name: "Poster von Alien" }));

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(document.querySelector(".poster-placeholder")).toHaveTextContent(
      "A",
    );
  });
});
