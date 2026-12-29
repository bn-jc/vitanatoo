import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";

vi.mock("@/lib/posthog-client", () => ({ trackSalesContact: vi.fn() }));
// ThemeToggle reads the theme from the document; not what these tests are about.
vi.mock("@/components/ui/ThemeToggle", () => ({ default: () => null }));

import DemosPage from "./page";

afterEach(() => vi.unstubAllEnvs());

function nextSection() {
  return document.querySelector(".demos-next");
}

describe("/demos", () => {
  it("lists every demo, each card named by its template rather than the thumbnail's text", () => {
    vi.stubEnv("INSTANCE_MODE", "marketing");
    render(<DemosPage />);
    const cards = document.querySelectorAll<HTMLAnchorElement>("a.demo-card");
    expect([...cards].map((a) => a.getAttribute("href"))).toEqual(Object.keys(DEMO_INVITATIONS).map((s) => `/${s}`));
    for (const card of cards) {
      expect(card.querySelector(".demo-card-preview")).toHaveAttribute("aria-hidden", "true");
    }
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Um convite de exemplo para cada modelo");
  });

  it("ends with the sales contact on the brand site", () => {
    vi.stubEnv("INSTANCE_MODE", "marketing");
    vi.stubEnv("SALES_WHATSAPP", "258841234567");
    render(<DemosPage />);
    const action = nextSection()?.querySelector("a.btn-primary");
    expect(action).toHaveTextContent("Falar no WhatsApp");
    expect(action?.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/258841234567/);
    expect(screen.getAllByRole("link", { name: "Falar no WhatsApp" })).toHaveLength(2);
  });

  it("offers the account on the shared app", () => {
    vi.stubEnv("INSTANCE_MODE", "platform");
    render(<DemosPage />);
    expect(nextSection()?.querySelector("a.btn-primary")).toHaveAttribute("href", "/criar-convite");
  });

  it("has nobody to contact on a couple's instance, and the brand leads back to the dashboard", () => {
    vi.stubEnv("INSTANCE_MODE", "couple");
    vi.stubEnv("SALES_WHATSAPP", "258841234567");
    render(<DemosPage />);
    expect(nextSection()).toBeNull();
    expect(document.querySelector("a.brand")).toHaveAttribute("href", "/dashboard");
    expect(screen.queryByRole("link", { name: "Falar no WhatsApp" })).toBeNull();
  });
});
