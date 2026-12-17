import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SWRConfig } from "swr";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Movie } from "./api";
import MovieForm from "./MovieForm";

function renderForm() {
  // a fresh SWR cache per test, so results do not leak between tests
  return render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MovieForm />
    </SWRConfig>,
  );
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("MovieForm", () => {
  it("shows the error message of the backend when it rejects the movie", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response(JSON.stringify({ error: "Der Titel ist zu lang." }), {
          status: 400,
        }),
    );
    renderForm();

    await userEvent.type(screen.getByLabelText("Titel"), "Beetlejuice");
    await userEvent.selectOptions(screen.getByLabelText("Medium"), "uhd");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Der Titel ist zu lang.",
    );
  });

  it("sends the movie, shows a success message and clears the form", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response(
          JSON.stringify({
            id: "movie-1",
            status: "collection",
            title: "Beetlejuice",
            format: "uhd",
          }),
          { status: 201 },
        ),
    );
    renderForm();

    await userEvent.type(screen.getByLabelText("Titel"), "Beetlejuice");
    await userEvent.selectOptions(screen.getByLabelText("Medium"), "uhd");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(await screen.findByText("Film gespeichert")).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/movies",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          status: "collection",
          title: "Beetlejuice",
          format: "uhd",
          packaging: "",
        }),
      }),
    );
    expect(screen.getByLabelText("Titel")).toHaveValue("");
    expect(screen.getByLabelText("Medium")).toHaveValue("");
  });

  it("fills the form from a TMDB hit and sends the TMDB data when saving", async () => {
    const alien = {
      tmdbId: 348,
      title: "Alien",
      releaseYear: 1979,
      posterPath: "/alien.jpg",
      genres: ["Horror", "Science Fiction"],
      overview: "Im Weltraum hört dich niemand schreien.",
      crew: {
        director: "Ridley Scott",
        cinematography: "Derek Vanlint",
        writer: "Dan O'Bannon",
        editor: "Terry Rawlings",
        productionDesign: "Michael Seymour",
      },
      cast: ["Sigourney Weaver", "Tom Skerritt"],
    };
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input) => {
        const url = String(input);
        if (url.startsWith("/api/tmdb/search")) {
          return Response.json([
            {
              tmdbId: 348,
              title: "Alien",
              releaseYear: 1979,
              posterPath: "/alien.jpg",
            },
          ]);
        }
        if (url === "/api/tmdb/movie/348") return Response.json(alien);
        if (url === "/api/movies") {
          return Response.json({ id: "movie-1" }, { status: 201 });
        }
        return Response.json([]);
      });
    renderForm();

    await userEvent.type(
      screen.getByLabelText("Film bei TMDB suchen"),
      "alien",
    );
    await userEvent.click(
      await screen.findByRole("button", { name: /Alien.*1979/ }),
    );

    expect(await screen.findByAltText("Poster von Alien")).toBeInTheDocument();
    expect(screen.getByLabelText("Titel")).toHaveValue("Alien");
    expect(screen.getByLabelText("Jahr")).toHaveValue(1979);
    expect(screen.getByLabelText("Genre")).toHaveValue(
      "Horror, Science Fiction",
    );

    await userEvent.selectOptions(screen.getByLabelText("Medium"), "bluray");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(await screen.findByText("Film gespeichert")).toBeInTheDocument();
    const post = fetchSpy.mock.calls.find(([url]) => url === "/api/movies");
    expect(JSON.parse(String(post?.[1]?.body))).toEqual({
      status: "collection",
      title: "Alien",
      format: "bluray",
      packaging: "",
      tmdbId: 348,
      releaseYear: 1979,
      posterPath: "/alien.jpg",
      genres: ["Horror", "Science Fiction"],
      crew: alien.crew,
      cast: ["Sigourney Weaver", "Tom Skerritt"],
    });
    expect(screen.queryByAltText("Poster von Alien")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Jahr")).toHaveValue(null);
    expect(screen.getByLabelText("Genre")).toHaveValue("");
  });

  it("sends the year and genres the person typed, also without a TMDB movie", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input) =>
        String(input) === "/api/movies"
          ? Response.json({ id: "movie-1" }, { status: 201 })
          : Response.json([]),
      );
    renderForm();

    await userEvent.type(screen.getByLabelText("Titel"), "Hard Boiled");
    await userEvent.type(screen.getByLabelText("Jahr"), "1992");
    await userEvent.type(screen.getByLabelText("Genre"), "Action, Thriller, ");
    await userEvent.selectOptions(screen.getByLabelText("Medium"), "bluray");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(await screen.findByText("Film gespeichert")).toBeInTheDocument();
    const post = fetchSpy.mock.calls.find(([url]) => url === "/api/movies");
    const sent = JSON.parse(String(post?.[1]?.body));
    expect(sent.releaseYear).toBe(1992);
    expect(sent.genres).toEqual(["Action", "Thriller"]);
    expect(sent).not.toHaveProperty("tmdbId");
  });

  it("fills the crew and cast fields from TMDB and sends what the person changed", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input) => {
        const url = String(input);
        if (url.startsWith("/api/tmdb/search")) {
          return Response.json([{ tmdbId: 348, title: "Alien" }]);
        }
        if (url === "/api/tmdb/movie/348") {
          return Response.json({
            tmdbId: 348,
            title: "Alien",
            genres: [],
            crew: { director: "Ridley Scott", editor: "Terry Rawlings" },
            cast: ["Sigourney Weaver", "Tom Skerritt"],
          });
        }
        if (url === "/api/movies") {
          return Response.json({ id: "movie-1" }, { status: 201 });
        }
        return Response.json([]);
      });
    renderForm();

    await userEvent.type(
      screen.getByLabelText("Film bei TMDB suchen"),
      "alien",
    );
    await userEvent.click(await screen.findByRole("button", { name: /Alien/ }));
    await userEvent.click(await screen.findByText("Crew & Besetzung"));

    expect(screen.getByLabelText("Regie")).toHaveValue("Ridley Scott");
    expect(screen.getByLabelText("Kamera")).toHaveValue("");
    expect(screen.getByLabelText("Besetzung")).toHaveValue(
      "Sigourney Weaver, Tom Skerritt",
    );

    await userEvent.clear(screen.getByLabelText("Regie"));
    await userEvent.type(screen.getByLabelText("Regie"), "R. Scott");
    await userEvent.type(screen.getByLabelText("Kamera"), "Derek Vanlint");
    await userEvent.selectOptions(screen.getByLabelText("Medium"), "dvd");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(await screen.findByText("Film gespeichert")).toBeInTheDocument();
    const post = fetchSpy.mock.calls.find(([url]) => url === "/api/movies");
    const sent = JSON.parse(String(post?.[1]?.body));
    expect(sent.crew).toEqual({
      director: "R. Scott",
      cinematography: "Derek Vanlint",
      editor: "Terry Rawlings",
    });
    expect(sent.cast).toEqual(["Sigourney Weaver", "Tom Skerritt"]);
    expect(screen.getByLabelText("Regie")).toHaveValue("");
  });

  it("warns when the TMDB movie is already in the collection but still allows saving", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
        const url = String(input);
        if (url.startsWith("/api/tmdb/search")) {
          return Response.json([{ tmdbId: 348, title: "Alien" }]);
        }
        if (url === "/api/tmdb/movie/348") {
          return Response.json({
            tmdbId: 348,
            title: "Alien",
            genres: [],
            crew: {},
            cast: [],
          });
        }
        if (init?.method === "POST") {
          return Response.json({ id: "movie-2" }, { status: 201 });
        }
        return Response.json([
          { id: "movie-1", status: "collection", title: "Alien", tmdbId: 348 },
        ]);
      });
    renderForm();

    await userEvent.type(
      screen.getByLabelText("Film bei TMDB suchen"),
      "alien",
    );
    await userEvent.click(await screen.findByRole("button", { name: /Alien/ }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Dieser Film ist schon in deiner Sammlung.",
    );

    await userEvent.selectOptions(screen.getByLabelText("Medium"), "bluray");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(await screen.findByText("Film gespeichert")).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/movies",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("disables the save button while the movie is being saved", async () => {
    let finish: (res: Response) => void = () => {};
    // only the POST stays open, the list requests of the form answer at once
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      if (init?.method !== "POST") return Response.json([]);
      return new Promise<Response>((resolve) => {
        finish = resolve;
      });
    });
    renderForm();

    await userEvent.type(screen.getByLabelText("Titel"), "Beetlejuice");
    await userEvent.selectOptions(screen.getByLabelText("Medium"), "uhd");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(screen.getByRole("button", { name: "Speichert …" })).toBeDisabled();

    finish(new Response(JSON.stringify({ id: "movie-1" }), { status: 201 }));

    expect(await screen.findByText("Film gespeichert")).toBeInTheDocument();
    // the form is empty again, so the button is locked, but it no longer says "Speichert …"
    expect(screen.getByRole("button", { name: "Speichern" })).toBeDisabled();
  });

  it("keeps the save button disabled until there is a title and a medium", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json([]),
    );
    renderForm();
    const button = screen.getByRole("button", { name: "Speichern" });
    expect(button).toBeDisabled();

    await userEvent.type(screen.getByLabelText("Titel"), "   ");
    await userEvent.selectOptions(screen.getByLabelText("Medium"), "uhd");
    // spaces alone are no title
    expect(button).toBeDisabled();

    await userEvent.type(screen.getByLabelText("Titel"), "Beetlejuice");
    expect(button).toBeEnabled();

    await userEvent.selectOptions(screen.getByLabelText("Medium"), "");
    expect(button).toBeDisabled();
  });

  it("tells why the save button is locked until there is a title and a medium", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json([]),
    );
    renderForm();
    const hint = "Zum Speichern bitte Titel und Medium angeben.";
    expect(screen.getByText(hint)).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Titel"), "Beetlejuice");
    expect(screen.getByText(hint)).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText("Medium"), "uhd");
    expect(screen.queryByText(hint)).not.toBeInTheDocument();
  });

  it("hides the success message again after three seconds", async () => {
    // shouldAdvanceTime lets userEvent and the requests run on a fake clock that still ticks
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) =>
      init?.method === "POST"
        ? new Response(JSON.stringify({ id: "movie-1" }), { status: 201 })
        : Response.json([]),
    );
    renderForm();

    await userEvent.type(screen.getByLabelText("Titel"), "Beetlejuice");
    await userEvent.selectOptions(screen.getByLabelText("Medium"), "uhd");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));
    expect(await screen.findByText("Film gespeichert")).toBeInTheDocument();

    await act(() => vi.advanceTimersByTimeAsync(2900));
    expect(screen.getByText("Film gespeichert")).toBeInTheDocument();

    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(screen.queryByText("Film gespeichert")).not.toBeInTheDocument();
  });

  it("puts the focus back into the TMDB search field after saving", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) =>
      init?.method === "POST"
        ? new Response(JSON.stringify({ id: "movie-1" }), { status: 201 })
        : Response.json([]),
    );
    renderForm();

    await userEvent.type(screen.getByLabelText("Titel"), "Beetlejuice");
    await userEvent.selectOptions(screen.getByLabelText("Medium"), "uhd");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(await screen.findByText("Film gespeichert")).toBeInTheDocument();
    expect(screen.getByLabelText("Film bei TMDB suchen")).toHaveFocus();
  });
});

describe("MovieForm when editing", () => {
  const beetlejuice: Movie = {
    id: "movie-1",
    status: "collection",
    title: "Beetlejuice",
    format: "uhd",
    packaging: "steelbook",
    tmdbId: 4011,
    releaseYear: 1988,
    posterPath: "/beetlejuice.jpg",
    genres: ["Fantasy", "Komödie"],
    crew: { director: "Tim Burton" },
    cast: ["Michael Keaton", "Winona Ryder"],
  };

  function renderEditForm() {
    const onSaved = vi.fn();
    const onCancel = vi.fn();
    render(
      <SWRConfig value={{ provider: () => new Map() }}>
        <MovieForm movie={beetlejuice} onSaved={onSaved} onCancel={onCancel} />
      </SWRConfig>,
    );
    return { onSaved, onCancel };
  }

  // PUT answers with the movie, everything else (the list) with an empty list
  function answerPut(status = 200, body: unknown = beetlejuice) {
    return vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (_url, init) =>
        init?.method === "PUT"
          ? Response.json(body, { status })
          : Response.json([]),
      );
  }

  it("starts with the values of the movie and has no heading for a new movie", async () => {
    answerPut();
    renderEditForm();

    expect(
      screen.queryByRole("heading", { name: "Film hinzufügen" }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText("Titel")).toHaveValue("Beetlejuice");
    expect(screen.getByLabelText("Jahr")).toHaveValue(1988);
    expect(screen.getByLabelText("Genre")).toHaveValue("Fantasy, Komödie");
    expect(screen.getByLabelText("Medium")).toHaveValue("uhd");
    expect(screen.getByLabelText(/Verpackung/)).toHaveValue("steelbook");

    await userEvent.click(screen.getByText("Crew & Besetzung"));

    expect(screen.getByLabelText("Regie")).toHaveValue("Tim Burton");
    expect(screen.getByLabelText("Besetzung")).toHaveValue(
      "Michael Keaton, Winona Ryder",
    );
  });

  it("sends the changed movie with PUT, keeps the TMDB data and calls onSaved", async () => {
    const fetchSpy = answerPut();
    const { onSaved } = renderEditForm();

    await userEvent.clear(screen.getByLabelText("Titel"));
    await userEvent.type(screen.getByLabelText("Titel"), "Beetlejuice 2");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    const put = fetchSpy.mock.calls.find(([, init]) => init?.method === "PUT");
    expect(put?.[0]).toBe("/api/movies/movie-1");
    expect(JSON.parse(String(put?.[1]?.body))).toEqual({
      status: "collection",
      title: "Beetlejuice 2",
      format: "uhd",
      packaging: "steelbook",
      tmdbId: 4011,
      posterPath: "/beetlejuice.jpg",
      releaseYear: 1988,
      genres: ["Fantasy", "Komödie"],
      crew: { director: "Tim Burton" },
      cast: ["Michael Keaton", "Winona Ryder"],
    });
  });

  it("leaves out the fields the person cleared, so the backend can remove them", async () => {
    const fetchSpy = answerPut();
    const { onSaved } = renderEditForm();

    await userEvent.clear(screen.getByLabelText("Jahr"));
    await userEvent.clear(screen.getByLabelText("Genre"));
    await userEvent.selectOptions(screen.getByLabelText(/Verpackung/), "");
    await userEvent.click(screen.getByText("Crew & Besetzung"));
    await userEvent.clear(screen.getByLabelText("Regie"));
    await userEvent.clear(screen.getByLabelText("Besetzung"));
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    const put = fetchSpy.mock.calls.find(([, init]) => init?.method === "PUT");
    const sent = JSON.parse(String(put?.[1]?.body));
    expect(sent).not.toHaveProperty("releaseYear");
    expect(sent).not.toHaveProperty("genres");
    expect(sent).not.toHaveProperty("crew");
    expect(sent).not.toHaveProperty("cast");
    expect(sent.packaging).toBe("");
    // what was not touched is still sent
    expect(sent.tmdbId).toBe(4011);
  });

  it("shows the message of the backend and does not call onSaved when the change is rejected", async () => {
    answerPut(400, { error: "Der Titel ist zu lang." });
    const { onSaved } = renderEditForm();

    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Der Titel ist zu lang.",
    );
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("calls onCancel and sends nothing when the person cancels", async () => {
    const fetchSpy = answerPut();
    const { onCancel, onSaved } = renderEditForm();

    await userEvent.click(screen.getByRole("button", { name: "Abbrechen" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSaved).not.toHaveBeenCalled();
    expect(fetchSpy.mock.calls.some(([, init]) => init?.method === "PUT")).toBe(
      false,
    );
  });

  it("takes the poster of a new TMDB hit but keeps the texts of the person", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
        const url = String(input);
        if (url.startsWith("/api/tmdb/search")) {
          return Response.json([{ tmdbId: 348, title: "Alien" }]);
        }
        if (url === "/api/tmdb/movie/348") {
          return Response.json({
            tmdbId: 348,
            title: "Alien",
            posterPath: "/alien.jpg",
            releaseYear: 1979,
            genres: ["Horror"],
            crew: { director: "Ridley Scott" },
            cast: ["Sigourney Weaver"],
          });
        }
        if (init?.method === "PUT") return Response.json(beetlejuice);
        // the list already holds this movie with the same TMDB id: no duplicate hint when editing
        return Response.json([{ ...beetlejuice, tmdbId: 348 }]);
      });
    renderEditForm();

    await userEvent.type(
      screen.getByLabelText("Film bei TMDB suchen"),
      "alien",
    );
    await userEvent.click(await screen.findByRole("button", { name: /Alien/ }));

    expect(await screen.findByAltText("Poster von Alien")).toBeInTheDocument();
    expect(screen.getByLabelText("Titel")).toHaveValue("Beetlejuice");
    expect(screen.getByLabelText("Jahr")).toHaveValue(1988);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    const put = await vi.waitFor(() => {
      const call = fetchSpy.mock.calls.find(
        ([, init]) => init?.method === "PUT",
      );
      expect(call).toBeDefined();
      return call;
    });
    const sent = JSON.parse(String(put?.[1]?.body));
    expect(sent.tmdbId).toBe(348);
    expect(sent.posterPath).toBe("/alien.jpg");
    expect(sent.title).toBe("Beetlejuice");
    expect(sent.releaseYear).toBe(1988);
    expect(sent.crew).toEqual({ director: "Tim Burton" });
  });

  it("keeps the old poster when the chosen TMDB hit has no poster", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
        const url = String(input);
        if (url.startsWith("/api/tmdb/search")) {
          return Response.json([{ tmdbId: 348, title: "Alien" }]);
        }
        if (url === "/api/tmdb/movie/348") {
          return Response.json({
            tmdbId: 348,
            title: "Alien",
            genres: [],
            crew: {},
            cast: [],
          });
        }
        if (init?.method === "PUT") return Response.json(beetlejuice);
        return Response.json([]);
      });
    renderEditForm();

    await userEvent.type(
      screen.getByLabelText("Film bei TMDB suchen"),
      "alien",
    );
    await userEvent.click(await screen.findByRole("button", { name: /Alien/ }));
    await vi.waitFor(() =>
      expect(fetchSpy.mock.calls.map(([url]) => String(url))).toContain(
        "/api/tmdb/movie/348",
      ),
    );
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    const put = await vi.waitFor(() => {
      const call = fetchSpy.mock.calls.find(
        ([, init]) => init?.method === "PUT",
      );
      expect(call).toBeDefined();
      return call;
    });
    const sent = JSON.parse(String(put?.[1]?.body));
    expect(sent.tmdbId).toBe(348);
    expect(sent.posterPath).toBe("/beetlejuice.jpg");
  });
});
