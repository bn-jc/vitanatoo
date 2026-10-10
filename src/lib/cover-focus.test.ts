import { describe, it, expect } from "vitest";
import { COVER_PHOTO_POSITION, coverPhotoPosition, isCoverFocus, parseCoverFocus, photoPosition, revealsCoverPhoto, storyPhotoFocus, storyPhotoPosition, toCoverFocus, validFocus } from "./cover-focus";

describe("isCoverFocus", () => {
  it.each([null, "0% 0%", "50% 25%", "100% 100%"])("accepts %j", (v) => expect(isCoverFocus(v)).toBe(true));
  it.each([undefined, "", "50%", "50 25", "50% 101%", "-1% 5%", "5.5% 5%", "center top", "50% 25%; color: red", 42])(
    "rejects %j", (v) => expect(isCoverFocus(v)).toBe(false));
});

describe("toCoverFocus / parseCoverFocus", () => {
  it("rounds and keeps the point within the photo", () => {
    expect(toCoverFocus(33.4, 66.6)).toBe("33% 67%");
    expect(toCoverFocus(-10, 140)).toBe("0% 100%");
  });

  it("reads the point back, or null for the default", () => {
    expect(parseCoverFocus("33% 67%")).toEqual({ x: 33, y: 67 });
    expect(parseCoverFocus(null)).toBeNull();
    expect(parseCoverFocus("nonsense")).toBeNull();
  });
});

describe("coverPhotoPosition", () => {
  it("uses the couple's point, or the default without one", () => {
    expect(coverPhotoPosition({ splashFocus: "40% 10%" })).toBe("40% 10%");
    expect(coverPhotoPosition({ splashFocus: null })).toBe(COVER_PHOTO_POSITION);
    expect(coverPhotoPosition({})).toBe(COVER_PHOTO_POSITION);
    expect(coverPhotoPosition({ splashFocus: "bogus" })).toBe(COVER_PHOTO_POSITION);
  });
});

describe("revealsCoverPhoto", () => {
  const on = { splashReveal: true, splashImage: "https://cdn/cover.jpg", splashStyle: "envelope" as const, showSplash: true };
  it("is on only when chosen, with a photo, for the covers that blur it", () => {
    expect(revealsCoverPhoto(on)).toBe(true);
    expect(revealsCoverPhoto({ ...on, splashStyle: undefined })).toBe(true); // envelope by default
    expect(revealsCoverPhoto({ ...on, splashStyle: "clean" })).toBe(true);
    expect(revealsCoverPhoto({ ...on, splashStyle: "seal" })).toBe(true);
    expect(revealsCoverPhoto({ ...on, splashReveal: false })).toBe(false);
    expect(revealsCoverPhoto({ ...on, splashImage: "" })).toBe(false);
    expect(revealsCoverPhoto({ ...on, showSplash: false })).toBe(false);
    expect(revealsCoverPhoto({ ...on, splashStyle: "hero" })).toBe(false);
    expect(revealsCoverPhoto({ ...on, splashStyle: "gatefold" })).toBe(false);
  });
});

describe("storyPhotoFocus", () => {
  it("is the story photo's valid point, or null (the centre)", () => {
    expect(storyPhotoFocus({ storyFocus: "30% 60%" })).toBe("30% 60%");
    expect(storyPhotoFocus({ storyFocus: null })).toBeNull();
    expect(storyPhotoFocus({ storyFocus: "top" })).toBeNull();
  });
});

describe("validFocus", () => {
  it("passes a valid point through and turns anything else into null", () => {
    expect(validFocus("35% 50%")).toBe("35% 50%");
    expect(validFocus(null)).toBeNull();
    expect(validFocus(undefined)).toBeNull();
    expect(validFocus("left")).toBeNull();
  });
});

describe("storyPhotoPosition", () => {
  it("uses the couple's point, else keeps the top in view like the cover", () => {
    expect(storyPhotoPosition({ storyFocus: "30% 60%" })).toBe("30% 60%");
    expect(storyPhotoPosition({ storyFocus: null })).toBe(COVER_PHOTO_POSITION);
    expect(storyPhotoPosition({ storyFocus: "top" })).toBe(COVER_PHOTO_POSITION);
  });
});

describe("photoPosition", () => {
  it("uses the photo's own point, else keeps the top in view like the cover", () => {
    expect(photoPosition("20% 80%")).toBe("20% 80%");
    expect(photoPosition(null)).toBe(COVER_PHOTO_POSITION);
    expect(photoPosition(undefined)).toBe(COVER_PHOTO_POSITION);
    expect(photoPosition("left")).toBe(COVER_PHOTO_POSITION);
  });
});
