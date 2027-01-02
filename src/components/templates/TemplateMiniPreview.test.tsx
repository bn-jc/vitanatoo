import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import TemplateMiniPreview from "./TemplateMiniPreview";
import { getTemplate } from "@/lib/templates";

describe("<TemplateMiniPreview />", () => {
  it("draws the template's own layout, with the couple and date", () => {
    for (const layout of ["classic", "card", "editorial"] as const) {
      const t = getTemplate("vitana");
      const template = { ...t, styles: { ...t.styles, layout } };
      const { container, unmount } = render(<TemplateMiniPreview template={template} names="Nélson & Sheila" date="19 Dezembro 2026" />);
      expect(container.querySelector("[data-layout]")).toHaveAttribute("data-layout", layout);
      expect(screen.getByText("Nélson & Sheila")).toBeInTheDocument();
      expect(screen.getByText("19 Dezembro 2026")).toBeInTheDocument();
      unmount();
    }
  });

  it("draws Vitana's own two: the names either side of the thread, the name on the icing", () => {
    const { container } = render(<TemplateMiniPreview template={getTemplate("vitana-casamentos")} names="Celso & Tânia" date="" />);
    expect(container.querySelector("[data-layout]")).toHaveAttribute("data-layout", "thread");
    expect(screen.getByText("Celso")).toBeInTheDocument();
    expect(screen.getByText("Tânia")).toBeInTheDocument();
    render(<TemplateMiniPreview template={getTemplate("vitana-aniversarios")} names="Nádia" date="" />);
    expect(screen.getByText("Nádia")).toBeInTheDocument();
    expect(screen.getByTestId("age-candles")).toBeInTheDocument();
    render(<TemplateMiniPreview template={getTemplate("otaku")} names="Yuran" date="" />);
    expect(screen.getByText("Yuran")).toBeInTheDocument();
    expect(screen.getByTestId("speed-lines")).toBeInTheDocument();
    render(<TemplateMiniPreview template={getTemplate("futebol")} names="Ivandro" date="" />);
    expect(screen.getByTestId("shirt")).toHaveTextContent("IVANDRO");
  });

  it("lets an explicit layout override the template's", () => {
    const { container } = render(<TemplateMiniPreview template={getTemplate("vitana")} names="A & B" date="" layout="card" />);
    expect(container.querySelector("[data-layout]")).toHaveAttribute("data-layout", "card");
  });
});
