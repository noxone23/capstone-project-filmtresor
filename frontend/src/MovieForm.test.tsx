import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SWRConfig } from "swr";
import { afterEach, describe, expect, it, vi } from "vitest";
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
          edition: "",
        }),
      }),
    );
    expect(screen.getByLabelText("Titel")).toHaveValue("");
    expect(screen.getByLabelText("Medium")).toHaveValue("");
  });

  it("disables the save button while the movie is being saved", async () => {
    let finish: (res: Response) => void = () => {};
    vi.spyOn(globalThis, "fetch").mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          finish = resolve;
        }),
    );
    renderForm();

    await userEvent.type(screen.getByLabelText("Titel"), "Beetlejuice");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(screen.getByRole("button", { name: "Speichern" })).toBeDisabled();

    finish(new Response(JSON.stringify({ id: "movie-1" }), { status: 201 }));

    expect(await screen.findByText("Film gespeichert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Speichern" })).toBeEnabled();
  });
});
