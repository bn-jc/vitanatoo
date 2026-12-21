import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import RisingBalloons, { balloonColours, makeBalloons, seededRandom, shadeOf, CONFIRM_COUNT, RELEASE_COUNT, STRAGGLER_DELAYS } from "./RisingBalloons";

const NAVY = "#101426";
const props = { primary: "#FFD166", secondary: "#FF6B6B", bg: NAVY };
const balloons = (container: HTMLElement) => Array.from(container.querySelectorAll<HTMLElement>(".vitana-rising-balloon"));

describe("<RisingBalloons />", () => {
  it("lets nothing go until the invitation is opened", () => {
    const { container } = render(<RisingBalloons {...props} started={false} />);
    expect(container.innerHTML).toBe("");
  });

  it("lets a release go on opening, behind the content, each balloon rising once", () => {
    const { container } = render(<RisingBalloons {...props} started zIndex={-1} />);
    const root = container.querySelector<HTMLElement>(".vitana-rising-balloons")!;
    expect(root.getAttribute("aria-hidden")).toBe("true");
    expect(root.style.pointerEvents).toBe("none");
    expect(root.style.zIndex).toBe("-1");
    const items = balloons(container);
    expect(items).toHaveLength(RELEASE_COUNT + STRAGGLER_DELAYS.length);
    // Rises once and stays gone (no infinite loop): nothing moves past the first minute.
    for (const el of items) expect(el.style.animation).toMatch(/ 1 both$/);
    expect(container.innerHTML).toContain("prefers-reduced-motion: reduce");
  });

  it("lets a smaller release go when the guest confirms, but not for one who had already confirmed", () => {
    const { container, rerender } = render(<RisingBalloons {...props} started celebrate />);
    expect(balloons(container)).toHaveLength(RELEASE_COUNT + STRAGGLER_DELAYS.length);
    rerender(<RisingBalloons {...props} started celebrate={false} />);
    rerender(<RisingBalloons {...props} started celebrate />);
    expect(balloons(container)).toHaveLength(CONFIRM_COUNT);
  });
});

describe("makeBalloons", () => {
  it("lets the release go together, in different lanes, then a few stragglers", () => {
    const list = makeBalloons(["#f00", "#0f0", "#00f"], seededRandom(3));
    const release = list.slice(0, RELEASE_COUNT);
    expect(Math.max(...release.map((b) => b.delay))).toBeLessThan(3);
    expect(new Set(release.map((b) => Math.floor(b.x / (88 / RELEASE_COUNT)))).size).toBe(RELEASE_COUNT);
    list.slice(RELEASE_COUNT).forEach((b, i) => expect(b.delay).toBeGreaterThanOrEqual(STRAGGLER_DELAYS[i]));
    expect(Math.max(...list.map((b) => b.delay + b.duration))).toBeLessThan(65);
  });

  it("neighbouring lanes don't rise in step", () => {
    const release = makeBalloons(["#f00"], seededRandom(3)).slice(0, RELEASE_COUNT);
    const byLane = [...release].sort((a, b) => a.x - b.x);
    expect(byLane.map((b) => b.id)).not.toEqual(release.map((b) => b.id));
  });
});

describe("balloonColours", () => {
  it("keeps a navy-and-gold invitation's own colours plus one cool accent, without near-twins", () => {
    const colours = balloonColours("#FFD166", "#FF6B6B", NAVY);
    expect(colours.slice(0, 2)).toEqual(["#FFD166", "#FF6B6B"]);
    expect(colours).toContain("#4ECDC4");
    expect(colours).not.toContain("#F4B942"); // party gold: twin of the template's gold
    expect(colours).not.toContain("#E63946"); // party red: twin of its coral
  });

  it("leaves out a colour lost on the background, and always has at least three", () => {
    const colours = balloonColours("#151a30", "#151a30", NAVY);
    expect(colours).not.toContain("#151a30");
    expect(colours.length).toBeGreaterThanOrEqual(3);
  });

  it("uses the same colour once when primary and secondary match", () => {
    const colours = balloonColours("#C9A227", "#C9A227", "#FFFFFF");
    expect(colours.filter((c) => c === "#C9A227")).toHaveLength(1);
  });
});

describe("shadeOf", () => {
  it("darkens a balloon's own colour for its edge, never black", () => {
    expect(shadeOf("#ff0000")).toBe("#9e0000");
    expect(shadeOf("#abc")).toBe(shadeOf("#aabbcc"));
    expect(shadeOf("rgb(1,2,3)")).toBeNull();
  });
});
