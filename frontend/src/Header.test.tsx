import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Header from "./Header";

// the user menu is a details element, its open attribute tells whether it is open
vi.mock("./Counters", () => ({ default: () => null }));

async function renderOpenMenu() {
  const { container } = render(
    <Header
      user={{ name: "Bea" }}
      isDesktop
      collapsed={false}
      onLogout={vi.fn()}
    />,
  );
  const menu = container.querySelector("details") as HTMLDetailsElement;
  await userEvent.click(screen.getByText("Bea"));
  expect(menu.open).toBe(true);
  return menu;
}

describe("Header user menu", () => {
  it("closes with Esc and gives the focus back to the name", async () => {
    const menu = await renderOpenMenu();
    // the focus moves into the menu first, so the test shows where it goes back from
    await userEvent.tab();
    expect(screen.getByText("Bea").closest("summary")).not.toHaveFocus();

    await userEvent.keyboard("{Escape}");

    expect(menu.open).toBe(false);
    expect(screen.getByText("Bea").closest("summary")).toHaveFocus();
  });

  it("closes with a click beside the menu", async () => {
    const menu = await renderOpenMenu();

    await userEvent.click(document.body);

    expect(menu.open).toBe(false);
  });

  it("stays open with a click inside the menu", async () => {
    const menu = await renderOpenMenu();

    await userEvent.click(screen.getByRole("button", { name: "Abmelden" }));

    expect(menu.open).toBe(true);
  });
});
