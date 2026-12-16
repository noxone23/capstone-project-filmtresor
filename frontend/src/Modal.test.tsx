import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import Modal from "./Modal";

// the button outside is there to see whether Tab can leave the modal
function renderModal(onClose = vi.fn()) {
  render(
    <>
      <button>Draußen</button>
      <Modal title="Beetlejuice" onClose={onClose}>
        <button>Erster</button>
        <button>Zweiter</button>
      </Modal>
    </>,
  );
  return onClose;
}

// opens and closes the modal like the list does
function Opener() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Öffnen</button>
      {open && (
        <Modal title="Beetlejuice" onClose={() => setOpen(false)}>
          <p>Inhalt</p>
        </Modal>
      )}
    </>
  );
}

describe("Modal", () => {
  it("shows the title and the content in a modal dialog", () => {
    renderModal();

    const dialog = screen.getByRole("dialog", { name: "Beetlejuice" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(
      screen.getByRole("heading", { level: 2, name: "Beetlejuice" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Erster" })).toBeInTheDocument();
  });

  it("closes with Esc", async () => {
    const onClose = renderModal();

    await userEvent.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes with the close button", async () => {
    const onClose = renderModal();

    await userEvent.click(screen.getByRole("button", { name: "Schließen" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes with a click on the background", async () => {
    const onClose = renderModal();

    // the background is the element around the dialog
    await userEvent.click(
      screen.getByRole("dialog").parentElement as HTMLElement,
    );

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("stays open when the click is inside the dialog", async () => {
    const onClose = renderModal();

    await userEvent.click(screen.getByRole("button", { name: "Erster" }));
    await userEvent.click(screen.getByRole("dialog"));

    expect(onClose).not.toHaveBeenCalled();
  });

  it("moves the focus into the dialog when it opens", () => {
    renderModal();

    expect(screen.getByRole("dialog")).toContainElement(
      document.activeElement as HTMLElement,
    );
  });

  it("keeps the focus inside the dialog with Tab and Shift+Tab", async () => {
    renderModal();
    const dialog = screen.getByRole("dialog");

    for (let i = 0; i < 5; i++) {
      await userEvent.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
    for (let i = 0; i < 5; i++) {
      await userEvent.tab({ shift: true });
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
  });

  it("gives the focus back to the button that opened it", async () => {
    render(<Opener />);

    await userEvent.click(screen.getByRole("button", { name: "Öffnen" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Öffnen" })).toHaveFocus();
  });
});
