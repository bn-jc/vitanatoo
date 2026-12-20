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
    expect(screen.getByRole("link", { name: "Falar connosco" })).toHaveAttribute("href", WHATSAPP);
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

  it("offers account creation on the shared app, with no contact bar", () => {
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={WHATSAPP} selfService />);
    for (const b of primaryButtons()) {
      expect(b).toHaveTextContent("Criar o meu convite");
      expect(b).toHaveAttribute("href", "/criar-conta");
    }
    const closing = screen.getByRole("heading", { name: "Prontos para o vosso convite?" }).parentElement!;
    expect(within(closing).getByText(/criem a conta em minutos/)).toBeInTheDocument();
    expect(document.querySelector(".sticky-contact-bar")).toBeNull();
  });
});

describe("<MarketingLanding /> copy", () => {
  const text = () => document.body.textContent ?? "";

  it("describes the managed service on the brand site: their own site, number and database", () => {
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={WHATSAPP} />);
    expect(text()).toContain("ana-e-joao.vitana.rsvp");
    expect(text()).toContain("do vosso número");
    expect(text()).toContain("a sua própria base de dados");
    expect(text()).not.toMatch(/instalação/);
  });

  it("never promises the shared app's customers their own number, subdomain or database", () => {
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={WHATSAPP} selfService />);
    expect(text()).toContain("vitana.rsvp/ana-e-joao/sabado/");
    expect(text()).toContain("pelo número do Vitana.rsvp");
    expect(text()).not.toContain("ana-e-joao.vitana.rsvp");
    expect(text()).not.toMatch(/vosso (próprio )?número|base de dados|falem connosco|Preparamos/);
    // The sample chat is with Vitana, not the couple.
    expect(document.querySelector(".wa-name")).toHaveTextContent("Vitana.rsvp");
  });

  it("takes its example addresses from this site's own host", () => {
    render(<MarketingLanding siteUrl="https://convites.example" contactUrl={null} />);
    expect(text()).toContain("ana-e-joao.convites.example");
  });
});
