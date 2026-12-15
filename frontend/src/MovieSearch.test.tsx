import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import MovieSearch from "./MovieSearch";

afterEach(() => {
  vi.restoreAllMocks();
});

const alienHits = [
  { tmdbId: 348, title: "Alien", releaseYear: 1979, posterPath: "/alien.jpg" },
];

describe("MovieSearch", () => {
  it("searches once after typing and shows the hits with title and year", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => Response.json(alienHits));
    render(<MovieSearch onSelect={() => {}} />);

    await userEvent.type(
      screen.getByLabelText("Film bei TMDB suchen"),
      "alien",
    );

    expect(
      await screen.findByRole("button", { name: /Alien.*1979/ }),
    ).toBeInTheDocument();
    // five keystrokes, but only one request: that is the debounce
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith("/api/tmdb/search?q=alien");
  });

  it("tells the parent the TMDB id of the clicked hit", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json(alienHits),
    );
    const onSelect = vi.fn();
    render(<MovieSearch onSelect={onSelect} />);

    await userEvent.type(
      screen.getByLabelText("Film bei TMDB suchen"),
      "alien",
    );
    await userEvent.click(
      await screen.findByRole("button", { name: /Alien.*1979/ }),
    );

    expect(onSelect).toHaveBeenCalledWith(348);
  });

  it("shows at most five hits, so the form does not move far down", async () => {
    const manyHits = Array.from({ length: 8 }, (_, i) => ({
      tmdbId: i + 1,
      title: `Film ${i + 1}`,
      releaseYear: 2000 + i,
    }));
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json(manyHits),
    );
    render(<MovieSearch onSelect={() => {}} />);

    await userEvent.type(screen.getByLabelText("Film bei TMDB suchen"), "film");

    expect(await screen.findByRole("button", { name: /Film 1/ })).toBeVisible();
    expect(screen.getAllByRole("button")).toHaveLength(5);
  });

  it("clears the search field and the hits after a hit was clicked", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json(alienHits),
    );
    render(<MovieSearch onSelect={() => {}} />);

    await userEvent.type(
      screen.getByLabelText("Film bei TMDB suchen"),
      "alien",
    );
    await userEvent.click(
      await screen.findByRole("button", { name: /Alien.*1979/ }),
    );

    expect(screen.getByLabelText("Film bei TMDB suchen")).toHaveValue("");
    expect(
      screen.queryByRole("button", { name: /Alien.*1979/ }),
    ).not.toBeInTheDocument();
  });

  it("shows the error message of the backend when the search fails", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json(
        { error: "TMDB ist gerade nicht erreichbar." },
        { status: 502 },
      ),
    );
    render(<MovieSearch onSelect={() => {}} />);

    await userEvent.type(
      screen.getByLabelText("Film bei TMDB suchen"),
      "alien",
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "TMDB ist gerade nicht erreichbar.",
    );
  });

  it("shows the hint to type the title by hand only when a search found nothing", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json([]),
    );
    render(<MovieSearch onSelect={() => {}} />);
    expect(screen.queryByText(/Nichts gefunden/)).not.toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText("Film bei TMDB suchen"),
      "qqzzxxyy",
    );

    expect(await screen.findByText(/Nichts gefunden/)).toBeInTheDocument();
  });

  it("removes the hint again when the search field is emptied", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json([]),
    );
    render(<MovieSearch onSelect={() => {}} />);
    const field = screen.getByLabelText("Film bei TMDB suchen");

    await userEvent.type(field, "qqzzxxyy");
    expect(await screen.findByText(/Nichts gefunden/)).toBeInTheDocument();

    await userEvent.clear(field);

    expect(screen.queryByText(/Nichts gefunden/)).not.toBeInTheDocument();
  });

  it("shows no hint when a later search fails instead of finding nothing", async () => {
    // the first search finds nothing, the second one fails
    vi.spyOn(globalThis, "fetch")
      .mockImplementationOnce(async () => Response.json([]))
      .mockImplementation(async () =>
        Response.json(
          { error: "TMDB ist gerade nicht erreichbar." },
          { status: 502 },
        ),
      );
    render(<MovieSearch onSelect={() => {}} />);
    const field = screen.getByLabelText("Film bei TMDB suchen");

    await userEvent.type(field, "qqzzxxyy");
    expect(await screen.findByText(/Nichts gefunden/)).toBeInTheDocument();

    await userEvent.type(field, "z");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "TMDB ist gerade nicht erreichbar.",
    );
    expect(screen.queryByText(/Nichts gefunden/)).not.toBeInTheDocument();
  });
});
