import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import Reveal from "./Reveal";

type ObserverCallback = (entries: { isIntersecting: boolean }[]) => void;
let lastCallback: ObserverCallback | null = null;

function stubObserver() {
  lastCallback = null;
  vi.stubGlobal("IntersectionObserver", class {
    constructor(cb: ObserverCallback) { lastCallback = cb; }
    observe() {}
    disconnect() {}
  });
}

function placeAt(top: number) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top } as DOMRect);
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Reveal", () => {
  it("renders visible on the server, so hydration matches and it shows without JS", () => {
    const html = renderToString(<Reveal>Olá</Reveal>);
    expect(html).toContain("Olá");
    expect(html).not.toContain("opacity");
  });

  it("leaves content that starts on screen alone", () => {
    stubObserver();
    placeAt(100);
    render(<Reveal>Olá</Reveal>);
    expect(screen.getByText("Olá").style.opacity).toBe("");
    expect(lastCallback).toBeNull();
  });

  it("hides content below the screen until it scrolls into view", () => {
    stubObserver();
    placeAt(window.innerHeight + 200);
    render(<Reveal>Olá</Reveal>);
    expect(screen.getByText("Olá").style.opacity).toBe("0");
    act(() => lastCallback!([{ isIntersecting: true }]));
    expect(screen.getByText("Olá").style.opacity).toBe("1");
  });
});
