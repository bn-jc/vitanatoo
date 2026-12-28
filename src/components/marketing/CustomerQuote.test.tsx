import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import CustomerQuote from "./CustomerQuote";

describe("<CustomerQuote />", () => {
  it("shows nothing without a quote", () => {
    expect(render(<CustomerQuote quote={null} />).container).toBeEmptyDOMElement();
  });
  it("shows the customer's words, name and event", () => {
    render(<CustomerQuote quote={{ text: "Correu bem.", name: "Ana & João", event: "Casamento em Maputo" }} />);
    expect(screen.getByRole("region", { name: "O que dizem os nossos clientes" })).toHaveTextContent("«Correu bem.»Ana & JoãoCasamento em Maputo");
  });
});
