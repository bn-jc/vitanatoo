import { describe, it, expect, afterEach, vi } from "vitest";
import { buildSalesContactUrl, getInstanceMode, getLandingContactMessage, getSalesContact, isMarketingInstance, salesWhatsAppNumbers } from "./instance-mode";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getInstanceMode", () => {
  it("defaults to couple when INSTANCE_MODE is unset", () => {
    vi.stubEnv("INSTANCE_MODE", "");
    expect(getInstanceMode()).toBe("couple");
    expect(isMarketingInstance()).toBe(false);
  });

  it("recognises marketing, case- and whitespace-insensitively", () => {
    vi.stubEnv("INSTANCE_MODE", " Marketing ");
    expect(getInstanceMode()).toBe("marketing");
    expect(isMarketingInstance()).toBe(true);
  });

  it("treats unknown values as couple (the safe default)", () => {
    vi.stubEnv("INSTANCE_MODE", "sales");
    expect(getInstanceMode()).toBe("couple");
  });
});

describe("getSalesContact", () => {
  it("keeps only digits of SALES_WHATSAPP", () => {
    vi.stubEnv("SALES_WHATSAPP", "+258 84 123 4567");
    vi.stubEnv("SALES_EMAIL", " ola@vitana.rsvp ");
    expect(getSalesContact()).toEqual({ whatsapp: "258841234567", otherWhatsapps: [], email: "ola@vitana.rsvp" });
  });

  it("takes several numbers, adding 258 to the ones without it", () => {
    vi.stubEnv("SALES_WHATSAPP", "84 123 4567, +258 86 123 4567");
    expect(getSalesContact()).toMatchObject({ whatsapp: "258841234567", otherWhatsapps: ["258861234567"] });
  });

  it.each(["marketing", "platform"])("uses Vitana's own numbers on %s when unset", (mode) => {
    vi.stubEnv("INSTANCE_MODE", mode);
    vi.stubEnv("SALES_WHATSAPP", "");
    expect(salesWhatsAppNumbers(getSalesContact(), "Olá")).toEqual([
      { label: "+258 86 296 4808", href: "https://wa.me/258862964808?text=Ol%C3%A1" },
      { label: "+258 84 616 0371", href: "https://wa.me/258846160371?text=Ol%C3%A1" },
    ]);
  });

  it("returns nulls when unset on a couple's instance", () => {
    vi.stubEnv("INSTANCE_MODE", "couple");
    vi.stubEnv("SALES_WHATSAPP", "");
    vi.stubEnv("SALES_EMAIL", "");
    expect(getSalesContact()).toEqual({ whatsapp: null, otherWhatsapps: [], email: null });
  });
});

describe("buildSalesContactUrl", () => {
  it("prefers WhatsApp, with the message pre-filled", () => {
    const url = buildSalesContactUrl({ whatsapp: "258841234567", email: "ola@vitana.rsvp" }, "Quero o modelo Onyx");
    expect(url).toBe("https://wa.me/258841234567?text=Quero%20o%20modelo%20Onyx");
  });

  it("falls back to mailto: when only an email is configured", () => {
    const url = buildSalesContactUrl({ whatsapp: null, email: "ola@vitana.rsvp" }, "Olá");
    expect(url).toBe("mailto:ola@vitana.rsvp?subject=Vitana.rsvp&body=Ol%C3%A1");
  });

  it("returns null when no contact is configured", () => {
    expect(buildSalesContactUrl({ whatsapp: null, email: null }, "Olá")).toBeNull();
  });
});

describe("getLandingContactMessage", () => {
  it("mentions the invitation when the visitor came from one", () => {
    expect(getLandingContactMessage("invite")).toMatch(/Vi um convite feito com o Vitana\.rsvp/);
  });

  it("uses the generic greeting otherwise", () => {
    const generic = "Olá! Gostaria de saber mais sobre os convites do Vitana.rsvp.";
    expect(getLandingContactMessage()).toBe(generic);
    expect(getLandingContactMessage("demo")).toBe(generic);
  });
});
