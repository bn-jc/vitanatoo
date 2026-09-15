import { describe, it, expect } from "vitest";
import { RECOMMENDATIONS_BY_TYPE } from "./whatsapp-templates";

describe("RECOMMENDATIONS_BY_TYPE", () => {
  it("has an entry for each template field the editor can edit", () => {
    expect(Object.keys(RECOMMENDATIONS_BY_TYPE).sort()).toEqual(
      ["infoTemplate", "nudgeTemplate", "waTemplate"].sort()
    );
  });

  it("every field includes at least the four core tones (waTemplate additionally has 'romantico')", () => {
    for (const [field, recs] of Object.entries(RECOMMENDATIONS_BY_TYPE)) {
      const ids = recs.map((r) => r.id);
      expect(ids, `field ${field}`).toEqual(expect.arrayContaining(["casual", "curto", "divertido", "formal"]));
    }
    expect(RECOMMENDATIONS_BY_TYPE.waTemplate.map((r) => r.id)).toContain("romantico");
  });

  it("every template includes {{nome}} and {{link}}, and any placeholder used is a known one", () => {
    for (const recs of Object.values(RECOMMENDATIONS_BY_TYPE)) {
      for (const rec of recs) {
        for (const template of rec.templates) {
          expect(template).toContain("{{nome}}");
          expect(template).toContain("{{link}}");
          const placeholders = template.match(/\{\{.*?\}\}/g) ?? [];
          for (const p of placeholders) {
            expect(["{{nome}}", "{{link}}", "{{casal}}"]).toContain(p);
          }
        }
      }
    }
  });

  it("every template signs off with {{casal}}, so it never reads as coming from nobody", () => {
    for (const recs of Object.values(RECOMMENDATIONS_BY_TYPE)) {
      for (const rec of recs) {
        for (const template of rec.templates) {
          expect(template).toContain("{{casal}}");
        }
      }
    }
  });

  it("offers at least 3 variants per category, for real variety in the AI recommender", () => {
    for (const recs of Object.values(RECOMMENDATIONS_BY_TYPE)) {
      for (const rec of recs) {
        expect(rec.templates.length).toBeGreaterThanOrEqual(3);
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
