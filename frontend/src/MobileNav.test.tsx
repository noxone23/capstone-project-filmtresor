import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import MobileNav from "./MobileNav";

// the menu has the logout button, so its presence shows whether the menu is open
const MENU_BUTTON = { name: "Abmelden" };

async function renderOpenMenu() {
  render(
    <MemoryRouter>
      <MobileNav onLogout={vi.fn()} />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Mehr" }));
  expect(screen.getByRole("button", MENU_BUTTON)).toBeInTheDocument();
}

describe("MobileNav more menu", () => {
  it("closes with Esc and gives the focus back to the Mehr button", async () => {
    await renderOpenMenu();
    // the focus moves into the menu first, so the test shows where it goes back from
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Mehr" })).not.toHaveFocus();

    await userEvent.keyboard("{Escape}");

    expect(screen.queryByRole("button", MENU_BUTTON)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mehr" })).toHaveFocus();
  });

  it("closes with a click beside the menu", async () => {
    await renderOpenMenu();

    await userEvent.click(document.body);

    expect(screen.queryByRole("button", MENU_BUTTON)).not.toBeInTheDocument();
  });

  it("stays open with a click inside the menu", async () => {
    await renderOpenMenu();

    await userEvent.click(screen.getByRole("button", MENU_BUTTON));

    expect(screen.getByRole("button", MENU_BUTTON)).toBeInTheDocument();
  });
});
