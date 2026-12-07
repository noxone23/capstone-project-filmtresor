import { render, screen } from "@testing-library/react";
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
