import { describe, it, expect } from "vitest";
import { TEMPLATES, CATEGORIES, getTemplate, resolveDecoration, resolveStartingTemplateId, templatesFor } from "./templates";

describe("TEMPLATES catalog", () => {
  it("has unique ids", () => {
    const ids = TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every template's category is one of the declared CATEGORIES", () => {
    for (const t of TEMPLATES) {
      expect(CATEGORIES).toContain(t.category);
    }
  });

  it("includes the default 'vitana' template", () => {
    expect(TEMPLATES.some((t) => t.id === "vitana")).toBe(true);
  });
});

describe("getTemplate", () => {
  it("returns the matching template by id", () => {
    expect(getTemplate("onyx").name).toBe("Mpingo Real");
  });

  it("falls back to the first template for an unknown id", () => {
    expect(getTemplate("does-not-exist")).toBe(TEMPLATES[0]);
  });

  it("falls back to the first template for an empty id", () => {
    expect(getTemplate("")).toBe(TEMPLATES[0]);
  });
});

describe("existing templates keep their look", () => {
  // Invitations that never picked a layout follow their template's (see
  // resolveLayout), so changing an existing template's layout silently
  // restyles every live invitation that uses it — which is what #93 did.
  // New layouts go on new templates; these ids stay classic.
  const CLASSIC_TEMPLATE_IDS = ["vitana", "onyx", "bazaruto", "sakura", "minimal", "emerald", "tofo", "capulana", "marfim"];

  it.each(CLASSIC_TEMPLATE_IDS.filter((id) => id !== "marfim"))("%s has no corner flowers unless the couple turns them on", (id) => {
    expect(getTemplate(id).styles.decoration ?? "none").toBe("none");
  });

  it.each(CLASSIC_TEMPLATE_IDS)("%s stays on the classic layout", (id) => {
    const t = TEMPLATES.find((x) => x.id === id);
    expect(t, `template "${id}" must not be removed`).toBeDefined();
    expect(t!.styles.layout).toBe("classic");
  });
});

describe("resolveDecoration", () => {
  it("follows the template when the invitation hasn't chosen", () => {
    expect(resolveDecoration(null, getTemplate("marfim"))).toBe("flowers");
    expect(resolveDecoration(undefined, getTemplate("onyx"))).toBe("none");
  });

  it("uses the invitation's own choice over the template's", () => {
    expect(resolveDecoration("flowers", getTemplate("onyx"))).toBe("flowers");
    expect(resolveDecoration("none", getTemplate("marfim"))).toBe("none");
  });
});

describe("resolveStartingTemplateId", () => {
  it("uses the requested template when it exists", () => {
    const id = TEMPLATES[1].id;
    expect(resolveStartingTemplateId(id)).toBe(id);
  });

  it("falls back for a missing or unknown id", () => {
    expect(resolveStartingTemplateId(null)).toBe("onyx");
    expect(resolveStartingTemplateId("nope")).toBe("onyx");
  });
});

describe("birthday templates", () => {
  it("offers Noite de Festa to birthdays only, with its balloons, and keeps it out of the wedding gallery", async () => {
    const { templatesFor, getTemplate } = await import("./templates");
    expect(templatesFor("birthday").map((t) => t.id)).toEqual(["festa", "noite-de-festa", "princesa-de-deus", "principe-de-deus", "noite-lilas", "lilas-ouro-rosa", "livro-de-historias"]);
    expect(templatesFor("wedding").some((t) => t.forType === "birthday")).toBe(false);
    const night = getTemplate("noite-de-festa");
    expect(night.styles).toMatchObject({ decoration: "balloons", layout: "classic", specialEffect: "confetti" });
    expect(night.colors).toMatchObject({ bg: "#101426", primary: "#FFD166", secondary: "#FF6B6B" });
  });

  it("has Princesa de Deus for birthdays, with its regal layout and gold on royal purple", async () => {
    const { getTemplate, templatesFor } = await import("./templates");
    const { resolveLayout } = await import("./layouts");
    const queen = getTemplate("princesa-de-deus");
    expect(queen.forType).toBe("birthday");
    expect(queen.styles).toMatchObject({ layout: "regal", photoShape: "arch", decoration: "none", splash: "regal" });
    expect(queen.colors).toMatchObject({ bg: "#2E1650", primary: "#F2CF7A" });
    expect(templatesFor("wedding").some((t) => t.id === "princesa-de-deus")).toBe(false);
    // An invitation follows its template unless it picked a layout itself.
    expect(resolveLayout("centered", queen.styles.layout)).toBe("regal");
    expect(resolveLayout("classic", queen.styles.layout)).toBe("classic");
  });

  it("has Principe de Deus for boys: the same regal opening in navy and gold", async () => {
    const { getTemplate, templatesFor } = await import("./templates");
    const prince = getTemplate("principe-de-deus");
    expect(prince.forType).toBe("birthday");
    expect(prince.styles).toMatchObject({ layout: "regal", photoShape: "arch", splash: "regal" });
    expect(prince.colors).toMatchObject({ bg: "#172A5E", primary: "#F2CF7A" });
    expect(templatesFor("wedding").some((t) => t.id === "principe-de-deus")).toBe(false);
  });

  it("has Noite Lilás for birthdays: the regal opening in rose gold on lilac, with a beige light palette", async () => {
    const { getTemplate, templatesFor } = await import("./templates");
    const lilac = getTemplate("noite-lilas");
    expect(lilac.forType).toBe("birthday");
    expect(lilac.styles).toMatchObject({ layout: "regal", photoShape: "arch", decoration: "none", splash: "regal" });
    expect(lilac.colors).toMatchObject({ bg: "#251B30", primary: "#E9B8A3", secondary: "#F0A6B9", text: "#F6EBDD" });
    expect(lilac.lightColors).toMatchObject({ bg: "#FAF4EF", primary: "#985A50" });
    expect(lilac.defaultTheme).toBe("dark");
    expect(templatesFor("wedding").some((t) => t.id === "noite-lilas")).toBe(false);
  });

  it("has Lilás e Ouro Rosa: the regal opening in lilac, rose, rose gold and beige, opening light", async () => {
    const { getTemplate, templatesFor } = await import("./templates");
    const t = getTemplate("lilas-ouro-rosa");
    expect(t.forType).toBe("birthday");
    expect(t.styles).toMatchObject({ layout: "regal", photoShape: "arch", splash: "regal" });
    expect(t.colors).toMatchObject({ bg: "#F6EDE2", card: "#EEE3F6", splash: "#E8DBF2", primary: "#8A4E57", secondary: "#6F55A0", muted: "#8E4A64" });
    expect(t.category).not.toBe("Dark");
    expect(t.defaultTheme).toBe("light");
    expect(templatesFor("wedding").some((w) => w.id === "lilas-ouro-rosa")).toBe(false);
  });

  it("gives only Lilás e Ouro Rosa sparkles when its countdown ticks", () => {
    expect(TEMPLATES.filter((t) => t.styles.countdownTick).map((t) => [t.id, t.styles.countdownTick])).toEqual([["lilas-ouro-rosa", "sparkles"]]);
  });

  it("keeps every text colour of Lilás e Ouro Rosa AA on its page, panels and cover", async () => {
    const { getTemplate } = await import("./templates");
    const c = getTemplate("lilas-ouro-rosa").colors;
    const lum = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: string, b: string) => { const [lo, hi] = [lum(a), lum(b)].sort((x, y) => x - y); return (hi + 0.05) / (lo + 0.05); };
    for (const fg of [c.primary, c.secondary, c.text, c.muted]) {
      for (const bg of [c.bg, c.card, c.splash!]) expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(c.onPrimary!, c.primary)).toBeGreaterThanOrEqual(4.5);
  });

  it("shows Lilás e Ouro Rosa dark in its own lit lilac, AA throughout, and leaves other light templates on the plain dark", async () => {
    const { getTemplate } = await import("./templates");
    const { resolveInviteColors } = await import("./invite-colors");
    const t = getTemplate("lilas-ouro-rosa");
    const c = resolveInviteColors({}, t, "dark");
    expect(c).toMatchObject({ bg: "#554469", card: "#5F4C74", splash: "#5B496F", primary: "#F6D0C2" });
    const lum = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: string, b: string) => { const [lo, hi] = [lum(a), lum(b)].sort((x, y) => x - y); return (hi + 0.05) / (lo + 0.05); };
    expect(lum(c.bg)).toBeGreaterThan(lum("#1A1A1A"));
    for (const fg of [c.primary, c.secondary, c.text, c.muted, c.label!]) {
      for (const bg of [c.bg, c.card, c.splash!]) expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(c.onPrimary!, c.primary)).toBeGreaterThanOrEqual(4.5);
    // The disabled send button shows the text colour on it.
    expect(contrast(c.text, c.disabled!)).toBeGreaterThanOrEqual(4.5);
    // Its own nav bar and rose-gold age, in dark only.
    expect(c.nav).toBeTruthy();
    expect(c.ageGold).toContain("linear-gradient");
    const light = resolveInviteColors({}, t, "light");
    expect(light.nav).toBeUndefined();
    expect(light.ageGold).toBeUndefined();
    expect(resolveInviteColors({}, t, "light").bg).toBe("#F6EDE2");
    expect(resolveInviteColors({}, getTemplate("festa"), "dark").bg).toBe("#0A0A0A");
  });

  it("leaves the existing birthday templates on the classic layout", async () => {
    const { getTemplate } = await import("./templates");
    expect(getTemplate("festa").styles.layout).toBe("classic");
    expect(getTemplate("noite-de-festa").styles.layout).toBe("classic");
    expect(getTemplate("festa").styles.splash).toBeUndefined();
    expect(getTemplate("noite-de-festa").styles.splash).toBeUndefined();
  });

  it("starts a birthday on the regal cover only with a regal template (Princesa de Deus, Noite Lilás)", async () => {
    const { birthdayInvitationDefaults } = await import("./invitation-types");
    expect(birthdayInvitationDefaults({ honoreeName: "Anniyah", honoreePronoun: "ela", templateId: "princesa-de-deus" }).splashStyle).toBe("regal");
    expect(birthdayInvitationDefaults({ honoreeName: "Anniyah", honoreePronoun: "ela", templateId: "noite-lilas" }).splashStyle).toBe("regal");
    expect(birthdayInvitationDefaults({ honoreeName: "Anniyah", honoreePronoun: "ela", templateId: "lilas-ouro-rosa" }).splashStyle).toBe("regal");
    expect(birthdayInvitationDefaults({ honoreeName: "Anniyah", honoreePronoun: "ela", templateId: "festa" })).not.toHaveProperty("splashStyle");
  });

  it("starts a birthday on the template chosen in the form, Festa otherwise", async () => {
    const { birthdayInvitationDefaults } = await import("./invitation-types");
    expect(birthdayInvitationDefaults({ honoreeName: "Ayla", honoreePronoun: "ela", templateId: "noite-de-festa" }).templateId).toBe("noite-de-festa");
    expect(birthdayInvitationDefaults({ honoreeName: "Ayla", honoreePronoun: "ela" }).templateId).toBe("festa");
  });
});

describe("retired templates", () => {
  it("are offered nowhere but still draw the invitations that use them", () => {
    expect(templatesFor("wedding").map((t) => t.id)).toEqual(["onyx", "marfim", "revista", "portas-do-jardim", "album"]);
    const retired = TEMPLATES.filter((t) => t.retired);
    expect(retired.map((t) => t.id)).toEqual(["vitana", "bazaruto", "sakura", "minimal", "emerald", "tofo", "capulana"]);
    for (const t of retired) {
      expect(getTemplate(t.id)).toBe(t);
      expect(templatesFor("birthday")).not.toContain(t);
    }
  });
});
