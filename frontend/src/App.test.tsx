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
  vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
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
});
