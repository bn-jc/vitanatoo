import { describe, it, expect } from "vitest";
import { birthdayInvitationDefaults } from "./invitation-types";
import { DEMO_INVITATIONS } from "./demo-invitations";
import { resolveInviteColors } from "./invite-colors";
import type { Invitation } from "./invitations";
import { switchTemplate, templateSetup } from "./template-setup";
import { TEMPLATES, templatesFor } from "./templates";

const FEATURED = TEMPLATES.filter((t) => t.setup);

function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [lo, hi] = [lum(a), lum(b)].sort((x, y) => x - y);
  return (hi + 0.05) / (lo + 0.05);
}

describe("templates built around features", () => {
  it("each bring a different set, not just different colours", () => {
    expect(FEATURED.map((t) => t.id)).toEqual(["revista", "portas-do-jardim", "album", "livro-de-historias"]);
    const looks = FEATURED.map((t) => JSON.stringify([t.setup, t.styles.layout]));
    expect(new Set(looks).size).toBe(FEATURED.length);
  });

  it.each(FEATURED.map((t) => [t.id, t] as const))("%s keeps its text AA on the page and panels, light and dark", (_id, t) => {
    for (const theme of ["light", "dark"] as const) {
      const c = resolveInviteColors({}, t, theme);
      for (const fg of [c.primary, c.secondary, c.text, c.muted]) {
        for (const bg of [c.bg, c.card]) expect(contrast(fg, bg), `${theme} ${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast(c.onPrimary ?? "#FFFFFF", c.primary)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.onFill ?? "#FFFFFF", c.primary)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("have a line saying what sets them apart, and a demo that shows it, like every template offered", () => {
    for (const t of [...templatesFor("wedding"), ...templatesFor("birthday")]) expect(t.about, t.id).toBeTruthy();
    for (const t of FEATURED) {
      const demo = Object.values(DEMO_INVITATIONS).find((inv) => inv.templateId === t.id);
      expect(demo, t.id).toMatchObject(templateSetup(t.id));
    }
  });
});

describe("templateSetup", () => {
  it("turns the template's features on, with its own photo shape and effect", () => {
    expect(templateSetup("album")).toMatchObject({ templateId: "album", splashStyle: "envelope", splashReveal: true, galleryLayout: "stacked", dateStyle: "calendar", photoShape: "polaroid" });
  });

  it("sets nothing but the template on one made before setups, and the cover on a regal one", () => {
    expect(templateSetup("marfim")).toEqual({ templateId: "marfim" });
    expect(templateSetup("princesa-de-deus")).toEqual({ templateId: "princesa-de-deus", splashStyle: "regal" });
  });

  it("starts a birthday on its template's features", () => {
    expect(birthdayInvitationDefaults({ honoreeName: "Ayla", honoreePronoun: "ela", templateId: "livro-de-historias" })).toMatchObject({ splashStyle: "gatefold", specialEffect: "balloons", programStyle: "timeline" });
  });
});

describe("switchTemplate", () => {
  it("takes back what the old template set, but not what the owner chose since", () => {
    const inv = { ...templateSetup("album"), galleryLayout: "masonry", verseText: "Tudo crê" } as Partial<Invitation>;
    const next = { ...inv, ...switchTemplate(inv, "marfim") };
    expect(next).toMatchObject({ templateId: "marfim", splashReveal: false, dateStyle: null, photoShape: "square", galleryLayout: "masonry", verseText: "Tudo crê" });
  });

  it("changes only the template between two that have no setup", () => {
    expect(switchTemplate({ templateId: "onyx", splashStyle: "seal", photoShape: "heart" }, "marfim")).toEqual({ templateId: "marfim" });
  });

  it("puts the envelope back when leaving the crowned cover", () => {
    expect(switchTemplate({ templateId: "princesa-de-deus", splashStyle: "regal" }, "festa").splashStyle).toBe("envelope");
    expect(switchTemplate({ templateId: "festa", splashStyle: "regal" }, "noite-de-festa").splashStyle).toBe("envelope");
    expect(switchTemplate({ templateId: "festa" }, "noite-lilas").splashStyle).toBe("regal");
  });

  it("never touches texts, photos or colours", () => {
    for (const t of TEMPLATES) {
      const keys = Object.keys(switchTemplate({ ...templateSetup("album") }, t.id));
      for (const k of keys) expect(["templateId", "splashStyle", "splashReveal", "galleryLayout", "programStyle", "dateStyle", "photoShape", "borderStyle", "specialEffect", "layout", "decoration"]).toContain(k);
    }
  });
});
