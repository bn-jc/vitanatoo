import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";

vi.mock("@/lib/posthog-client", () => ({ trackSalesContact: vi.fn() }));

import { EVENT_PLANS, toPlanInfo } from "@/lib/plans";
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
      expect(b).toHaveAttribute("href", "/criar-convite");
    }
    const closing = screen.getByRole("heading", { name: "Prontos para o vosso convite?" }).parentElement!;
    expect(within(closing).getByText("Escrevam os nomes e a data")).toBeInTheDocument();
    expect(document.querySelector(".sticky-contact-bar a")).toHaveAttribute("href", "/criar-convite");
    expect(screen.getAllByRole("link", { name: "Criar o meu convite" }).length).toBeGreaterThanOrEqual(3);
  });
});

describe("<MarketingLanding /> with the plans", () => {
  const plans = EVENT_PLANS.map((p, i) => toPlanInfo({ id: `e${i}`, ...p }));

  it("says what's free, and what comes with a paid plan", () => {
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={WHATSAPP} selfService plans={plans} />);
    expect(screen.getByRole("link", { name: "Grátis até 100 pessoas" })).toHaveAttribute("href", "#precos");
    expect(screen.getByRole("link", { name: "Preços" })).toHaveAttribute("href", "#precos");
    // The message in the hero is the paid plans' one: the page says so beside it.
    expect(document.body.textContent).toContain("Grátis até 100 pessoas, enviado por vocês no WhatsApp.");
    expect(document.body.textContent).toContain("Nos planos pagos, a Vitana envia esta mensagem por vocês");
    // The real couple comes early, right after the models.
    const titles = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(titles.indexOf("Um casamento com a Vitana")).toBe(titles.indexOf("Um modelo para cada festa") + 1);
    // How a plan is paid for, by the prices.
    expect(within(screen.getByRole("list", { name: "Como se paga" })).getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("Lembrete automático a quem não respondeu")).toHaveTextContent(/Plano pago$/);
    expect(screen.getByText("Quantos vêm e o nome dos acompanhantes")).not.toHaveTextContent("Plano pago");
    fireEvent.click(screen.getByRole("button", { name: "É mesmo grátis?" }));
    expect(document.body.textContent).toContain("são vocês a enviar cada convite, do vosso próprio WhatsApp");
  });

  it("promises nothing free where there are no plans", () => {
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={WHATSAPP} />);
    expect(document.body.textContent).not.toMatch(/grátis|planos? pagos?/i);
    expect(screen.queryByRole("link", { name: "Preços" })).toBeNull();
  });
});

describe("<MarketingLanding /> structure", () => {
  it("has one main landmark, without the footer, and opens on the guests' question", () => {
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={WHATSAPP} selfService plans={EVENT_PLANS.map((p, i) => toPlanInfo({ id: `e${i}`, ...p }))} />);
    const main = screen.getByRole("main");
    expect(main).toContainElement(screen.getByRole("heading", { level: 1 }));
    expect(main.querySelector("footer")).toBeNull();
    expect(screen.getByRole("button", { name: "Os convidados precisam de criar conta?" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "É mesmo grátis?" })).toHaveAttribute("aria-expanded", "false");
  });
});

describe("<MarketingLanding /> footer", () => {
  it("links to our Instagram, whatever the contact", () => {
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={null} />);
    const footer = document.querySelector("footer")!;
    expect(within(footer).getByRole("link", { name: "@vitana.rsvp" })).toHaveAttribute("href", "https://www.instagram.com/vitana.rsvp/");
  });

  it("shows our WhatsApp number on the shared app too", () => {
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={WHATSAPP} whatsapp={{ label: "+258 84 123 4567", href: WHATSAPP }} selfService />);
    const footer = document.querySelector("footer")!;
    expect(within(footer).getByRole("link", { name: "+258 84 123 4567" })).toHaveAttribute("href", WHATSAPP);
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

  it("says who guests' data is shared with, as the terms do", () => {
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={WHATSAPP} />);
    fireEvent.click(screen.getByRole("button", { name: /dados dos convidados/ }));
    expect(text()).toContain("o WhatsApp (Meta), que entrega as mensagens");
    expect(text()).not.toMatch(/partilhados com terceiros/);
  });

  it("shows models of both kinds, each opening its demo", () => {
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={WHATSAPP} />);
    const models = within(screen.getByRole("region", { name: "Um modelo para cada festa" }));
    expect(models.getByRole("link", { name: /Revista/ })).toHaveAttribute("href", "/demo-revista");
    expect(models.getAllByRole("link", { name: /Aniversário/ }).map((a) => a.getAttribute("href"))).toEqual(["/demo-princesa", "/demo-noite-de-festa"]);
    expect(models.getByRole("link", { name: /Ver todos os modelos/ })).toHaveAttribute("href", "/demos");
  });

  it("has us create the account when visitors can't sign up here", () => {
    render(<MarketingLanding siteUrl="https://vitana.rsvp" contactUrl={WHATSAPP} />);
    expect(text()).toContain("Falem connosco e criamos a vossa conta");
  });

  it("takes its example addresses from this site's own host", () => {
    render(<MarketingLanding siteUrl="https://convites.example" contactUrl={null} />);
    expect(text()).toContain("convites.example/ana-e-joao");
  });
});
