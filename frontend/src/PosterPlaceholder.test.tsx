import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PosterPlaceholder from "./PosterPlaceholder";

// the element is decorative, so it has no role: tests find it by its class
// every render has its own container, so several renders in one test do not mix
function renderPlaceholder(title: string) {
  const { container } = render(<PosterPlaceholder title={title} />);
  return container.querySelector(".poster-placeholder") as HTMLElement;
}

describe("PosterPlaceholder", () => {
  it("is hidden from screen readers, because the title stands next to it", () => {
    const placeholder = renderPlaceholder("Alien");

    expect(placeholder).toHaveAttribute("aria-hidden", "true");
  });

  it("shows the first letters of the first two words", () => {
    expect(renderPlaceholder("Der Pate")).toHaveTextContent("DP");
  });

  it("shows one letter for a title with one word and makes it a capital", () => {
    expect(renderPlaceholder("alien")).toHaveTextContent("A");
  });

  it("skips words that do not start with a letter or digit", () => {
    // the exact text is compared, because toHaveTextContent also finds a part of it
    expect(renderPlaceholder("Der - Pate").textContent).toBe("DP");
    expect(renderPlaceholder("- Alien").textContent).toBe("A");
  });

  it("gives the same title the same color and other titles another", () => {
    // the hue is the sum of the character codes modulo 360
    const alien = renderPlaceholder("Alien");
    const alienAgain = renderPlaceholder("Alien");
    const dumbo = renderPlaceholder("Dumbo");

    expect(alien.style.getPropertyValue("--hue")).toBe("129");
    expect(alienAgain.style.getPropertyValue("--hue")).toBe("129");
    expect(dumbo.style.getPropertyValue("--hue")).toBe("143");
  });
});
