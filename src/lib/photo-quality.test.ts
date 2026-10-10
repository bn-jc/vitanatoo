import { describe, it, expect } from "vitest";
import { isLowResPhoto } from "./photo-quality";

describe("isLowResPhoto", () => {
  it("marks photos smaller than 1000px on their long side", () => {
    expect(isLowResPhoto(600, 600)).toBe(true);
    expect(isLowResPhoto(999, 700)).toBe(true);
  });

  it("leaves photos big enough, either way round", () => {
    expect(isLowResPhoto(1200, 1200)).toBe(false);
    expect(isLowResPhoto(750, 1000)).toBe(false);
    expect(isLowResPhoto(1600, 900)).toBe(false);
  });

  it("says nothing before the photo has loaded", () => {
    expect(isLowResPhoto(0, 0)).toBe(false);
  });
});
