import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { SWRConfig } from "swr";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { authClient } from "./auth";
import { setDesktop } from "./test-setup";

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
// what GET /api/movies?status=collection answers, POST /api/movies adds a movie to it
let movies: unknown[];
// what GET /api/movies?status=wishlist answers
let wishlist: unknown[];
// the status of every answer of the movie routes, 401 simulates an expired session
let moviesStatus: number;

// the app needs a router, the tests choose the address it starts on
function renderApp(path = "/") {
  // a fresh SWR cache per test, so results do not leak between tests
  return render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </SWRConfig>,
  );
}

beforeEach(() => {
  me = { status: 401 };
  movies = [];
  wishlist = [];
  moviesStatus = 200;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    // the movie routes have their own URL, only /api/me answers with the user
    if (String(input).startsWith("/api/movies")) {
      if (moviesStatus !== 200) {
        return new Response(null, { status: moviesStatus });
      }
      if (String(input).includes("status=wishlist")) {
        return new Response(JSON.stringify(wishlist), { status: 200 });
      }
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
      await screen.findByRole("heading", { name: "FilmTresor" }),
    ).toBeInTheDocument();
  });

  it("shows the login card with tagline, hint and legal links when logged out", async () => {
    renderApp();

    expect(
      await screen.findByText("Deine persönliche Filmsammlung"),
    ).toBeInTheDocument();
    expect(screen.getByText(/Kein Passwort nötig/)).toBeInTheDocument();
    expect(screen.getByText("Daten nur für dich sichtbar")).toBeInTheDocument();
    expect(screen.getByText(/Impressum/)).toBeInTheDocument();
    expect(screen.getByText(/Datenschutz/)).toBeInTheDocument();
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

    await userEvent.click(await screen.findByText(/Ada/));
    await userEvent.click(screen.getByRole("button", { name: "Abmelden" }));

    expect(authClient.signOut).toHaveBeenCalled();
    expect(
      await screen.findByRole("button", { name: "Mit GitHub anmelden" }),
    ).toBeInTheDocument();
  });

  it("opens the profile menu with the logout when the name is clicked", async () => {
    me = { status: 200, body: user };
    renderApp();
    const menu = (await screen.findByText(/Ada/)).closest("details");

    expect(menu).not.toHaveAttribute("open");

    await userEvent.click(screen.getByText(/Ada/));

    expect(menu).toHaveAttribute("open");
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

  it("shows the movie form when logged in", async () => {
    me = { status: 200, body: user };
    renderApp();

    expect(
      await screen.findByRole("heading", { name: "Film hinzufügen" }),
    ).toBeInTheDocument();
  });

  it("does not show the movie form when logged out", async () => {
    renderApp();

    await screen.findByRole("button", { name: "Mit GitHub anmelden" });

    expect(
      screen.queryByRole("heading", { name: "Film hinzufügen" }),
    ).not.toBeInTheDocument();
  });

  it("does not say the session has expired when nobody was logged in", async () => {
    renderApp();

    await screen.findByRole("button", { name: "Mit GitHub anmelden" });

    expect(
      screen.queryByText(/Deine Sitzung ist abgelaufen/),
    ).not.toBeInTheDocument();
  });

  it("shows the legal links in the footer when logged in", async () => {
    me = { status: 200, body: user };
    renderApp();

    const footer = within(await screen.findByRole("contentinfo"));

    expect(footer.getByText("Impressum | Datenschutz")).toBeInTheDocument();
  });

  it("shows a saved movie in the collection without reloading the page", async () => {
    me = { status: 200, body: user };
    renderApp();
    await screen.findByRole("heading", { name: "Film hinzufügen" });

    await userEvent.type(screen.getByLabelText("Titel"), "Beetlejuice");
    await userEvent.selectOptions(screen.getByLabelText("Medium"), "uhd");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));
    await screen.findByText("Film gespeichert");
    await userEvent.click(screen.getByRole("link", { name: "Sammlung" }));

    const item = await screen.findByRole("listitem");
    expect(item).toHaveTextContent("Beetlejuice");
    expect(item).toHaveTextContent("4K Ultra HD");
  });
});

describe("routes", () => {
  it("shows only the movie form on the home route", async () => {
    me = { status: 200, body: user };
    renderApp("/");

    expect(
      await screen.findByRole("heading", { name: "Film hinzufügen" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Meine Sammlung" }),
    ).not.toBeInTheDocument();
  });

  it("shows the collection and not the movie form on the sammlung route", async () => {
    me = { status: 200, body: user };
    movies = [{ id: "movie-1", status: "collection", title: "Beetlejuice" }];
    renderApp("/sammlung");

    expect(
      await screen.findByRole("heading", { name: "Meine Sammlung" }),
    ).toBeInTheDocument();
    expect(await screen.findByRole("listitem")).toHaveTextContent(
      "Beetlejuice",
    );
    expect(
      screen.queryByRole("heading", { name: "Film hinzufügen" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    ["/tagebuch", "Tagebuch"],
    ["/wunschliste", "Wunschliste"],
    ["/zufall", "Zufall"],
    ["/statistiken", "Statistiken"],
    ["/optionen", "Optionen"],
  ])("shows a placeholder on %s", async (path, title) => {
    me = { status: 200, body: user };
    renderApp(path);

    expect(
      await screen.findByRole("heading", { name: title }),
    ).toBeInTheDocument();
    expect(screen.getByText("Diese Ansicht folgt noch.")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Film hinzufügen" }),
    ).not.toBeInTheDocument();
  });
});

describe("navigation on a wide window", () => {
  const LINKS = [
    "Home",
    "Sammlung",
    "Tagebuch",
    "Wunschliste",
    "Zufall",
    "Statistiken",
    "Optionen",
  ];

  it("shows the sidebar with all links and can collapse it to icons", async () => {
    me = { status: 200, body: user };
    renderApp();
    const nav = await screen.findByRole("navigation", {
      name: "Hauptnavigation",
    });

    for (const name of LINKS) {
      expect(within(nav).getByRole("link", { name })).toBeInTheDocument();
    }
    expect(within(nav).getByText("Sammlung")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Seitenleiste einklappen" }),
    );

    // the links stay, but only as icons: no text any more
    for (const name of LINKS) {
      expect(within(nav).getByRole("link", { name })).toBeInTheDocument();
    }
    expect(within(nav).queryByText("Sammlung")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Seitenleiste ausklappen" }),
    ).toBeInTheDocument();
  });

  it("shows the counters at the bottom of the sidebar", async () => {
    me = { status: 200, body: user };
    movies = [
      { id: "1", status: "collection", title: "Alien", format: "uhd" },
      { id: "2", status: "collection", title: "Brazil", format: "dvd" },
    ];
    wishlist = [{ id: "3", status: "wishlist", title: "Heat" }];
    renderApp();

    expect(await screen.findByText("2 Filme")).toBeInTheDocument();
    expect(screen.queryByText(/auf der Wunschliste/)).toBeNull();
  });

  it("keeps the film counter in the collapsed sidebar as a bare number", async () => {
    me = { status: 200, body: user };
    movies = [
      { id: "1", status: "collection", title: "Alien", format: "uhd" },
      { id: "2", status: "collection", title: "Brazil", format: "dvd" },
    ];
    renderApp();
    await screen.findByText("2 Filme");

    await userEvent.click(
      screen.getByRole("button", { name: "Seitenleiste einklappen" }),
    );

    expect(screen.getByLabelText("2 Filme")).toHaveTextContent("2");
    expect(screen.queryByText("2 Filme")).not.toBeInTheDocument();
  });

  it("remembers that the sidebar is collapsed after a reload", async () => {
    me = { status: 200, body: user };
    const first = renderApp();
    await userEvent.click(
      await screen.findByRole("button", { name: "Seitenleiste einklappen" }),
    );
    first.unmount();

    // a reload: the whole app is built again
    renderApp();

    expect(
      await screen.findByRole("button", { name: "Seitenleiste ausklappen" }),
    ).toBeInTheDocument();
  });

  it("shows logo and name at the top left of the header and only the logo when collapsed", async () => {
    me = { status: 200, body: user };
    renderApp();
    const header = await screen.findByRole("banner");
    const title = within(header).getByRole("heading", { name: "FilmTresor" });
    expect(title).not.toHaveClass("visually-hidden");

    await userEvent.click(
      screen.getByRole("button", { name: "Seitenleiste einklappen" }),
    );

    // the name stays for screen readers, only the logo is seen
    expect(title).toHaveClass("visually-hidden");
  });

  it("shows the user and the logout in the header at the top right, not in the sidebar", async () => {
    me = { status: 200, body: user };
    renderApp();
    const header = await screen.findByRole("banner");

    expect(
      within(header).getByRole("img", { name: "Avatar von Ada" }),
    ).toBeInTheDocument();
    expect(within(header).getByText(/Ada/)).toBeInTheDocument();
    expect(
      within(header).getByRole("button", { name: "Abmelden" }),
    ).toBeInTheDocument();
    expect(
      within(
        screen.getByRole("navigation", { name: "Hauptnavigation" }),
      ).queryByRole("button", { name: "Abmelden" }),
    ).not.toBeInTheDocument();
  });
});

describe("navigation on a narrow window", () => {
  it("shows the counters in a header and five entries in the bottom bar", async () => {
    setDesktop(false);
    me = { status: 200, body: user };
    movies = [{ id: "1", status: "collection", title: "Alien", format: "uhd" }];
    wishlist = [
      { id: "2", status: "wishlist", title: "Heat" },
      { id: "3", status: "wishlist", title: "Brazil" },
    ];
    renderApp();
    const nav = await screen.findByRole("navigation", {
      name: "Hauptnavigation",
    });

    const header = await screen.findByRole("banner");
    expect(
      within(header).getByRole("heading", { name: "FilmTresor" }),
    ).toBeInTheDocument();
    expect(await within(header).findByText("1 Filme")).toBeInTheDocument();
    expect(within(header).queryByText(/auf der Wunschliste/)).toBeNull();
    expect(
      within(header).getByRole("img", { name: "Avatar von Ada" }),
    ).toBeInTheDocument();
    for (const name of ["Home", "Sammlung", "Tagebuch", "Wunschliste"]) {
      expect(within(nav).getByRole("link", { name })).toBeInTheDocument();
    }
    expect(
      within(nav).getByRole("button", { name: "Mehr" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Statistiken" }),
    ).not.toBeInTheDocument();
  });

  it("opens the more menu with statistics, random, options and logout", async () => {
    setDesktop(false);
    me = { status: 200, body: user };
    renderApp();

    await userEvent.click(await screen.findByRole("button", { name: "Mehr" }));

    for (const name of ["Statistiken", "Zufall", "Optionen"]) {
      expect(screen.getByRole("link", { name })).toBeInTheDocument();
    }
    expect(
      screen.getByRole("button", { name: "Abmelden" }),
    ).toBeInTheDocument();
  });

  it("switches between the two navigations when the window size changes", async () => {
    me = { status: 200, body: user };
    renderApp();
    expect(
      await screen.findByRole("button", { name: "Seitenleiste einklappen" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Mehr" }),
    ).not.toBeInTheDocument();

    setDesktop(false);

    expect(screen.getByRole("button", { name: "Mehr" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Seitenleiste einklappen" }),
    ).not.toBeInTheDocument();

    setDesktop(true);

    expect(
      screen.getByRole("button", { name: "Seitenleiste einklappen" }),
    ).toBeInTheDocument();
  });

  it.each([true, false])(
    "keeps the TMDB attribution visible (wide window: %s)",
    async (wide) => {
      setDesktop(wide);
      me = { status: 200, body: user };
      renderApp();

      expect(await screen.findByAltText("TMDB")).toBeInTheDocument();
      expect(
        screen.getByText(
          "This product uses the TMDB API but is not endorsed or certified by TMDB.",
        ),
      ).toBeInTheDocument();
    },
  );
});

describe("expired session", () => {
  it("shows the login with a hint when an API call answers 401", async () => {
    me = { status: 200, body: user };
    moviesStatus = 401;
    renderApp();

    expect(
      await screen.findByText(/Deine Sitzung ist abgelaufen/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Mit GitHub anmelden" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Film hinzufügen" }),
    ).not.toBeInTheDocument();
  });
});
