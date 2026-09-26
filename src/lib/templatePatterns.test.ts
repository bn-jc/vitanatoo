import { describe, it, expect } from "vitest";
import { patternBackground } from "./templatePatterns";

describe("patternBackground", () => {
  it("returns an inline SVG data URI drawn in the given colors", () => {
    const bg = patternBackground("capulana", { primary: "#B8452A", secondary: "#E0A526" });
    expect(bg.startsWith('url("data:image/svg+xml,')).toBe(true);

    const svg = decodeURIComponent(bg.slice('url("data:image/svg+xml,'.length, -2));
    expect(svg).toContain("<svg");
    expect(svg).toContain('stroke="#B8452A"');
    expect(svg).toContain('stroke="#E0A526"');
  });

  it("follows a couple's custom colors", () => {
    const bg = patternBackground("capulana", { primary: "#123456", secondary: "#abcdef" });
    expect(decodeURIComponent(bg)).toContain("#123456");
  });
});
