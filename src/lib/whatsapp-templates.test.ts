import { describe, it, expect } from "vitest";
import { RECOMMENDATIONS_BY_TYPE } from "./whatsapp-templates";

describe("RECOMMENDATIONS_BY_TYPE", () => {
  it("has an entry for each broadcast category the UI uses", () => {
    expect(Object.keys(RECOMMENDATIONS_BY_TYPE).sort()).toEqual(
      ["CONFIRMED", "NOT_SENT", "NUDGE"].sort()
    );
  });

  it("every category includes at least the four core tones (NOT_SENT additionally has 'romantico')", () => {
    for (const [category, recs] of Object.entries(RECOMMENDATIONS_BY_TYPE)) {
      const ids = recs.map((r) => r.id);
      expect(ids, `category ${category}`).toEqual(expect.arrayContaining(["casual", "curto", "divertido", "formal"]));
    }
    expect(RECOMMENDATIONS_BY_TYPE.NOT_SENT.map((r) => r.id)).toContain("romantico");
  });

  it("every template's {{link}} placeholder is present, and any placeholder used is a known one", () => {
    // Not every template includes {{nome}} (a couple of NUDGE/"curto" ones
    // omit it), but every template includes {{link}} — pin that, and just
    // make sure nothing besides the two known placeholders ever appears.
    for (const recs of Object.values(RECOMMENDATIONS_BY_TYPE)) {
      for (const rec of recs) {
        for (const template of rec.templates) {
          expect(template).toContain("{{link}}");
          const placeholders = template.match(/\{\{.*?\}\}/g) ?? [];
          for (const p of placeholders) {
            expect(["{{nome}}", "{{link}}"]).toContain(p);
          }
        }
      }
    }
  });

  it("every recommendation has at least one template", () => {
    for (const recs of Object.values(RECOMMENDATIONS_BY_TYPE)) {
      for (const rec of recs) {
        expect(rec.templates.length).toBeGreaterThan(0);
      }
    }
  });
});
