import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

vi.mock("@/lib/posthog-client", () => ({ trackSalesContact: vi.fn() }));

import MarketingLanding from "./MarketingLanding";

const WHATSAPP = "https://wa.me/258841234567?text=Ol%C3%A1";

function primaryButtons() {
  return [...document.querySelectorAll<HTMLAnchorElement>(".landing-cta-row .btn-primary")];
}

describe("<MarketingLanding /> calls to action", () => {
  it("names WhatsApp on every contact button and adds the phone bar", () => {
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={WHATSAPP} />);
    const buttons = primaryButtons();
    expect(buttons).toHaveLength(2);
    for (const b of buttons) {
      expect(b).toHaveTextContent("Falar no WhatsApp");
      expect(b).toHaveAttribute("href", WHATSAPP);
    }
    // The nav says the same as the buttons: one action, one name.
    expect(screen.getAllByRole("link", { name: "Falar no WhatsApp" })).toHaveLength(3);
    expect(document.querySelector(".sticky-contact-bar a")).toHaveAttribute("href", WHATSAPP);
    expect(screen.getAllByRole("link", { name: /Ver exemplos/ })).toHaveLength(2);
  });

  it("says email when the contact is an email address", () => {
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl="mailto:ola@vitana.example" />);
    for (const b of primaryButtons()) expect(b).toHaveTextContent("Enviar-nos um email");
  });

  it("keeps a filled action and drops 'falem connosco' when no contact is set", () => {
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={null} />);
    const buttons = primaryButtons();
    expect(buttons).toHaveLength(2);
    for (const b of buttons) {
      expect(b).toHaveTextContent("Ver os modelos");
      expect(b).toHaveAttribute("href", "/demos");
    }
    expect(screen.queryByRole("link", { name: /Ver exemplos/ })).toBeNull();
    const closing = screen.getByRole("heading", { name: "Prontos para o vosso convite?" }).parentElement!;
    expect(closing.textContent).not.toMatch(/falem connosco/i);
    expect(document.querySelector(".sticky-contact-bar")).toBeNull();
  });

  it("offers account creation on the shared app, pinned on phones too", () => {
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={WHATSAPP} selfService />);
    for (const b of primaryButtons()) {
      expect(b).toHaveTextContent("Criar o meu convite");
      expect(b).toHaveAttribute("href", "/criar-conta");
    }
    const closing = screen.getByRole("heading", { name: "Prontos para o vosso convite?" }).parentElement!;
    expect(within(closing).getByText("Criem a conta com o vosso telemóvel")).toBeInTheDocument();
    expect(document.querySelector(".sticky-contact-bar a")).toHaveAttribute("href", "/criar-conta");
    expect(screen.getAllByRole("link", { name: "Criar o meu convite" }).length).toBeGreaterThanOrEqual(3);
  });
});

describe("<MarketingLanding /> footer", () => {
  it("lists our WhatsApp numbers on the shared app too", () => {
    const whatsapps = [{ label: "+258 84 123 4567", href: WHATSAPP }, { label: "+258 86 123 4567", href: "https://wa.me/258861234567" }];
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={WHATSAPP} whatsapps={whatsapps} selfService />);
    const footer = document.querySelector("footer")!;
    expect(footer).toHaveTextContent("WhatsApp: +258 84 123 4567 ou +258 86 123 4567");
    expect(within(footer).getByRole("link", { name: "+258 86 123 4567" })).toHaveAttribute("href", "https://wa.me/258861234567");
  });
});

describe("<MarketingLanding /> copy", () => {
  const text = () => document.body.textContent ?? "";

  // One shared app in every mode: no customer has a site, number or database of their own.
  for (const [label, selfService] of [["the brand site", false], ["the shared app", true]] as const) {
    it(`describes the shared app on ${label}`, () => {
      render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={WHATSAPP} selfService={selfService} />);
      expect(text()).toContain("vitana.rsvp/ana-e-joao/sabado/");
      expect(text()).toContain("pelo número do Vitana.rsvp");
      expect(text()).not.toContain("ana-e-joao.vitana.rsvp");
      expect(text()).not.toMatch(/instalação|vosso (próprio )?número|base de dados|Preparamos/);
      expect(document.querySelector(".wa-name")).toHaveTextContent("Vitana.rsvp");
    });
  }

  it("has us create the account when visitors can't sign up here", () => {
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={WHATSAPP} />);
    expect(text()).toContain("Falem connosco e criamos a vossa conta");
  });

  it("takes its example addresses from this site's own host", () => {
    render(<MarketingLanding siteUrl="https://convites.example" contactUrl={null} />);
    expect(text()).toContain("convites.example/ana-e-joao");
  });
});
