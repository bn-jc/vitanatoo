import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import SpecialEffects from "./SpecialEffects";

const particles = (container: HTMLElement) => container.querySelectorAll('div[style*="position: fixed"] > div');

describe("<SpecialEffects />", () => {
  it("renders 15 petals and 40 confetti pieces, with varied positions", () => {
    const petals = render(<SpecialEffects type="petals" color="#d4a" />);
    const items = particles(petals.container);
    expect(items).toHaveLength(15);
    expect(new Set(Array.from(items, el => (el as HTMLElement).style.left)).size).toBeGreaterThan(10);
    petals.unmount();

    const confetti = render(<SpecialEffects type="confetti" color="#d4a" />);
    expect(particles(confetti.container)).toHaveLength(40);
  });

  it("renders nothing for 'none', and switches when the type changes", () => {
    const { container, rerender } = render(<SpecialEffects type="none" color="#d4a" />);
    expect(container.innerHTML).toBe("");
    rerender(<SpecialEffects type="petals" color="#d4a" />);
    expect(particles(container)).toHaveLength(15);
  });
});

describe("<SpecialEffects type=\"balloons\" />", () => {
  const balloons = (container: HTMLElement) => container.querySelectorAll(".vitana-rising-balloon");

  it("lets go of ten shaded balloons across the screen, hidden from screen readers", () => {
    const { container } = render(<SpecialEffects type="balloons" color="#d4a" secondary="#123456" />);
    const root = container.querySelector(".vitana-rising-balloons") as HTMLElement;
    expect(root.getAttribute("aria-hidden")).toBe("true");
    expect(root.style.pointerEvents).toBe("none");
    const items = balloons(container);
    expect(items).toHaveLength(10);
    expect(new Set(Array.from(items, el => (el as HTMLElement).style.left)).size).toBe(10);
    // Drawn like a real balloon: a lit gradient body, in the invitation's colours among others.
    expect(container.querySelectorAll("radialGradient").length).toBeGreaterThanOrEqual(10);
    const stops = Array.from(container.querySelectorAll("stop"), s => s.getAttribute("stop-color"));
    expect(stops).toContain("#d4a");
    expect(stops).toContain("#123456");
  });

  it("is never shown to people who ask for reduced motion", () => {
    const { container } = render(<SpecialEffects type="balloons" color="#d4a" />);
    expect(container.innerHTML).toContain("prefers-reduced-motion: reduce");
  });
});
