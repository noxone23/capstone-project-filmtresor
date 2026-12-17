import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Movie } from "./api";
import MovieDetails from "./MovieDetails";

const fullMovie: Movie = {
  id: "movie-1",
  status: "collection",
  title: "Evil Dead",
  format: "uhd",
  packaging: "steelbook",
  releaseYear: 1981,
  posterPath: "/evil-dead.jpg",
  genres: ["Horror", "Fantasy"],
  crew: {
    director: "Sam Raimi",
    cinematography: "Tim Philo",
    writer: "Rob Tapert",
    editor: "Edna Ruth Paul",
    productionDesign: "Randy Bennett",
  },
  cast: ["Bruce Campbell", "Ellen Sandweiss"],
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("MovieDetails", () => {
  it("shows poster, year, badges, genres, crew and cast", () => {
    render(
      <MovieDetails movie={fullMovie} onDeleted={vi.fn()} onEdit={vi.fn()} />,
    );

    expect(
      screen.getByRole("img", { name: "Poster von Evil Dead" }),
    ).toHaveAttribute("src", expect.stringContaining("/evil-dead.jpg"));
    for (const text of [
      "1981",
      "4K Ultra HD",
      "Steelbook",
      "Horror • Fantasy",
      "Regie",
      "Sam Raimi",
      "Kamera",
      "Tim Philo",
      "Drehbuch",
      "Rob Tapert",
      "Schnitt",
      "Edna Ruth Paul",
      "Szenenbild",
      "Randy Bennett",
      "Besetzung",
      "Bruce Campbell, Ellen Sandweiss",
    ]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  describe("a long cast", () => {
    const actors = [
      "Hugh Jackman",
      "Kate Beckinsale",
      "Richard Roxburgh",
      "Josie Maran",
      "David Wenham",
      "Shuler Hensley",
      "Elena Anaya",
      "Will Kemp",
      "Kevin J. O'Connor",
      "Alun Armstrong",
    ];
    const firstFour = actors.slice(0, 4).join(", ");

    function renderWithCast(cast: string[]) {
      render(
        <MovieDetails
          movie={{ ...fullMovie, cast }}
          onDeleted={vi.fn()}
          onEdit={vi.fn()}
        />,
      );
    }

    it("shows the first four names and how many more there are", () => {
      renderWithCast(actors);

      expect(screen.getByText(firstFour)).toBeInTheDocument();
      expect(screen.queryByText(/Will Kemp/)).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "+ 6 weitere (Mehr anzeigen)" }),
      ).toHaveAttribute("aria-expanded", "false");
    });

    it("shows all names with the button and hides them again with a second click", async () => {
      renderWithCast(actors);

      await userEvent.click(
        screen.getByRole("button", { name: "+ 6 weitere (Mehr anzeigen)" }),
      );

      expect(screen.getByText(actors.join(", "))).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Weniger anzeigen" }),
      ).toHaveAttribute("aria-expanded", "true");

      await userEvent.click(
        screen.getByRole("button", { name: "Weniger anzeigen" }),
      );

      expect(screen.getByText(firstFour)).toBeInTheDocument();
      expect(screen.queryByText(/Will Kemp/)).not.toBeInTheDocument();
    });

    it("has no button when all names fit", () => {
      renderWithCast(actors.slice(0, 4));

      expect(screen.getByText(firstFour)).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /weitere|anzeigen/ }),
      ).not.toBeInTheDocument();
    });
  });

  it("does not show missing details, not even as empty fields or undefined", () => {
    const { container } = render(
      <MovieDetails
        movie={{ id: "movie-1", status: "collection", title: "Alien" }}
        onDeleted={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    expect(container).not.toHaveTextContent("undefined");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    for (const label of [
      "Regie",
      "Kamera",
      "Drehbuch",
      "Schnitt",
      "Szenenbild",
      "Besetzung",
    ]) {
      expect(screen.queryByText(label)).not.toBeInTheDocument();
    }
  });

  it("shows a placeholder instead of a poster when the movie has none", () => {
    const { container } = render(
      <MovieDetails
        movie={{ id: "movie-1", status: "collection", title: "Alien" }}
        onDeleted={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    expect(container.querySelector(".poster-placeholder")).toHaveTextContent(
      "A",
    );
  });

  it("shows no placeholder when the movie has a poster", () => {
    const { container } = render(
      <MovieDetails movie={fullMovie} onDeleted={vi.fn()} onEdit={vi.fn()} />,
    );

    expect(container.querySelector(".poster-placeholder")).toBeNull();
  });

  it("shows only the crew that exists and no cast when the list is empty", () => {
    render(
      <MovieDetails
        movie={{
          id: "movie-1",
          status: "collection",
          title: "Alien",
          genres: [],
          crew: { director: "Ridley Scott" },
          cast: [],
        }}
        onDeleted={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    expect(screen.getByText("Regie")).toBeInTheDocument();
    expect(screen.getByText("Ridley Scott")).toBeInTheDocument();
    expect(screen.queryByText("Kamera")).not.toBeInTheDocument();
    expect(screen.queryByText("Besetzung")).not.toBeInTheDocument();
  });
});

describe("MovieDetails deleting", () => {
  // DELETE answers with the given status
  function answerDeleteWith(status: number, body?: unknown) {
    return vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(
        async () =>
          new Response(body ? JSON.stringify(body) : null, { status }),
      );
  }

  it("asks for confirmation with the title before anything is deleted", async () => {
    const fetchSpy = answerDeleteWith(204);
    render(
      <MovieDetails movie={fullMovie} onDeleted={vi.fn()} onEdit={vi.fn()} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Löschen" }));

    expect(
      screen.getByRole("dialog", { name: "Film löschen" }),
    ).toHaveTextContent("Evil Dead");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("deletes the movie after the confirmation and tells the list", async () => {
    const fetchSpy = answerDeleteWith(204);
    const onDeleted = vi.fn();
    render(
      <MovieDetails movie={fullMovie} onDeleted={onDeleted} onEdit={vi.fn()} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Löschen" }));
    await userEvent.click(
      within(screen.getByRole("dialog", { name: "Film löschen" })).getByRole(
        "button",
        { name: "Löschen" },
      ),
    );

    expect(fetchSpy).toHaveBeenCalledWith("/api/movies/movie-1", {
      method: "DELETE",
    });
    expect(onDeleted).toHaveBeenCalledTimes(1);
  });

  it("shows the message and does not tell the list when deleting fails", async () => {
    answerDeleteWith(404, { error: "Film nicht gefunden." });
    const onDeleted = vi.fn();
    render(
      <MovieDetails movie={fullMovie} onDeleted={onDeleted} onEdit={vi.fn()} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Löschen" }));
    await userEvent.click(
      within(screen.getByRole("dialog", { name: "Film löschen" })).getByRole(
        "button",
        { name: "Löschen" },
      ),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Film nicht gefunden.",
    );
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it("does not show an old error again when the question is opened a second time", async () => {
    answerDeleteWith(404, { error: "Film nicht gefunden." });
    render(
      <MovieDetails movie={fullMovie} onDeleted={vi.fn()} onEdit={vi.fn()} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Löschen" }));
    const dialog = screen.getByRole("dialog", { name: "Film löschen" });
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Löschen" }),
    );
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Abbrechen" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Löschen" }));

    expect(
      screen.getByRole("dialog", { name: "Film löschen" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("MovieDetails editing", () => {
  it("has an Edit button that tells the list once and changes nothing else", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const onEdit = vi.fn();
    render(
      <MovieDetails movie={fullMovie} onDeleted={vi.fn()} onEdit={onEdit} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Bearbeiten" }));

    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("MovieDetails with a broken poster", () => {
  it("shows the placeholder when the poster cannot be loaded", () => {
    const { container } = render(
      <MovieDetails movie={fullMovie} onDeleted={vi.fn()} onEdit={vi.fn()} />,
    );

    fireEvent.error(screen.getByRole("img", { name: "Poster von Evil Dead" }));

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.querySelector(".poster-placeholder")).toHaveTextContent(
      "E",
    );
  });
});
