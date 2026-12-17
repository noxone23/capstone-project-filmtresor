import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Movie } from "./api";
import MoviePoster from "./MoviePoster";

const alien: Movie = {
  id: "movie-1",
  status: "collection",
  title: "Alien",
  posterPath: "/alien.jpg",
};

describe("MoviePoster", () => {
  it("shows the poster with its alt text and no placeholder", () => {
    const { container } = render(<MoviePoster movie={alien} />);

    expect(
      screen.getByRole("img", { name: "Poster von Alien" }),
    ).toHaveAttribute("src", expect.stringContaining("/alien.jpg"));
    expect(container.querySelector(".poster-placeholder")).toBeNull();
  });

  it("shows the placeholder when the movie has no poster", () => {
    const { container } = render(
      <MoviePoster movie={{ ...alien, posterPath: undefined }} />,
    );

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.querySelector(".poster-placeholder")).toHaveTextContent(
      "A",
    );
  });

  it("swaps the poster for the placeholder when the image cannot be loaded", () => {
    const { container } = render(<MoviePoster movie={alien} />);

    fireEvent.error(screen.getByRole("img", { name: "Poster von Alien" }));

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.querySelector(".poster-placeholder")).toHaveTextContent(
      "A",
    );
  });

  it("tries a new poster again after the old one failed", () => {
    const { rerender } = render(<MoviePoster movie={alien} />);
    fireEvent.error(screen.getByRole("img", { name: "Poster von Alien" }));

    rerender(<MoviePoster movie={{ ...alien, posterPath: "/aliens.jpg" }} />);

    expect(
      screen.getByRole("img", { name: "Poster von Alien" }),
    ).toHaveAttribute("src", expect.stringContaining("/aliens.jpg"));
  });
});
