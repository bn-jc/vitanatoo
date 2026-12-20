import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import FeatureJourney from "./FeatureJourney";

describe("<FeatureJourney />", () => {
  it("tells the guests' journey in three headed steps, then the rest in one list", () => {
    render(<FeatureJourney />);
    const steps = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(steps).toEqual([
      "Enviem por WhatsApp, do vosso número",
      "Os convidados respondem num toque",
      "Vejam quem vem e onde se senta",
      "E ainda",
    ]);
    expect(screen.getByText("Lista de presentes local")).toBeInTheDocument();
  });

  it("keeps the sample product pictures away from screen readers", () => {
    const { container } = render(<FeatureJourney />);
    const visuals = container.querySelectorAll(".journey-visual");
    expect(visuals).toHaveLength(3);
    for (const v of visuals) expect(v).toHaveAttribute("aria-hidden", "true");
  });

  it("uses the app's own wording: the RSVP form's party line and the headcount tiles", () => {
    const { container } = render(<FeatureJourney />);
    expect(container.textContent).toContain("Este convite é válido para 2 pessoas.");
    for (const label of ["Total de Pessoas", "Confirmados", "Pendentes", "Recusados"]) {
      expect(container.querySelector(".mock-stats")!.textContent).toContain(label);
    }
    // The four numbers add up, as countPeople() makes them.
    const [total, ...rest] = [...container.querySelectorAll(".mock-stats b")].map((b) => Number(b.textContent));
    expect(rest.reduce((a, b) => a + b, 0)).toBe(total);
  });
});
