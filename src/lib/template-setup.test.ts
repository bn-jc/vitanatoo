import { existsSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { demoScreens } from "@/components/templates/DemoScreens";
import { birthdayInvitationDefaults } from "./invitation-types";
import { DEMO_INVITATIONS } from "./demo-invitations";
import { resolveInviteColors } from "./invite-colors";
import type { Invitation } from "./invitations";
import { isWorld, resolveLayout } from "./layouts";
import { switchTemplate, templateStart } from "./template-setup";
import { newInvitationDefaults } from "./invitations";
import { getTemplate, TEMPLATES, templatesFor } from "./templates";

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
    expect(FEATURED.map((t) => t.id)).toEqual(["revista", "portas-do-jardim", "album", "vitana-casamentos", "livro-de-historias", "vitana-aniversarios", "otaku", "futebol", "boneca", "safari", "nossa-capulana", "disco-de-ouro"]);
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
      expect(demo, t.id).toBeTruthy();
    }
  });
});

describe("templateStart", () => {
  it("turns the template's features on, with its own photo shape and effect", () => {
    expect(templateStart("album")).toMatchObject({ templateId: "album", splashStyle: "envelope", splashReveal: true, galleryLayout: "stacked", dateStyle: "calendar", photoShape: "polaroid" });
  });

  it("gives a new invitation on an older template what its demo shows too", () => {
    expect(templateStart("marfim")).toMatchObject({ templateId: "marfim", splashStyle: "seal", verseRef: "1 Cor 13:7", askCompanionNames: true });
    expect(templateStart("princesa-de-deus")).toEqual({ templateId: "princesa-de-deus", dateStyle: "calendar", easyReading: true, compactOpening: true, giftsFirst: true, splashStyle: "regal", photoShape: "arch", borderStyle: getTemplate("princesa-de-deus").styles.borderStyle, specialEffect: "confetti" });
  });

  it("never makes up a place, for a template or a plain new wedding", () => {
    const programmes = [newInvitationDefaults({}).programItems, ...TEMPLATES.map((t) => templateStart(t.id).programItems ?? [])];
    for (const item of programmes.flat()) {
      expect(item.location).toBe("");
      expect(item).not.toHaveProperty("map");
    }
  });

  it("starts a birthday on its template's features", () => {
    expect(birthdayInvitationDefaults({ honoreeName: "Ayla", honoreePronoun: "ela", templateId: "livro-de-historias" })).toMatchObject({ splashStyle: "hero", specialEffect: "confetti", splashIntro: "Era uma vez…", programTitle: "Os Capítulos", splashImage: "/demo-art/lua.jpg" });
  });
});

describe("a birthday's page layout", () => {
  const layoutOf = (inv: Partial<Invitation>) => resolveLayout(inv.layout, getTemplate(inv.templateId!).styles.layout);

  it("starts as Real, Editorial or a world of its own on every template, also when changing to it", () => {
    for (const t of templatesFor("birthday")) {
      const created = birthdayInvitationDefaults({ honoreeName: "Ayla", honoreePronoun: "ela", templateId: t.id }) as Partial<Invitation>;
      const layout = layoutOf(created);
      expect(layout === "regal" || layout === "editorial" || isWorld(layout), `${t.id}: ${layout}`).toBe(true);
      for (const from of templatesFor("birthday")) {
        const inv = { type: "birthday", ...templateStart(from.id) } as Partial<Invitation>;
        expect(layoutOf({ ...inv, ...switchTemplate(inv, t.id) }), `${from.id} to ${t.id}`).toBe(layoutOf(created));
      }
    }
  });

  it("stays as it was on the invitations from before", () => {
    for (const id of ["festa", "noite-de-festa", "livro-de-historias"]) expect(layoutOf({ templateId: id, layout: "centered" }), id).toBe("classic");
  });
});

describe("the demos", () => {
  const offered = [...templatesFor("wedding"), ...templatesFor("birthday")];
  const demoOf = (id: string) => Object.values(DEMO_INVITATIONS).find((inv) => inv.templateId === id);

  it("show every option and text their template gives, whichever template it is", () => {
    for (const t of offered.filter((t) => (t.starter || t.setup) && demoOf(t.id))) {
      // The programme's places are the demo's own, and so is anything about its people.
      const start = { ...templateStart(t.id) };
      delete start.programItems;
      delete start.storyContent;
      expect(demoOf(t.id), t.id).toMatchObject(start);
    }
  });

  it("don't show off an extra that picking the wedding template wouldn't give", () => {
    const extras = ["verseText", "dressCode", "programNote", "coupleNote", "closingText", "dateStyle", "programStyle", "splashReveal", "askAttendingCount", "askCompanionNames", "showSeatMap"] as const;
    for (const t of templatesFor("wedding")) {
      for (const key of extras) expect(demoOf(t.id)?.[key] || undefined, `${t.id} ${key}`).toEqual(templateStart(t.id)[key] || undefined);
    }
  });

  it("each have their own couple, welcome sentence and card screens, all bundled", () => {
    const weddings = templatesFor("wedding").map((t) => demoOf(t.id)!);
    for (const key of ["splashImage", "brideImage", "groomImage", "message"] as const) {
      const values = weddings.map((d) => d[key]);
      expect(values.every(Boolean), key).toBe(true);
      expect(new Set(values).size, key).toBe(weddings.length);
    }
    for (const [slug, d] of Object.entries(DEMO_INVITATIONS)) {
      const photos = [d.splashImage, d.brideImage, d.groomImage, d.storyImage, ...(d.galleryImages ?? []).map((g) => g.url)].filter((u) => u?.startsWith("/"));
      for (const file of [...photos, ...demoScreens(slug)]) expect(existsSync(`public${file}`), `${slug} ${file}`).toBe(true);
    }
  });

  it("show only our own bundled drawings, never a photo from elsewhere", () => {
    for (const [slug, d] of Object.entries(DEMO_INVITATIONS)) {
      const pictures = [d.splashImage, d.brideImage, d.groomImage, d.storyImage, d.closingImage, ...(d.galleryImages ?? []).map((g) => g.url)];
      for (const url of pictures.filter(Boolean)) expect(url, slug).toMatch(/^\/demo-art\//);
    }
  });

  /** Their layout frames the couple its own way (invite.css), so the shape alone isn't what a visitor sees twice. */
  const OWN_FRAMES = new Set(["nossa-capulana"]);

  it("each show different features: no cover, gallery or extra twice among the weddings", () => {
    const seen = new Map<string, string>();
    for (const t of templatesFor("wedding")) {
      const d = demoOf(t.id)!;
      const features = [
        `cover ${d.splashStyle}`, ...(d.showGallery ? [`gallery ${d.galleryLayout ?? "grid"}`] : []), `photos ${d.photoShape}${OWN_FRAMES.has(t.id) ? ` ${t.id}` : ""}`,
        ...(["verseText", "dressCode", "programNote", "coupleNote", "splashReveal", "askCompanionNames", "showSeating", "showRegistry", "brideMother"] as const).filter((k) => d[k]),
        ...(d.programStyle === "timeline" ? ["timeline"] : []),
      ];
      for (const feature of features) {
        expect(seen.get(feature), `${feature}: ${t.id}`).toBeUndefined();
        seen.set(feature, t.id);
      }
    }
  });
});

describe("Mpingo Real's black and gold", () => {
  const onyx = getTemplate("onyx");

  it("reads on a new invitation, in both themes, and live ones change only where the gold couldn't be read", () => {
    const start = templateStart("onyx");
    expect(start).toMatchObject({ openTheme: "dark", openingNames: true });
    for (const theme of ["light", "dark"] as const) {
      const c = resolveInviteColors(start, onyx, theme);
      for (const bg of [c.bg, c.card]) expect(contrast(c.primary, bg), theme).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.onPrimary ?? "#FFFFFF", c.primary), theme).toBeGreaterThanOrEqual(4.5);
      const live = resolveInviteColors({}, onyx, theme);
      expect(live.primary).toBe(theme === "dark" ? "#D4AF37" : "#7D5F0E");
      expect(contrast(live.primary, live.card), theme).toBeGreaterThanOrEqual(4.5);
      expect(contrast(live.onPrimary ?? "#FFFFFF", live.primary), theme).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps the couple's own colour, and only its shade gives way where it can't be read", () => {
    const own = { openTheme: "dark" as const, customColors: { primary: "#112233" } };
    expect(resolveInviteColors(own, onyx, "light").primary).toBe("#112233");
    const dark = resolveInviteColors(own, onyx, "dark");
    expect(contrast(dark.primary, dark.card)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("the calendar", () => {
  it("shows the date on every new invitation, whatever the template, and on every demo", () => {
    for (const t of TEMPLATES) expect(templateStart(t.id).dateStyle, t.id).toBe("calendar");
    for (const [slug, d] of Object.entries(DEMO_INVITATIONS)) expect(d.dateStyle, slug).toBe("calendar");
  });

  it("comes with a change of template, but never over the owner's plain date", () => {
    expect(switchTemplate({ templateId: "onyx", dateStyle: null }, "marfim").dateStyle).toBe("calendar");
    expect({ dateStyle: "text", ...switchTemplate({ templateId: "onyx", dateStyle: "text" }, "album") }.dateStyle).toBe("text");
  });
});

describe("easier reading, the compact opening and gifts first", () => {
  it("come with every new invitation, never with changing the template of an older one", () => {
    for (const t of [...templatesFor("wedding"), ...templatesFor("birthday")]) {
      expect(templateStart(t.id).easyReading, t.id).toBe(true);
      expect(switchTemplate({ templateId: "onyx" }, t.id), t.id).not.toHaveProperty("easyReading");
      expect(templateStart(t.id).compactOpening, t.id).toBe(true);
      expect(switchTemplate({ templateId: "onyx" }, t.id), t.id).not.toHaveProperty("compactOpening");
      expect(templateStart(t.id).giftsFirst, t.id).toBe(true);
      expect(switchTemplate({ templateId: "onyx" }, t.id), t.id).not.toHaveProperty("giftsFirst");
    }
  });
});

describe("switchTemplate", () => {
  it("takes back what the old template set, but not what the owner chose since", () => {
    const inv = { ...templateStart("album"), galleryLayout: "masonry", verseText: "Tudo crê" } as Partial<Invitation>;
    const next = { ...inv, ...switchTemplate(inv, "marfim") };
    expect(next).toMatchObject({ templateId: "marfim", splashReveal: false, photoShape: "arch", galleryLayout: "masonry", verseText: "Tudo crê" });
  });

  it("swaps the last template's words and generic ones for the new one's, never the owner's own", () => {
    const inv = { ...newInvitationDefaults({}), ...templateStart("revista"), rsvpTitle: "Vêm?", galleryTitle: "" } as Partial<Invitation>;
    const next = switchTemplate(inv, "marfim");
    expect(next).toMatchObject({ storyTitle: "Como Tudo Começou", coupleTitle: 'Escolhemos Dizer "Sim"', dressCode: null, programTitle: "Programa do Dia", rsvpCardStyle: "framed" });
    expect(next).not.toHaveProperty("rsvpTitle");
    expect(next).not.toHaveProperty("galleryTitle");
  });

  it("never puts the template's verse with the owner's reference", () => {
    const next = switchTemplate({ templateId: "onyx", verseText: "O amor é paciente", verseRef: null }, "marfim");
    expect(next).not.toHaveProperty("verseRef");
    expect(next).not.toHaveProperty("verseText");
  });

  it("puts the envelope back when leaving the crowned cover", () => {
    expect(switchTemplate({ templateId: "princesa-de-deus", splashStyle: "regal" }, "festa").splashStyle).toBe("clean");
    expect(switchTemplate({ templateId: "festa", splashStyle: "regal" }, "emerald").splashStyle).toBe("envelope");
    expect(switchTemplate({ templateId: "festa" }, "noite-lilas").splashStyle).toBe("regal");
  });

  it("opens a new Noite de Festa with the name in full view, not under the envelope's seal", () => {
    expect(templateStart("noite-de-festa").splashStyle).toBe("clean");
    expect(switchTemplate({ type: "birthday", ...templateStart("noite-de-festa") }, "emerald").splashStyle).toBe("envelope");
    const noite = getTemplate("noite-de-festa");
    for (const theme of ["dark", "light"] as const) {
      const c = resolveInviteColors({ openTheme: "dark" }, noite, theme);
      expect(contrast(c.onFill ?? "#FFFFFF", c.primary)).toBeGreaterThanOrEqual(4.5);
      // Invitations from before it change only where white couldn't be read on the gold.
      const live = resolveInviteColors({}, noite, theme);
      expect(live.primary).toBe(theme === "dark" ? "#FFD166" : "#B7791F");
      expect(contrast(live.onFill ?? "#FFFFFF", live.primary)).toBeGreaterThanOrEqual(3);
    }
  });

  it("never touches photos, colours, the programme or which sections show", () => {
    for (const t of TEMPLATES) {
      const next = switchTemplate({ ...templateStart("album") }, t.id);
      for (const k of ["splashImage", "galleryImages", "storyImage", "customColors", "programItems", "showStory", "showGallery", "showRegistry", "showSeating"]) expect(next, t.id).not.toHaveProperty(k);
    }
  });

  it("leaves out the note about children on a child's birthday only", () => {
    const note = (honoreeAge: number | null) => birthdayInvitationDefaults({ honoreeName: "Ayla", honoreePronoun: "ela", honoreeAge, templateId: "safari" }).showChildrenNote;
    expect(note(4)).toBe(false);
    expect(note(12)).toBe(false);
    expect(note(13)).toBeUndefined();
    expect(note(null)).toBeUndefined();
  });
});
