import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import CustomerQuote, { BIRTHDAY_QUOTE } from "./CustomerQuote";

afterEach(() => { vi.useRealTimers(); });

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
  it("opens the rest of a long quote with one button, every word in the page all along", () => {
    render(<CustomerQuote quote={BIRTHDAY_QUOTE} />);
    const quote = document.querySelector("blockquote")!;
    expect(quote.textContent).toBe(`«${BIRTHDAY_QUOTE.text.join("")}»`);
    expect(quote).not.toHaveClass("is-open");
    fireEvent.click(screen.getByRole("button", { name: "Ler tudo" }));
    expect(quote).toHaveClass("is-open");
    expect(screen.getByRole("button", { name: "Ler menos" })).toHaveAttribute("aria-expanded", "true");
  });
  it("has nothing to open in a short one", () => {
    render(<CustomerQuote />);
    expect(screen.queryByRole("button")).toBeNull();
  });
  it("shows a birthday's quote, without the photo once it's deleted with the invitation", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-02-19T12:00:00Z"));
    const { unmount } = render(<CustomerQuote quote={BIRTHDAY_QUOTE} />);
    expect(screen.getByRole("img", { name: "Beauty & Júlio Matlombe" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver o modelo Lilás e Ouro Rosa" })).toHaveAttribute("href", "/demo-princesa");
    unmount();
    vi.setSystemTime(new Date("2027-02-20T00:00:00Z"));
    render(<CustomerQuote quote={BIRTHDAY_QUOTE} />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByRole("region", { name: "Um aniversário com a Vitana" })).toHaveTextContent("Depois de 15 anos de espera");
  });
});
