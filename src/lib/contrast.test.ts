import { describe, expect, it } from "vitest";
import { contrastRatio, deepForWhite, inkOn, readableOn } from "./contrast";
import { TEMPLATES } from "@/lib/templates";

describe("contrastRatio", () => {
  it("matches the WCAG numbers", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 1);
    expect(contrastRatio("#FFFFFF", "#B7791F")).toBeCloseTo(3.64, 1);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBe(1);
  });

  it("leaves colours it can't read alone", () => {
    expect(contrastRatio("red", "#FFFFFF")).toBe(21);
  });
});

describe("readableOn", () => {
  it("keeps a colour that already reads", () => {
    expect(readableOn("#2F64A0", "#FFFFFF", 4.5)).toBe("#2F64A0");
  });

  it("darkens a colour that's too light under white text (Noite de Festa in daylight)", () => {
    const fill = readableOn("#B7791F", "#FFFFFF", 4.5);
    expect(fill).not.toBe("#B7791F");
    expect(contrastRatio(fill, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
  });

  it("lightens a colour that's too dark on a dark card", () => {
    const fill = readableOn("#3A2436", "#1C2743", 4.5);
    expect(contrastRatio(fill, "#1C2743")).toBeGreaterThanOrEqual(4.5);
  });

  it("gives every birthday template, in both themes, a countdown fill and labels that read", () => {
    for (const t of TEMPLATES.filter((t) => t.forType === "birthday")) {
      // A light or dark palette only lists what it changes; the rest is the template's own.
      for (const c of [t.colors, { ...t.colors, ...t.lightColors }, { ...t.colors, ...t.darkColors }]) {
        const text = c.onPrimary ?? "#FFFFFF";
        expect(contrastRatio(text, readableOn(c.primary, text, 4.5)), `${t.id} countdown`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(readableOn(c.primary, c.card, 4.5), c.card), `${t.id} labels`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("inkOn", () => {
  it("writes white where it reads, and a near-black of the same colour where it doesn't", () => {
    expect(inkOn("#2F64A0")).toBe("#FFFFFF");
    expect(contrastRatio(inkOn("#D4AF37"), "#D4AF37")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(inkOn("#FFE08A"), "#FFE08A")).toBeGreaterThanOrEqual(4.5);
  });
});

describe("deepForWhite", () => {
  it("keeps a colour white already reads on, and any it can't parse", () => {
    expect(deepForWhite("#CA1640")).toBe("#CA1640");
    expect(deepForWhite("red")).toBe("red");
  });

  it("deepens a pale colour without greying it", () => {
    for (const colour of ["#F5708F", "#FFD166", "#A0E0C0", "#CCCCCC"]) {
      expect(contrastRatio(deepForWhite(colour), "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    }
    const spread = (hex: string) => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v); };
    expect(spread(deepForWhite("#F5708F"))).toBeGreaterThan(spread("#F5708F"));
  });
});

describe("readableOn", () => {
  it("finds a readable colour even when it starts as the one it's on", () => {
    for (const colour of ["#FFFFFF", "#000000"]) expect(contrastRatio(readableOn(colour, colour, 4.5), colour)).toBeGreaterThanOrEqual(4.5);
  });
});
