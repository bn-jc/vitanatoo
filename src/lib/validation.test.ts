import { describe, it, expect } from "vitest";
import { validateName, validateEmail } from "./validation";

describe("validateName", () => {
  it("allows a valid name", () => {
    expect(validateName("Ana")).toBeNull();
  });

  it("requires a name when isRequired is true", () => {
    expect(validateName("", true)).toBe("Este campo é obrigatório.");
    expect(validateName("   ", true)).toBe("Este campo é obrigatório.");
  });

  it("allows an empty, non-required name", () => {
    expect(validateName("", false)).toBeNull();
  });

  it("rejects a name shorter than 2 characters", () => {
    expect(validateName("A")).toBe("O nome deve ter no mínimo 2 caracteres.");
  });

  it("trims whitespace before checking length", () => {
    expect(validateName("  A  ")).toBe("O nome deve ter no mínimo 2 caracteres.");
    expect(validateName("  Ana  ")).toBeNull();
  });
});

describe("validateEmail", () => {
  it("allows a valid email", () => {
    expect(validateEmail("ana@example.com")).toBeNull();
  });

  it("allows an empty, non-required email", () => {
    expect(validateEmail("")).toBeNull();
  });

  it("requires an email when isRequired is true", () => {
    expect(validateEmail("", true)).toBe("Este campo é obrigatório.");
    expect(validateEmail("   ", true)).toBe("Este campo é obrigatório.");
  });

  it("rejects a malformed email", () => {
    expect(validateEmail("not-an-email")).toBe("Introduza um endereço de e-mail válido.");
    expect(validateEmail("missing@domain")).toBe("Introduza um endereço de e-mail válido.");
    expect(validateEmail("@nouser.com")).toBe("Introduza um endereço de e-mail válido.");
  });
});
