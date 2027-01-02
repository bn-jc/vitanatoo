import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { startingTemplates, templateScreens, templateThumb } from "./onboarding-templates";
import { templatesFor } from "./templates";

const ids = (...args: Parameters<typeof startingTemplates>) => startingTemplates(...args).first.map((t) => t.id);

describe("startingTemplates", () => {
  it("suggests by event, age and ela/ele", () => {
    expect(ids({ type: "wedding" })[0]).toBe("marfim");
    expect(ids({ type: "birthday", age: 5, pronoun: "ele" })).toEqual(["safari", "futebol", "livro-de-historias"]);
    expect(ids({ type: "birthday", age: 5, pronoun: "ela" })).toEqual(["boneca", "safari", "livro-de-historias"]);
    expect(ids({ type: "birthday", age: 13, pronoun: "ela" })).toEqual(["disco-de-ouro", "vitana-aniversarios", "noite-de-festa"]);
    expect(ids({ type: "birthday", age: null, pronoun: "ele" })[0]).toBe("disco-de-ouro");
  });

  it("puts one asked for first, unless it's for the other kind of event", () => {
    expect(ids({ type: "wedding" }, "revista")[0]).toBe("revista");
    expect(ids({ type: "wedding" }, "festa")[0]).toBe("marfim");
  });

  it("offers every template of the event once", () => {
    for (const event of [{ type: "wedding" }, { type: "birthday", age: 5, pronoun: "ela" }] as const) {
      const { first, rest } = startingTemplates(event);
      expect(first).toHaveLength(3);
      expect([...first, ...rest].map((t) => t.id).sort()).toEqual(templatesFor(event.type).map((t) => t.id).sort());
    }
  });

  it("has both screens of every template", () => {
    for (const t of [...templatesFor("wedding"), ...templatesFor("birthday")]) {
      for (const src of [...templateScreens(t.id), templateThumb(t.id)]) expect(existsSync(`public${src}`), src).toBe(true);
    }
  });
});
