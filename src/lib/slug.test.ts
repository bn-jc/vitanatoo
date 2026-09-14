import { describe, it, expect } from "vitest";
import { slugifyName, RESERVED_SLUGS } from "./slug";

describe("slugifyName", () => {
  it("lowercases and hyphenates a simple name", () => {
    expect(slugifyName("Ana Silva")).toBe("ana-silva");
  });

  it("strips diacritics", () => {
    expect(slugifyName("João Não-Sei")).toBe("joao-nao-sei");
  });

  it("collapses runs of non-alphanumeric characters into a single hyphen", () => {
    expect(slugifyName("Maria   José!!!")).toBe("maria-jose");
  });

  it("trims leading/trailing hyphens", () => {
    expect(slugifyName("--Pedro--")).toBe("pedro");
  });

  it("falls back to a default when the name has no sluggable characters", () => {
    expect(slugifyName("!!!")).toBe("convidado");
  });

  it("falls back to a default for an empty name", () => {
    expect(slugifyName("")).toBe("convidado");
  });
});

describe("RESERVED_SLUGS", () => {
  it("includes top-level app routes and the special invite slugs", () => {
    expect(RESERVED_SLUGS.has("dashboard")).toBe(true);
    expect(RESERVED_SLUGS.has("api")).toBe(true);
    expect(RESERVED_SLUGS.has("demo")).toBe(true);
    expect(RESERVED_SLUGS.has("preview")).toBe(true);
  });
});
