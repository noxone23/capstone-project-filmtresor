import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SWRConfig } from "swr";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { authClient } from "./auth";

vi.mock("./auth", () => ({
  authClient: { signIn: { social: vi.fn() }, signOut: vi.fn() },
}));

const user = {
  name: "Ada",
  email: "ada@example.com",
  image: "https://example.com/ada.png",
};

// what GET /api/me answers, the tests change it to simulate login and logout
let me: { status: number; body?: unknown } | "network-error";
// what GET /api/movies answers, POST /api/movies adds a movie to it
let movies: unknown[];

function renderApp() {
  // a fresh SWR cache per test, so results do not leak between tests
  return render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <App />
    </SWRConfig>,
  );
}

beforeEach(() => {
  me = { status: 401 };
  movies = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    // the movie routes have their own URL, only /api/me answers with the user
    if (String(input).startsWith("/api/movies")) {
      if (init?.method === "POST") {
        const movie = {
          id: "movie-1",
          status: "collection",
          title: "Beetlejuice",
          format: "uhd",
        };
        movies = [movie];
        return new Response(JSON.stringify(movie), { status: 201 });
      }
      return new Response(JSON.stringify(movies), { status: 200 });
    }
    if (me === "network-error") throw new TypeError("Failed to fetch");
    return new Response(JSON.stringify(me.body ?? {}), { status: me.status });
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.mocked(authClient.signIn.social).mockReset();
  vi.mocked(authClient.signOut).mockReset();
});

describe("App", () => {
  it("renders the app title", async () => {
    renderApp();

    expect(
      await screen.findByRole("heading", { name: "Filmtresor" }),
    ).toBeInTheDocument();
  });

  it("shows the TMDB logo and the attribution text required by TMDB", async () => {
    renderApp();

    expect(await screen.findByAltText("TMDB")).toBeInTheDocument();
    expect(
      screen.getByText(
        "This product uses the TMDB API but is not endorsed or certified by TMDB.",
      ),
    ).toBeInTheDocument();
  });

  it("shows the login button when logged out and starts the GitHub login", async () => {
    renderApp();

    await userEvent.click(
      await screen.findByRole("button", { name: "Mit GitHub anmelden" }),
    );

    expect(authClient.signIn.social).toHaveBeenCalledWith({
      provider: "github",
      callbackURL: "/",
    });
  });

  it("shows name, avatar and logout button when logged in", async () => {
    me = { status: 200, body: user };
    renderApp();

    expect(await screen.findByText(/Ada/)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Avatar von Ada" })).toHaveAttribute(
      "src",
      user.image,
    );
    expect(
      screen.getByRole("button", { name: "Abmelden" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Mit GitHub anmelden" }),
    ).not.toBeInTheDocument();
  });

  it("logs out and shows the login button again", async () => {
    me = { status: 200, body: user };
    vi.mocked(authClient.signOut).mockImplementation(async () => {
      me = { status: 401 };
      return {} as never;
    });
    renderApp();

    await userEvent.click(
      await screen.findByRole("button", { name: "Abmelden" }),
    );

    expect(authClient.signOut).toHaveBeenCalled();
    expect(
      await screen.findByRole("button", { name: "Mit GitHub anmelden" }),
    ).toBeInTheDocument();
  });

  it("shows an error instead of the login button when the backend answers with an error", async () => {
    me = { status: 500 };
    renderApp();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Das Backend ist nicht erreichbar",
    );
    expect(
      screen.queryByRole("button", { name: "Mit GitHub anmelden" }),
    ).not.toBeInTheDocument();
  });

  it("shows an error instead of the login button when the backend cannot be reached", async () => {
    me = "network-error";
    renderApp();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Das Backend ist nicht erreichbar",
    );
    expect(
      screen.queryByRole("button", { name: "Mit GitHub anmelden" }),
    ).not.toBeInTheDocument();
  });

  it("shows the movie form and the movie list when logged in", async () => {
    me = { status: 200, body: user };
    renderApp();

    expect(
      await screen.findByRole("heading", { name: "Film hinzufügen" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Noch keine Filme in der Sammlung."),
    ).toBeInTheDocument();
  });

  it("does not show the movie form when logged out", async () => {
    renderApp();

    await screen.findByRole("button", { name: "Mit GitHub anmelden" });

    expect(
      screen.queryByRole("heading", { name: "Film hinzufügen" }),
    ).not.toBeInTheDocument();
  });

  it("shows a saved movie in the list without reloading the page", async () => {
    me = { status: 200, body: user };
    renderApp();
    await screen.findByText("Noch keine Filme in der Sammlung.");

    await userEvent.type(screen.getByLabelText("Titel"), "Beetlejuice");
    await userEvent.selectOptions(screen.getByLabelText("Medium"), "uhd");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    const item = await screen.findByRole("listitem");
    expect(item).toHaveTextContent("Beetlejuice");
    expect(item).toHaveTextContent("4K Ultra HD");
    expect(
      screen.queryByText("Noch keine Filme in der Sammlung."),
    ).not.toBeInTheDocument();
  });
});
