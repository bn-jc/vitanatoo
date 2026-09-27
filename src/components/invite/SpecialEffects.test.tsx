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
