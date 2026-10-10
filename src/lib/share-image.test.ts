import { describe, it, expect } from "vitest";
import { shareCrop, shareImagePath } from "./share-image";

describe("shareCrop", () => {
  it("cuts a portrait photo to 1200×630, keeping the focus point where CSS object-position would", () => {
    // 1143×1600 scaled to 1200 wide is 1680 tall: 1050px to spare vertically.
    const crop = shareCrop(1143, 1600, { x: 47, y: 56 });
    expect(crop).toEqual({ resizeWidth: 1200, resizeHeight: 1680, left: 0, top: 588, width: 1200, height: 630 });
  });

  it("uses the spare width for a wide photo", () => {
    // 2000×1000 scaled to 630 tall is 1260 wide: 60px to spare.
    expect(shareCrop(2000, 1000, { x: 100, y: 0 })).toMatchObject({ resizeWidth: 1260, resizeHeight: 630, left: 60, top: 0 });
  });

  it("never asks for a window outside the resized photo", () => {
    const crop = shareCrop(1201, 631, { x: 100, y: 100 });
    expect(crop.left + crop.width).toBeLessThanOrEqual(crop.resizeWidth);
    expect(crop.top + crop.height).toBeLessThanOrEqual(crop.resizeHeight);
  });
});

describe("shareImagePath", () => {
  it("changes when the photo or its focus point does, so link previews refresh", () => {
    const base = { id: "inv1", splashImage: "https://cdn/a.jpg", splashFocus: null };
    const path = shareImagePath(base);
    expect(path).toMatch(/^\/og\/cover\/inv1\?v=[a-z0-9]+$/);
    expect(shareImagePath({ ...base, splashFocus: "40% 10%" })).not.toBe(path);
    expect(shareImagePath({ ...base, splashImage: "https://cdn/b.jpg" })).not.toBe(path);
    expect(shareImagePath(base)).toBe(path);
  });
});
