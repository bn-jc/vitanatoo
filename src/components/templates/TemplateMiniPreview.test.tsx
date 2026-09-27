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

  it("lets an explicit layout override the template's", () => {
    const { container } = render(<TemplateMiniPreview template={getTemplate("vitana")} names="A & B" date="" layout="card" />);
    expect(container.querySelector("[data-layout]")).toHaveAttribute("data-layout", "card");
  });
});
