import { describe, it, expect } from "vitest";
import { codeProblemReason, maybeForeignPhone, phoneProblemReason, phoneProblemText, signupProblemReasons, typedProblemReasons } from "./signup-problems";

describe("phoneProblemReason", () => {
  it.each([
    ["84 123 4567", null],
    ["+258 84 123 4567", null],
    ["", "missing"],
    ["84123", "too_short"],
    ["+258 84123", "too_short"],
    ["8412345678", "too_long"],
    ["+27 82 123 4567", "other_country"],
    ["0027821234567", "other_country"],
    ["211234567", "unknown_prefix"],
  ])("%s → %s", (phone, reason) => expect(phoneProblemReason(phone)).toBe(reason));
});

describe("signupProblemReasons", () => {
  const details = { name: "Ana", phone: "84123", email: "", handle: "ana" };
  it("names each refused field's reason, never what was typed", () => {
    const reasons = signupProblemReasons(details, { phone: "Telemóvel inválido.", email: "Escreva o seu e-mail.", handle: "Este nome já está em uso.", name: undefined });
    expect(reasons).toEqual([["phone", "too_short"], ["email", "missing"], ["handle", "taken"]]);
  });
  it("tells a number that already has an account", () => {
    expect(signupProblemReasons({ ...details, phone: "841234567" }, { phone: "Este número já tem conta. Entre com ele." })).toEqual([["phone", "taken"]]);
  });
});

it("leaves out the fields not written in yet", () => {
  expect(typedProblemReasons({ name: "", phone: "", email: "" })).toEqual([]);
  expect(typedProblemReasons({ name: "Ana", phone: "+351912345678", email: "ana@" })).toEqual([["phone", "other_country"], ["email", "invalid"]]);
});

it("tells the code's problems apart", () => {
  expect([400, 409, 423, 429, 502, 500].map(codeProblemReason)).toEqual(["wrong_or_expired", "taken", "locked", "too_many_tries", "send_failed", "server_error"]);
});

describe("phoneProblemText", () => {
  it.each([
    ["84 123 456", "Falta 1 dígito.", false],
    ["+258 84 123", "Faltam 4 dígitos.", false],
    ["84 123 45678", "Tem 1 dígito a mais.", false],
    ["21 300 400", "começam por 82", true],
    ["912 345 678", "começam por 82", true],
    ["+351 912 345 678", "precisa de um número moçambicano", true],
  ])("%s: %s", (phone, text, foreign) => {
    expect(phoneProblemText(phone)).toContain(text);
    expect(maybeForeignPhone(phone)).toBe(foreign);
  });
});
