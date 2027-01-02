import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/lib/posthog-client", () => ({ trackSalesContact: vi.fn() }));
// ThemeToggle reads the theme from the document; not what these tests are about.
vi.mock("@/components/ui/ThemeToggle", () => ({ default: () => null }));

import TermsPage from "./page";

afterEach(() => vi.unstubAllEnvs());

describe("/terms", () => {
  it("describes the shared app, not a private installation per couple", () => {
    vi.stubEnv("INSTANCE_MODE", "platform");
    render(<TermsPage />);
    const text = document.body.textContent ?? "";
    expect(text).toContain("número de WhatsApp da Vitana");
    expect(text).toContain("código de 6 dígitos");
    expect(text).toContain("vitana.rsvp/criar-conta");
    // The old model: an installation of their own, their own number and email, passwords.
    expect(text).not.toMatch(/instalação|palavra-passe temporária|número de WhatsApp do próprio casal|restrições alimentares/i);
    // The retention src/lib/retention.ts enforces, in its own numbers.
    expect(text).toContain("2 semanas depois da data do evento no plano Grátis, e 2 meses depois nos planos pagos");
    expect(text).toContain("mantêm os 6 meses que tinham");
    expect(text).toContain("avisamos por e-mail pelo menos 3 dias antes");
    // And the plans' rules (src/lib/plan-limits.ts).
    expect(text).toContain("até 100 pessoas e um convite publicado de cada vez por conta");
  });

  it("shares the brand pages' nav and offers the contact on the brand site", () => {
    vi.stubEnv("INSTANCE_MODE", "marketing");
    vi.stubEnv("SALES_WHATSAPP", "258840000000");
    render(<TermsPage />);
    expect(document.querySelector(".mkt-root")).not.toBeNull();
    expect(screen.getByRole("link", { name: "+258 84 000 0000" })).toHaveAttribute("href", expect.stringContaining("wa.me/258840000000"));
  });
});
