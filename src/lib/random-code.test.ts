import { describe, it, expect } from "vitest";
import { randomCode } from "./random-code";

describe("randomCode", () => {
  it("is 8 lowercase letters by default", () => {
    expect(randomCode()).toMatch(/^[a-z]{8}$/);
  });

  it("takes a length", () => {
    expect(randomCode(3)).toMatch(/^[a-z]{3}$/);
  });

  it("differs between calls", () => {
    expect(new Set(Array.from({ length: 20 }, () => randomCode())).size).toBeGreaterThan(1);
  });
});
