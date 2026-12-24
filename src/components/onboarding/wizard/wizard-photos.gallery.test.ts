import { expect, it } from "vitest";
import { galleryPhotos, type PhotoItem } from "./wizard-photos";

it("puts every photo without another role in the gallery, the couple's first", () => {
  const photo = (url: string, role: PhotoItem["role"] = null, type: PhotoItem["type"] = "image") => ({ url, role, type });
  expect(galleryPhotos([photo("a"), photo("cover", "splash"), photo("us", "gallery"), photo("bride", "bride"), photo("film", null, "video"), photo("b")]))
    .toEqual([{ url: "us" }, { url: "a" }, { url: "b" }]);
});
