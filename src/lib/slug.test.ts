import { describe, it, expect } from "vitest";
import { generateSlugPath } from "./slug";

describe("generateSlugPath", () => {
  it("builds an invite path with the guest id as a query param", () => {
    expect(generateSlugPath("inv123", "guest456")).toBe("/invite/inv123?g=guest456");
  });

  it("does not encode/escape ids (pass-through interpolation)", () => {
    expect(generateSlugPath("a b", "c&d")).toBe("/invite/a b?g=c&d");
  });
});
