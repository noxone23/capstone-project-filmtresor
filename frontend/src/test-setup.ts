import "@testing-library/jest-dom/vitest";
import { act, cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// jsdom has no matchMedia, the tests choose with setDesktop whether the window counts as wide (768 px and more)
let desktop = true;
const listeners = new Set<() => void>();

window.matchMedia = (query: string) =>
  ({
    get matches() {
      return desktop;
    },
    media: query,
    addEventListener: (_type: string, listener: () => void) => {
      listeners.add(listener);
    },
    removeEventListener: (_type: string, listener: () => void) => {
      listeners.delete(listener);
    },
  }) as unknown as MediaQueryList;

// like resizing the window: tells everyone who listens for a change
export function setDesktop(value: boolean) {
  desktop = value;
  act(() => {
    listeners.forEach((listener) => listener());
  });
}

// Vitest runs without globals, so Testing Library does not unmount between tests on its own
afterEach(() => {
  cleanup();
  localStorage.clear();
  desktop = true;
});
