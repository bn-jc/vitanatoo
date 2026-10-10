import { describe, it, expect } from "vitest";
import { smallPhotoPath, smallPhotoUrl } from "./photo-variants";

const BASE = "https://pub-abc.r2.dev";

describe("smallPhotoPath", () => {
  it("puts the small copy next to the photo as an 800px WebP", () => {
    expect(smallPhotoPath("couple/users/u1/abc.jpg")).toBe("couple/users/u1/abc.w800.webp");
    expect(smallPhotoPath(`${BASE}/users/u1/abc.JPEG`)).toBe(`${BASE}/users/u1/abc.w800.webp`);
    expect(smallPhotoPath("users/u1/abc.png")).toBe("users/u1/abc.w800.webp");
    expect(smallPhotoPath("users/u1/abc.webp")).toBe("users/u1/abc.w800.webp");
  });

  it("has none for GIFs, audio or a small copy itself", () => {
    expect(smallPhotoPath("users/u1/abc.gif")).toBeNull();
    expect(smallPhotoPath("users/u1/song.mp3")).toBeNull();
    expect(smallPhotoPath("users/u1/abc.w800.webp")).toBeNull();
  });
});

describe("smallPhotoUrl", () => {
  it("only for photos in this instance's own storage", () => {
    expect(smallPhotoUrl(`${BASE}/users/u1/abc.jpg`, BASE)).toBe(`${BASE}/users/u1/abc.w800.webp`);
    expect(smallPhotoUrl("https://images.unsplash.com/photo-1.jpg", BASE)).toBeNull();
    expect(smallPhotoUrl(`${BASE}-other/users/u1/abc.jpg`, BASE)).toBeNull();
    expect(smallPhotoUrl(`${BASE}/users/u1/abc.jpg`, null)).toBeNull();
    expect(smallPhotoUrl(null, BASE)).toBeNull();
  });
});
