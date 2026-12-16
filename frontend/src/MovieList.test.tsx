import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { SWRConfig } from "swr";
import { afterEach, describe, expect, it, vi } from "vitest";
import MovieList from "./MovieList";

function renderList() {
  // a fresh SWR cache per test, so results do not leak between tests
  // the empty collection links to the new entry, so the list needs a router
  return render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MemoryRouter>
        <MovieList />
      </MemoryRouter>
    </SWRConfig>,
  );
}

function answerWith(status: number, body: unknown) {
  return vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(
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

  it("links from the empty collection to the new entry", async () => {
    answerWith(200, []);
    renderList();

    const link = await screen.findByRole("link", {
      name: "Neuen Eintrag anlegen",
    });

    expect(link).toHaveAttribute("href", "/");
  });
});

describe("MovieList filters", () => {
  const movies = [
    { id: "movie-2", status: "collection", title: "Heat", format: "bluray" },
    {
      id: "movie-1",
      status: "collection",
      title: "Beetlejuice",
      format: "uhd",
    },
  ];

  it("filters while typing and does not ask the backend again", async () => {
    const fetchSpy = answerWith(200, movies);
    renderList();
    await screen.findAllByRole("listitem");

    await userEvent.type(screen.getByLabelText("Suche"), "heat");

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent("Heat");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("filters by format", async () => {
    answerWith(200, movies);
    renderList();
    await screen.findAllByRole("listitem");

    await userEvent.selectOptions(screen.getByLabelText("Format"), "uhd");

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent("Beetlejuice");
  });

  it("shows how many of the movies the filters show", async () => {
    answerWith(200, movies);
    renderList();
    await screen.findAllByRole("listitem");

    expect(screen.getByText("2 von 2 Filmen")).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Suche"), "heat");

    expect(screen.getByText("1 von 2 Filmen")).toBeInTheDocument();
  });

  it("counts the active filters at the filter button and drops the count with the reset", async () => {
    answerWith(200, movies);
    renderList();
    await screen.findAllByRole("listitem");

    expect(screen.getByRole("button", { name: "Filter" })).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Suche"), "heat");
    await userEvent.selectOptions(screen.getByLabelText("Format"), "bluray");

    expect(
      screen.getByRole("button", { name: "Filter (2)" }),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Filter zurücksetzen" }),
    );

    expect(screen.getByRole("button", { name: "Filter" })).toBeInTheDocument();
  });

  it("says that nothing was found and brings all movies back with the reset", async () => {
    answerWith(200, movies);
    renderList();
    await screen.findAllByRole("listitem");

    await userEvent.type(screen.getByLabelText("Suche"), "zzz");

    expect(screen.getByText("Keine Filme gefunden")).toBeInTheDocument();
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Filter zurücksetzen" }),
    );

    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByLabelText("Suche")).toHaveValue("");
  });
});

describe("MovieList detail modal", () => {
  const movies = [
    { id: "movie-2", status: "collection", title: "Heat", format: "bluray" },
    {
      id: "movie-1",
      status: "collection",
      title: "Beetlejuice",
      format: "uhd",
      releaseYear: 1988,
      crew: { director: "Tim Burton" },
    },
  ];

  // GET answers the list, DELETE answers with the given status,
  // the list after a delete can arrive later, like over a slow connection
  function answerDeleteWith(status: number, body?: unknown, listDelay = 0) {
    let list = movies;
    let deleted = false;
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (_input, init) => {
        if (init?.method === "DELETE") {
          deleted = true;
          if (status === 204) list = list.filter((m) => m.id !== "movie-1");
          return new Response(body ? JSON.stringify(body) : null, { status });
        }
        if (deleted && listDelay) {
          await new Promise((resolve) => setTimeout(resolve, listDelay));
        }
        return new Response(JSON.stringify(list), { status: 200 });
      });
    return fetchSpy;
  }

  // the title of the card is the button that opens the modal
  async function openBeetlejuice() {
    await userEvent.click(
      await screen.findByRole("button", { name: "Beetlejuice" }),
    );
    return screen.getByRole("dialog", { name: "Beetlejuice" });
  }

  it("opens the details of the movie with a click on its card", async () => {
    answerDeleteWith(204);
    renderList();

    const modal = await openBeetlejuice();

    expect(
      within(modal).getByRole("heading", { level: 2, name: "Beetlejuice" }),
    ).toBeInTheDocument();
    expect(within(modal).getByText("1988")).toBeInTheDocument();
    expect(within(modal).getByText("Tim Burton")).toBeInTheDocument();
  });

  it("closes the details with Esc and keeps the list", async () => {
    answerDeleteWith(204);
    renderList();
    await openBeetlejuice();

    await userEvent.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("closes only the confirmation with Esc, a second Esc closes the details", async () => {
    answerDeleteWith(204);
    renderList();
    const modal = await openBeetlejuice();
    await userEvent.click(
      within(modal).getByRole("button", { name: "Löschen" }),
    );
    expect(
      screen.getByRole("dialog", { name: "Film löschen" }),
    ).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");

    expect(
      screen.queryByRole("dialog", { name: "Film löschen" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("dialog", { name: "Beetlejuice" }),
    ).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks for confirmation with the title before anything is deleted", async () => {
    const fetchSpy = answerDeleteWith(204);
    renderList();
    const modal = await openBeetlejuice();

    await userEvent.click(
      within(modal).getByRole("button", { name: "Löschen" }),
    );

    expect(
      screen.getByRole("dialog", { name: "Film löschen" }),
    ).toHaveTextContent("Beetlejuice");
    expect(fetchSpy).not.toHaveBeenCalledWith(
      "/api/movies/movie-1",
      expect.anything(),
    );
  });

  it("deletes the movie after the confirmation, closes the modal and removes it from the list", async () => {
    const fetchSpy = answerDeleteWith(204);
    renderList();
    const modal = await openBeetlejuice();

    await userEvent.click(
      within(modal).getByRole("button", { name: "Löschen" }),
    );
    await userEvent.click(
      within(screen.getByRole("dialog", { name: "Film löschen" })).getByRole(
        "button",
        { name: "Löschen" },
      ),
    );

    expect(fetchSpy).toHaveBeenCalledWith("/api/movies/movie-1", {
      method: "DELETE",
    });
    await waitFor(() =>
      expect(screen.queryByText(/Beetlejuice/)).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText(/Heat/)).toBeInTheDocument();
  });

  it("puts the focus on the movie count after deleting, because the card that opened the details is gone", async () => {
    answerDeleteWith(204, undefined, 100);
    renderList();
    const modal = await openBeetlejuice();

    await userEvent.click(
      within(modal).getByRole("button", { name: "Löschen" }),
    );
    await userEvent.click(
      within(screen.getByRole("dialog", { name: "Film löschen" })).getByRole(
        "button",
        { name: "Löschen" },
      ),
    );

    await waitFor(() =>
      expect(screen.getByText("1 von 1 Filmen")).toHaveFocus(),
    );
  });

  it("puts the focus on the empty hint after the last movie was deleted, because there is no movie count", async () => {
    let deleted = false;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_input, init) => {
      if (init?.method === "DELETE") {
        deleted = true;
        return new Response(null, { status: 204 });
      }
      const list = deleted ? [] : movies.filter((m) => m.id === "movie-1");
      return new Response(JSON.stringify(list), { status: 200 });
    });
    renderList();
    const modal = await openBeetlejuice();

    await userEvent.click(
      within(modal).getByRole("button", { name: "Löschen" }),
    );
    await userEvent.click(
      within(screen.getByRole("dialog", { name: "Film löschen" })).getByRole(
        "button",
        { name: "Löschen" },
      ),
    );

    await waitFor(() =>
      expect(
        screen.getByText("Noch keine Filme in der Sammlung."),
      ).toHaveFocus(),
    );
  });

  it("keeps the focus inside the question with Tab and Shift+Tab while it is open", async () => {
    answerDeleteWith(204);
    renderList();
    const modal = await openBeetlejuice();
    await userEvent.click(
      within(modal).getByRole("button", { name: "Löschen" }),
    );
    const question = screen.getByRole("dialog", { name: "Film löschen" });
    const remove = within(question).getByRole("button", { name: "Löschen" });
    const cancel = within(question).getByRole("button", { name: "Abbrechen" });

    await userEvent.tab();
    expect(remove).toHaveFocus();
    await userEvent.tab();
    expect(cancel).toHaveFocus();
    await userEvent.tab();
    expect(remove).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(cancel).toHaveFocus();
  });

  it("keeps the movie and shows the message when deleting fails", async () => {
    answerDeleteWith(404, { error: "Film nicht gefunden." });
    renderList();
    const modal = await openBeetlejuice();

    await userEvent.click(
      within(modal).getByRole("button", { name: "Löschen" }),
    );
    await userEvent.click(
      within(screen.getByRole("dialog", { name: "Film löschen" })).getByRole(
        "button",
        { name: "Löschen" },
      ),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Film nicht gefunden.",
    );
    expect(
      within(screen.getByRole("list")).getByText(/Beetlejuice/),
    ).toBeInTheDocument();
  });
});
