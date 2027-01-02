import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
vi.mock("@/lib/posthog-client", () => ({ trackSalesContact: vi.fn() }));

import PricingSection from "./PricingSection";
import { readChosenPlan } from "@/lib/chosen-plan";
import { EVENT_PLANS, planExtras, toPlanInfo } from "@/lib/plans";
import { withOffer } from "@/lib/plan-offer";
import { SAMPLE_PLANS } from "@/test/samplePlans";

const plans = SAMPLE_PLANS.map((p, i) => toPlanInfo({ id: `p${i}`, ...p }));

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
    expect(cards[0]).toMatch(/Grátis.*Até 100 pessoas.*Enviam vocês.*0 MZN.*vosso próprio WhatsApp.*até 2 semanas depois/);
    expect(screen.getByRole("link", { name: "Começar grátis" })).toHaveAttribute("href", "/criar-convite");
    expect(cards[1]).toMatch(/Pequeno.*Até 100 pessoas.*A Vitana envia por vocês.*500 MZN.*Mais 50 pessoas\+250 MZN.*Outro dia\+250 MZN/);
    expect(cards[2]).toMatch(/Essencial.*Até 200 pessoas.*1 000 MZN.*Mais 100 pessoas\+500 MZN.*Outro dia\+500 MZN/);
    // What they all have is said once, not on each card.
    expect(screen.getAllByText("Lembretes e agradecimentos")).toHaveLength(1);
    expect(screen.getAllByText("Disponível até 2 meses depois do evento")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Escolher Essencial" })).toHaveAttribute("href", "/criar-convite?plano=Essencial");
    expect(cards[3]).toMatch(/Completo.*Até 400 pessoas.*2 000 MZN.*Mais 200 pessoas\+1 000 MZN.*Outro dia\+1 000 MZN/);
  });

  it("says what every plan promises: no cut of the gifts, and free past the party", () => {
    render(<PricingSection plans={EVENT_PLANS.map((p, i) => toPlanInfo({ id: `e${i}`, ...p }))} />);
    const promises = within(screen.getByRole("list", { name: "Em todos os planos" })).getAllByRole("listitem").map((li) => li.textContent);
    expect(promises).toHaveLength(4);
    expect(promises[0]).toMatch(/As prendas são todas vossas.*Não cobramos percentagem/);
    expect(promises[1]).toContain("até 2 semanas depois do evento");
    // The prices come first: that's what "Preços" was tapped for.
    const card = screen.getByRole("heading", { name: "Grátis" });
    expect(card.compareDocumentPosition(screen.getByText("As prendas são todas vossas")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows both prices and the last day during an offer, and nothing of it otherwise", () => {
    const sold = EVENT_PLANS.map((p, i) => toPlanInfo({ id: `e${i}`, ...p }));
    const { rerender } = render(<PricingSection plans={sold} />);
    expect(screen.queryByText(/Preço normal|preços mais baixos/)).toBeNull();
    rerender(<PricingSection plans={withOffer(sold, { name: "Dia dos Namorados", from: "2027-02-10", until: "2027-02-14", prices: { e1: 750 } }, "2027-02-12")} />);
    const card = (name: string) => screen.getByRole("heading", { name }).closest(".pricing-card")!;
    expect(card("Essencial")).toHaveTextContent(/Preço normal: 1.000 MZN.*750 MZN.*Até 14 de fevereiro.*\+375 MZN/);
    expect(card("Completo")).not.toHaveTextContent("Preço normal");
    expect(screen.getByText("Dia dos Namorados:").parentElement).toHaveTextContent("para quem pagar até 14 de fevereiro");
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
