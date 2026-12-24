import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import SpecialEffects, { edgePosition } from "./SpecialEffects";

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

  it("keeps to the page's margins, behind its content, with `edges`", () => {
    const { container } = render(<SpecialEffects type="petals" color="#d4a" edges />);
    expect((container.querySelector('div[style*="position: fixed"]') as HTMLElement).style.zIndex).toBe("-1");
    // From one side or the other, and never further in than the content column's own edge.
    expect(edgePosition({ id: 0, x: 90, size: 20 })).toEqual({ left: "max(-6px, min(36vw, calc(50vw - 460px)))" });
    expect(edgePosition({ id: 1, x: 90, size: 20 })).toEqual({ right: "max(-6px, min(36vw, calc(50vw - 460px)))" });
  });
});
