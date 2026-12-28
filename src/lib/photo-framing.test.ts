import { describe, expect, it } from "vitest";
import { clampOffset, focusOnFaces, framePortrait, mainFaces, type FaceBox } from "./photo-framing";

const face = (x: number, y: number, size = 0.1): FaceBox => ({ x, y, width: size, height: size });

/** The part of the photo a CSS position shows when `fits` of it fits. */
const shown = (percent: number, fits: number) => [(percent / 100) * (1 - fits), (percent / 100) * (1 - fits) + fits];

describe("mainFaces", () => {
  it("leaves out the small faces behind, and the same face found twice", () => {
    expect(mainFaces([face(0.9, 0.5, 0.02), face(0.42, 0.22, 0.05), face(0.4, 0.2), face(0.6, 0.2)])).toEqual([face(0.4, 0.2), face(0.6, 0.2)]);
  });
});

describe("focusOnFaces", () => {
  it("is null with no face", () => expect(focusOnFaces([])).toBeNull());

  it("keeps every head whole in any crop that has room for them", () => {
    for (const faces of [[face(0.05, 0.08)], [face(0.8, 0.1), face(0.6, 0.15)], [face(0.45, 0.8)]]) {
      const [x, y] = focusOnFaces(faces)!.split(" ").map(parseFloat);
      for (const fits of [0.45, 0.6, 0.9]) {
        const [left, right] = shown(x, fits), [top, bottom] = shown(y, fits);
        for (const f of faces) {
          expect(left).toBeLessThanOrEqual(f.x + 0.006);
          expect(right).toBeGreaterThanOrEqual(f.x + f.width - 0.006);
          expect(top).toBeLessThanOrEqual(f.y + 0.006);
          expect(bottom).toBeGreaterThanOrEqual(f.y + f.height - 0.006);
        }
      }
    }
  });
});

describe("the square portrait", () => {
  const img = { width: 1000, height: 2000 };

  it("zooms in on a face that's far away, and always fills the box", () => {
    const { scale, offset } = framePortrait(img, 320, [face(0.5, 0.1, 0.05)]);
    expect(scale).toBeGreaterThan(1);
    expect(clampOffset(img, 320, scale, offset)).toEqual(offset);
  });

  it("stays as it was with no face", () => {
    expect(framePortrait(img, 320, [])).toEqual({ scale: 1, offset: { x: 0, y: 0 } });
  });
});
