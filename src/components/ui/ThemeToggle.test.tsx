import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import ThemeToggle from "./ThemeToggle";

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  // Reset the module's in-memory choice the way another tab's change would
  // (only a mounted toggle is listening for it).
  const { unmount } = render(<ThemeToggle />);
  act(() => { window.dispatchEvent(new StorageEvent("storage", { key: "theme" })); });
  unmount();
  document.documentElement.removeAttribute("data-theme");
});

describe("<ThemeToggle />", () => {
  it("starts from the saved theme and applies it to the page", () => {
    localStorage.setItem("theme", "dark");
    render(<ThemeToggle />);
    expect(screen.getByRole("button", { name: "Ativar Modo Claro" })).toBeInTheDocument();
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });

  it("defaults to light", () => {
    render(<ThemeToggle />);
    expect(screen.getByRole("button", { name: "Ativar Modo Escuro" })).toBeInTheDocument();
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });

  it("toggles, saves the choice, and keeps every toggle on the page in sync", () => {
    render(<><ThemeToggle /><ThemeToggle /></>);
    fireEvent.click(screen.getAllByRole("button", { name: "Ativar Modo Escuro" })[0]);
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(screen.getAllByRole("button", { name: "Ativar Modo Claro" })).toHaveLength(2);
  });

  it("still toggles when localStorage can't be written (e.g. private mode)", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("QuotaExceededError"); });
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Ativar Modo Escuro" }));
    expect(screen.getByRole("button", { name: "Ativar Modo Claro" })).toBeInTheDocument();
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });
});
