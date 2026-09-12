import { describe, it, expect } from "vitest";
import { TEMPLATES, CATEGORIES, getTemplate } from "./templates";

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
    expect(getTemplate("onyx").name).toBe("Onyx Royale");
  });

  it("falls back to the first template for an unknown id", () => {
    expect(getTemplate("does-not-exist")).toBe(TEMPLATES[0]);
  });

  it("falls back to the first template for an empty id", () => {
    expect(getTemplate("")).toBe(TEMPLATES[0]);
  });
});
