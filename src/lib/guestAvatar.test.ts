import { describe, it, expect } from "vitest";
import { avatarColour, getInitials, getNameHue } from "./guestAvatar";

describe("getInitials", () => {
  it("takes the first letter of the first two words, uppercased", () => {
    expect(getInitials("Ana Maria")).toBe("AM");
  });

  it("takes the first two initials even with more than two words", () => {
    expect(getInitials("Ana Maria Silva")).toBe("AM");
  });

  it("returns a single initial for a single-word name", () => {
    expect(getInitials("Ana")).toBe("A");
  });

  it("returns an empty string for an empty name", () => {
    expect(getInitials("")).toBe("");
  });

  it("uppercases lowercase input", () => {
    expect(getInitials("ana maria")).toBe("AM");
  });
});

describe("getNameHue", () => {
  it("is deterministic for the same name", () => {
    expect(getNameHue("Ana Maria")).toBe(getNameHue("Ana Maria"));
  });

  it("returns a value within the 0-359 hue range", () => {
    const hue = getNameHue("Some Guest Name");
    expect(hue).toBeGreaterThanOrEqual(0);
    expect(hue).toBeLessThan(360);
  });

  it("returns 0 for an empty string", () => {
    expect(getNameHue("")).toBe(0);
  });

  it("generally produces different hues for different names", () => {
    expect(getNameHue("Ana")).not.toBe(getNameHue("Bruno"));
  });
});

describe("avatarColour", () => {
  it("is that name's own colour", () => {
    expect(avatarColour("Ana")).toBe(`hsl(${getNameHue("Ana")} 45% 32%)`);
  });
});
