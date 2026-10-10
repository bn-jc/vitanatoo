import { describe, it, expect } from "vitest";
import { COVER_PHOTO_POSITION, coverPhotoPosition, isCoverFocus, parseCoverFocus, toCoverFocus } from "./cover-focus";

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
