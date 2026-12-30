import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
vi.mock("@/lib/posthog-client", () => ({ trackSalesContact: vi.fn() }));

import PricingSection from "./PricingSection";
import { readChosenPlan } from "@/lib/chosen-plan";
import { CUSTOM_PLAN, DEFAULT_PLANS, EVENT_PLANS, SUPPORT_FEATURE, planExtras, toPlanInfo } from "@/lib/plans";

const plans = DEFAULT_PLANS.map((p, i) => toPlanInfo({ id: `p${i}`, ...p }));

describe("<PricingSection />", () => {
  it("lists each plan with its price, who it's for and what it includes, the highlighted one marked", () => {
    render(<PricingSection plans={plans} />);
    const section = screen.getByRole("region", { name: "Preços" });
    expect(section).toHaveAttribute("id", "precos");
    const cards = within(section).getAllByRole("heading", { level: 4 }).map((h) => h.textContent);
    expect(cards).toEqual(["Aniversário", "Aniversário Grande", "Casamento Essencial", "Casamento Completo", "Casamento Premium"]);
    expect(section.textContent).toContain("1\u00a0500 MZN");
    expect(section.textContent).toContain("2\u00a0500 MZN");
    expect(section.textContent).toContain("12\u00a0000+ MZN");
    expect(within(section).getAllByText("Recomendado")).toHaveLength(1);
    expect(within(section).getByText("Mesas, mural e lista de presentes")).toBeInTheDocument();
  });

  it("shows the free plan first, then what each plan's extras cost", () => {
    render(<PricingSection plans={EVENT_PLANS.map((p, i) => toPlanInfo({ id: `e${i}`, ...p }))} />);
    const cards = [screen.getByRole("heading", { name: "Grátis" }), ...screen.getAllByRole("heading", { level: 4 })].map((h) => h.closest(".pricing-card")!.textContent!.replace(/\u00a0/g, " "));
    expect(cards).toHaveLength(4);
    expect(cards[0]).toMatch(/Grátis.*Até 50 pessoas.*0 MZN.*vosso próprio WhatsApp.*até 2 semanas depois/);
    expect(screen.getByRole("link", { name: "Começar grátis" })).toHaveAttribute("href", "/criar-convite");
    expect(cards[1]).toMatch(/Pequeno.*1 000 MZN.*Mais 25 pessoas\+500 MZN.*Outro dia\+500 MZN/);
    expect(cards[2]).toMatch(/Essencial.*2 500 MZN.*Mais 75 pessoas\+1 250 MZN.*Outro dia\+1 250 MZN/);
    // What they all have is said once, not on each card.
    expect(screen.getAllByText("Lembretes e agradecimentos")).toHaveLength(1);
    expect(screen.getAllByText("Disponível até 2 meses depois do evento")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Escolher Essencial" })).toHaveAttribute("href", "/criar-convite?plano=Essencial");
    expect(cards[3]).toMatch(/Completo.*5 000 MZN.*Mais 150 pessoas\+2 500 MZN.*Outro dia\+2 500 MZN/);
  });

  it("has no extras for a plan without a people limit or a fixed price", () => {
    expect(planExtras({ price: 12000, priceMax: null, priceFrom: true, guestLimit: 300 })).toBeNull();
    expect(planExtras({ price: 5000, priceMax: null, priceFrom: false, guestLimit: null })).toBeNull();
  });

  it("offers our WhatsApp under the prices, and a quote on the plan with no fixed price", () => {
    render(<PricingSection plans={plans} sales={{ whatsapp: "258841234567", email: null }} />);
    expect(screen.getByRole("link", { name: "+258 84 123 4567" })).toHaveAttribute("href", expect.stringContaining("wa.me/258841234567"));
    const quote = screen.getByRole("link", { name: "Pedir orçamento" });
    expect(quote.closest("li")).toHaveTextContent("Casamento Premium");
    expect(decodeURIComponent(quote.getAttribute("href")!)).toContain("plano Casamento Premium");
  });

  it("lays the made-to-measure plan under the others, without hiding what those share", () => {
    const all = [...EVENT_PLANS, CUSTOM_PLAN].map((p, i) => toPlanInfo({ id: `e${i}`, ...p }));
    render(<PricingSection plans={all} sales={{ whatsapp: "258841234567", email: null }} />);
    // Support is said once, above the cards of the plans that share it.
    expect(screen.getAllByText(SUPPORT_FEATURE)).toHaveLength(1);
    const card = screen.getByRole("heading", { name: "Personalizado" }).closest("li")!;
    expect(card.closest("ul")).toHaveClass("pricing-quoted");
    expect(card).toHaveTextContent("Um modelo desenhado de raiz para vocês");
    expect(within(card).getByRole("link", { name: "Pedir orçamento" })).toBeInTheDocument();
    // No price at all, not even "0+".
    expect(card).toHaveTextContent("Sob orçamento");
    expect(card).not.toHaveTextContent("MZN");
    expect(within(card).queryByText("Outro dia")).toBeNull();
  });

  it("remembers the plan chosen, and Grátis forgets it", () => {
    render(<PricingSection plans={EVENT_PLANS.map((p, i) => toPlanInfo({ id: `e${i}`, ...p }))} />);
    fireEvent.click(screen.getByRole("link", { name: "Escolher Completo" }));
    expect(readChosenPlan()).toBe("Completo");
    fireEvent.click(screen.getByRole("link", { name: "Começar grátis" }));
    expect(readChosenPlan()).toBeNull();
  });

  it("has no contact links without a number", () => {
    render(<PricingSection plans={plans} />);
    expect(screen.getAllByRole("link").every((a) => a.getAttribute("href")!.startsWith("/criar-convite"))).toBe(true);
    expect(screen.getAllByRole("link").map((a) => a.textContent)).not.toContain("Pedir orçamento");
  });

  it("shows nothing without plans (the brand-only site has no database)", () => {
    const { container } = render(<PricingSection plans={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
