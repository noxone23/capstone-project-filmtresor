import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SWRConfig } from "swr";
import { afterEach, describe, expect, it, vi } from "vitest";
import MovieList from "./MovieList";

function renderList() {
  // a fresh SWR cache per test, so results do not leak between tests
  return render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MovieList />
    </SWRConfig>,
  );
}

function answerWith(status: number, body: unknown) {
  vi.spyOn(globalThis, "fetch").mockImplementation(
    async () => new Response(JSON.stringify(body), { status }),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("MovieList", () => {
  it("shows a loading message until the movies have arrived", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      () => new Promise<Response>(() => {}),
    );
    renderList();

    expect(await screen.findByText("Lädt …")).toBeInTheDocument();
  });

  it("shows an error when the movies cannot be loaded", async () => {
    answerWith(500, { error: "Internal server error" });
    renderList();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Die Filme konnten nicht geladen werden.",
    );
  });

  it("shows a hint when the collection is empty", async () => {
    answerWith(200, []);
    renderList();

    expect(
      await screen.findByText("Noch keine Filme in der Sammlung."),
    ).toBeInTheDocument();
  });

  it("lists the movies with title and format in the given order", async () => {
    answerWith(200, [
      { id: "movie-2", status: "collection", title: "Heat", format: "bluray" },
      {
        id: "movie-1",
        status: "collection",
        title: "Beetlejuice",
        format: "uhd",
      },
    ]);
    renderList();

    const items = await screen.findAllByRole("listitem");

    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Heat");
    expect(items[0]).toHaveTextContent("Blu-ray");
    expect(items[1]).toHaveTextContent("Beetlejuice");
    expect(items[1]).toHaveTextContent("4K Ultra HD");
  });
});

describe("MovieList deleting", () => {
  const movies = [
    { id: "movie-2", status: "collection", title: "Heat", format: "bluray" },
    {
      id: "movie-1",
      status: "collection",
      title: "Beetlejuice",
      format: "uhd",
    },
  ];

  // GET answers the list, DELETE answers with the given status
  function answerDeleteWith(status: number, body?: unknown) {
    let list = movies;
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (_input, init) => {
        if (init?.method === "DELETE") {
          if (status === 204) list = list.filter((m) => m.id !== "movie-1");
          return new Response(body ? JSON.stringify(body) : null, { status });
        }
        return new Response(JSON.stringify(list), { status: 200 });
      });
    return fetchSpy;
  }

  it("asks for confirmation with the title before anything is deleted", async () => {
    const fetchSpy = answerDeleteWith(204);
    renderList();

    const buttons = await screen.findAllByRole("button", { name: "Löschen" });
    await userEvent.click(buttons[1]);

    expect(screen.getByRole("dialog")).toHaveTextContent("Beetlejuice");
    expect(fetchSpy).not.toHaveBeenCalledWith(
      "/api/movies/movie-1",
      expect.anything(),
    );
  });

  it("deletes the movie after the confirmation and removes it from the list", async () => {
    const fetchSpy = answerDeleteWith(204);
    renderList();

    const buttons = await screen.findAllByRole("button", { name: "Löschen" });
    await userEvent.click(buttons[1]);
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Löschen",
      }),
    );

    expect(fetchSpy).toHaveBeenCalledWith("/api/movies/movie-1", {
      method: "DELETE",
    });
    await waitFor(() =>
      expect(screen.queryByText(/Beetlejuice/)).not.toBeInTheDocument(),
    );
    expect(screen.getByText(/Heat/)).toBeInTheDocument();
  });

  it("keeps the movie and shows the message when deleting fails", async () => {
    answerDeleteWith(404, { error: "Film nicht gefunden." });
    renderList();

    const buttons = await screen.findAllByRole("button", { name: "Löschen" });
    await userEvent.click(buttons[1]);
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Löschen",
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Film nicht gefunden.",
    );
    expect(
      within(screen.getByRole("list")).getByText(/Beetlejuice/),
    ).toBeInTheDocument();
  });
});
