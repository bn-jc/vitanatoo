import { describe, it, expect } from "vitest";
import { getTemplate } from "@/lib/templates";
import { TEMPLATES } from "@/lib/templates";
import { contrastRatio } from "@/lib/contrast";
import { resolveInviteColors } from "./invite-colors";

const onyx = getTemplate("onyx"); // category "Dark"
const vitana = getTemplate("vitana"); // a light template

describe("resolveInviteColors", () => {
  it("uses the template's own palette in its own theme", () => {
    expect(resolveInviteColors({}, onyx, "dark")).toMatchObject({ bg: onyx.colors.bg, text: onyx.colors.text });
    expect(resolveInviteColors({}, vitana, "light")).toMatchObject({ bg: vitana.colors.bg, text: vitana.colors.text });
  });

  it("swaps a Dark template to the light palette in light mode, with the gold it can be read in", () => {
    expect(resolveInviteColors({}, onyx, "light")).toMatchObject({ bg: "#FFFFFF", card: "#F5F5F5", text: "#000000", muted: "#666666", primary: "#7D5F0E" });
  });

  it("swaps a light template to the dark palette in dark mode", () => {
    expect(resolveInviteColors({}, vitana, "dark")).toMatchObject({ bg: "#0A0A0A", card: "#141414", text: "#FFFFFF", muted: "#A0A0A0", primary: vitana.colors.primary });
  });

  it("applies the couple's custom colours, and keeps their own background in either theme", () => {
    expect(resolveInviteColors({ customColors: { primary: "#8A5A2B" } }, onyx, "light")).toMatchObject({ primary: "#8A5A2B", bg: "#FFFFFF" });
    expect(resolveInviteColors({ customColors: { bg: "#FDF8EE", card: "#FFFFFF" } }, onyx, "light")).toMatchObject({ bg: "#FDF8EE", card: "#FFFFFF" });
    expect(resolveInviteColors({ customColors: { bg: "#FDF8EE" } }, vitana, "dark")).toMatchObject({ bg: "#FDF8EE" });
  });
});

describe("a Dark template with its own light palette", () => {
  it("uses it for a guest in light mode, under the couple's own colours, and leaves dark mode alone", async () => {
    const { getTemplate } = await import("./templates");
    const night = getTemplate("noite-de-festa");
    expect(resolveInviteColors({}, night, "dark")).toMatchObject({ bg: "#101426", primary: "#FFD166" });
    expect(resolveInviteColors({}, night, "light")).toMatchObject({ bg: "#FFFDF5", primary: "#B7791F", text: "#1C2743" });
    expect(resolveInviteColors({ customColors: { primary: "#123456" } } as never, night, "light").primary).toBe("#123456");
  });

  it("changes nothing for the Dark templates without one", async () => {
    const { getTemplate } = await import("./templates");
    expect(resolveInviteColors({}, getTemplate("onyx"), "light")).toMatchObject({ bg: "#FFFFFF", text: "#000000" });
  });
});

describe("text that can't be read", () => {
  const readable = (c: ReturnType<typeof resolveInviteColors>, what: string) => {
    for (const [name, ink] of [["primary", c.primary], ["text", c.text], ["muted", c.muted]] as const) {
      for (const bg of [c.bg, c.card]) expect(contrastRatio(ink, bg), `${what}: ${name} ${ink} on ${bg}`).toBeGreaterThanOrEqual(2.99);
    }
    for (const ink of [c.onPrimary, c.onFill]) expect(contrastRatio(ink ?? "#FFFFFF", c.primary), `${what}: ${ink} on ${c.primary}`).toBeGreaterThanOrEqual(2.99);
  };

  it("never comes out, in any template, either theme", () => {
    for (const t of TEMPLATES) for (const theme of ["light", "dark"] as const) readable(resolveInviteColors({}, t, theme), `${t.id} ${theme}`);
  });

  it("nor with a colour the couple picked for the other theme", () => {
    for (const primary of ["#2A1F5C", "#FFE08A", "#7A7A7A"]) {
      for (const id of ["princesa-de-deus", "marfim", "onyx"]) {
        for (const theme of ["light", "dark"] as const) readable(resolveInviteColors({ customColors: { primary } }, getTemplate(id), theme), `${primary} on ${id} ${theme}`);
      }
    }
  });

  it("leaves every colour that does read exactly as chosen", () => {
    for (const id of ["marfim", "revista", "festa", "livro-de-historias", "vitana"]) {
      const t = getTemplate(id);
      expect(resolveInviteColors({}, t, "light")).toEqual({ ...t.colors, ...(t.category === "Dark" ? t.lightColors : {}) });
    }
  });
});
