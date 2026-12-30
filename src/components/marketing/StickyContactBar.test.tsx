import { describe, it, expect, vi, afterEach } from "vitest";
import { render, act } from "@testing-library/react";

vi.mock("@/lib/posthog-client", () => ({ trackSalesContact: vi.fn() }));

import StickyContactBar from "./StickyContactBar";

type Entry = { target: Element; isIntersecting: boolean };
const observed: Element[] = [];
let report: ((entries: Entry[]) => void) | null = null;

afterEach(() => {
  vi.unstubAllGlobals();
  report = null;
});

function setup() {
  vi.stubGlobal("IntersectionObserver", class {
    constructor(cb: (entries: Entry[]) => void) { report = cb; }
    observe(el: Element) { observed.push(el); }
    disconnect() {}
  });
  const hero = document.createElement("div");
  hero.className = "landing-cta-row";
  const closing = document.createElement("div");
  closing.className = "landing-cta-row";
  document.body.append(hero, closing);
  const view = render(<StickyContactBar href="https://wa.me/258841234567">Falar no WhatsApp</StickyContactBar>);
  const bar = view.container.querySelector(".sticky-contact-bar")!;
  return { hero, closing, bar, link: bar.querySelector("a")! };
}

describe("<StickyContactBar />", () => {
  it("starts hidden and out of the tab order", () => {
    const { bar, link } = setup();
    expect(bar).toHaveAttribute("data-visible", "false");
    expect(bar).toHaveAttribute("aria-hidden", "true");
    expect(link).toHaveAttribute("tabindex", "-1");
  });

  it("steps aside over the plans too", () => {
    const plans = document.createElement("div");
    plans.className = "pricing-layout";
    document.body.append(plans);
    const { bar } = setup();
    expect(observed).toContain(plans);
    act(() => report!([{ target: plans, isIntersecting: true }]));
    expect(bar).toHaveAttribute("data-visible", "false");
  });

  it("shows only while neither action row is on screen", () => {
    const { hero, closing, bar, link } = setup();
    act(() => report!([{ target: hero, isIntersecting: false }, { target: closing, isIntersecting: false }]));
    expect(bar).toHaveAttribute("data-visible", "true");
    expect(link).not.toHaveAttribute("tabindex");

    act(() => report!([{ target: closing, isIntersecting: true }]));
    expect(bar).toHaveAttribute("data-visible", "false");
  });
});
