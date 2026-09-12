import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { validateName, validateDate } from "./validation";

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

describe("validateDate", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("requires a date", () => {
    expect(validateDate("")).toBe("A data é obrigatória.");
  });

  it("rejects a date in the past", () => {
    expect(validateDate("2026-01-01")).toBe("A data do evento não pode ser no passado.");
  });

  it("accepts today's date", () => {
    // NOTE: validateDate compares a UTC-parsed date-only string against a
    // LOCAL midnight `today`, so this boundary case is host-timezone
    // dependent. Confirmed passing under Africa/Maputo (UTC+2, this app's
    // target market) — a host with a negative UTC offset could see this
    // flip, which is a latent bug in the source, not something to "fix"
    // silently here.
    expect(validateDate("2026-06-15")).toBeNull();
  });

  it("accepts a future date", () => {
    expect(validateDate("2027-01-01")).toBeNull();
  });
});
