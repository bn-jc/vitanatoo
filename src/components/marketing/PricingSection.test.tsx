import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
vi.mock("@/lib/posthog-client", () => ({ trackSalesContact: vi.fn() }));

import PricingSection from "./PricingSection";
import { DEFAULT_PLANS, toPlanInfo } from "@/lib/plans";

const plans = DEFAULT_PLANS.map((p, i) => toPlanInfo({ id: `p${i}`, ...p }));

describe("<PricingSection />", () => {
  it("lists each plan with its price, who it's for and what it includes, the highlighted one marked", () => {
    render(<PricingSection plans={plans} />);
    const section = screen.getByRole("region", { name: "Preços" });
    expect(section).toHaveAttribute("id", "precos");
    const cards = within(section).getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(cards).toEqual(["Aniversário", "Aniversário Grande", "Casamento Essencial", "Casamento Completo", "Casamento Premium"]);
    expect(section.textContent).toContain("1\u00a0500 MZN");
    expect(section.textContent).toContain("2\u00a0500 MZN");
    expect(section.textContent).toContain("12\u00a0000+ MZN");
    expect(within(section).getAllByText("O mais escolhido")).toHaveLength(1);
    expect(within(section).getByText("Mesas, mural e lista de presentes")).toBeInTheDocument();
  });

  it("offers our WhatsApp under the prices, and a quote on the plan with no fixed price", () => {
    render(<PricingSection plans={plans} sales={{ whatsapp: "258841234567", email: null }} />);
    expect(screen.getByRole("link", { name: "+258 84 123 4567" })).toHaveAttribute("href", expect.stringContaining("wa.me/258841234567"));
    const quote = screen.getByRole("link", { name: "Pedir orçamento" });
    expect(quote.closest("li")).toHaveTextContent("Casamento Premium");
    expect(decodeURIComponent(quote.getAttribute("href")!)).toContain("plano Casamento Premium");
  });

  it("has no contact links without a number", () => {
    render(<PricingSection plans={plans} />);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("shows nothing without plans (the brand-only site has no database)", () => {
    const { container } = render(<PricingSection plans={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
