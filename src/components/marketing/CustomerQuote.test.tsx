import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import CustomerQuote from "./CustomerQuote";

describe("<CustomerQuote />", () => {
  it("shows nothing without a quote", () => {
    expect(render(<CustomerQuote quote={null} />).container).toBeEmptyDOMElement();
  });
  it("shows the couple's words, their photo and the template they chose", () => {
    render(<CustomerQuote />);
    expect(screen.getByRole("region", { name: "Um casamento com a Vitana" })).toHaveTextContent("Luísa & Benjamim");
    expect(screen.getByRole("img", { name: "Luísa & Benjamim" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver o modelo Mpingo Real" })).toHaveAttribute("href", "/demo-mpingo");
  });
});
