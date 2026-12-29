import { describe, it, expect } from "vitest";
import { cropFrame, placeInFrame, previewFit } from "./crop-frame";

describe("cropFrame", () => {
  it("keeps a portrait cover photo portrait instead of cutting it to a wide strip", () => {
    const f = cropFrame("splashImage", 1429, 2000);
    expect(f.outHeight).toBe(1600);
    expect(f.outWidth).toBe(Math.round(1600 * (1429 / 2000)));
    expect(f.boxHeight).toBeCloseTo(360);
    expect(f.boxWidth / f.boxHeight).toBeCloseTo(1429 / 2000);
  });

  it("keeps a landscape cover photo landscape, at most 320px wide in the preview", () => {
    const f = cropFrame("splashImage", 2000, 1333);
    expect(f.outWidth).toBe(1600);
    expect(f.outHeight).toBe(Math.round(1600 / (2000 / 1333)));
    expect(f.boxWidth).toBe(320);
  });

  it("keeps a gallery photo's own shape, so the full-screen viewer shows all of it", () => {
    expect(cropFrame("gallery", 1429, 2000)).toEqual(cropFrame("splashImage", 1429, 2000));
  });

  it("keeps the story photo's own shape too, at 1600px, so it's sharp in the wide band on a tablet", () => {
    expect(cropFrame("storyImage", 2000, 1333)).toEqual(cropFrame("splashImage", 2000, 1333));
  });

  it("makes the couple's photos a 1200px square", () => {
    expect(cropFrame("brideImage", 1429, 2000)).toEqual({ outWidth: 1200, outHeight: 1200, boxWidth: 320, boxHeight: 320 });
    expect(cropFrame("groomImage", 1429, 2000)).toEqual({ outWidth: 1200, outHeight: 1200, boxWidth: 320, boxHeight: 320 });
  });
});

describe("placeInFrame", () => {
  it("covers the frame, centred, with no zoom or drag", () => {
    // A portrait photo in a square: full width, overflowing top and bottom equally.
    expect(placeInFrame(1000, 2000, 600, 600, 1, { x: 0, y: 0 })).toEqual({ x: 0, y: -300, width: 600, height: 1200 });
  });

  it("scales the preview's drag up to the saved image so both show the same part", () => {
    const box = placeInFrame(1000, 2000, 320, 320, 1, { x: 0, y: 100 });
    const out = placeInFrame(1000, 2000, 600, 600, 1, { x: 0, y: 100 }, 600 / 320);
    expect(out.y / 600).toBeCloseTo(box.y / 320);
    expect(out.height / 600).toBeCloseTo(box.height / 320);
  });
});

describe("previewFit", () => {
  const tall = cropFrame("splashImage", 900, 1600);

  it("leaves the box at full size when there's room", () => {
    expect(previewFit(tall, 398, 405)).toBe(1);
  });

  it("shrinks it to the tighter side on a small phone", () => {
    expect(tall.boxHeight * previewFit(tall, 286, 304)).toBeCloseTo(304);
    const square = cropFrame("brideImage", 1000, 1000);
    expect(square.boxWidth * previewFit(square, 246, 255)).toBeCloseTo(246);
  });

  it("shows the same part of the photo as the full-size box after a drag", () => {
    const fit = previewFit(tall, 246, 255);
    const full = placeInFrame(900, 1600, tall.boxWidth, tall.boxHeight, 1.5, { x: 20, y: -30 });
    const small = placeInFrame(900, 1600, tall.boxWidth * fit, tall.boxHeight * fit, 1.5, { x: 20, y: -30 }, fit);
    expect(small.x / fit).toBeCloseTo(full.x);
    expect(small.y / fit).toBeCloseTo(full.y);
  });
});
