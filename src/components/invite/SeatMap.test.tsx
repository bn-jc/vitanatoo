import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import SeatMap from "./SeatMap";

const c = { primary: "#8C7240", secondary: "#8FA27F", bg: "#FDFBF5", card: "#FFFFFF", text: "#3F3A26", muted: "#7D7660" };
const f = { heading: "Playfair Display", body: "Outfit" };

describe("<SeatMap />", () => {
  it("draws a chair per seat, with the guest's highlighted", () => {
    const { container } = render(<SeatMap tableName="Alegria" capacity={8} seated={6} mine={3} c={c} f={f} />);
    expect(container.querySelectorAll("[data-seat]")).toHaveLength(8);
    expect(container.querySelectorAll('[data-seat="mine"]')).toHaveLength(3);
    expect(container.querySelectorAll('[data-seat="taken"]')).toHaveLength(3);
    expect(screen.getByText("Alegria")).toBeInTheDocument();
    expect(screen.getByText("3 lugares guardados para vós")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Mesa Alegria: 3 lugares guardados para vós" })).toBeInTheDocument();
  });

  it("speaks to a single guest", () => {
    render(<SeatMap tableName="Paz" capacity={6} seated={1} mine={1} c={c} f={f} />);
    expect(screen.getByText("1 lugar guardado para si")).toBeInTheDocument();
    expect(screen.getByText("o seu lugar")).toBeInTheDocument();
  });
});
