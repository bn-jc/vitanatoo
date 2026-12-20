import { describe, expect, it } from "vitest";
import { photoProgress, withRole, type PhotoItem } from "./wizard-photos";

describe("wizard photos", () => {
  const photo = (role: PhotoItem["role"] = null): PhotoItem => ({ url: `u-${Math.random()}`, role, type: "image" });

  it("withRole moves a role to the chosen photo without changing the originals", () => {
    const photos = [photo("bride"), photo()];
    const next = withRole(photos, 1, "bride");
    expect(next.map((p) => p.role)).toEqual([null, "bride"]);
    expect(photos[0].role).toBe("bride");
  });

  it("photoProgress counts uploads and the special photos", () => {
    expect(photoProgress([]).progressPct).toBe(0);
    expect(photoProgress([photo(), photo(), photo(), photo()]).nextStepMsg).toMatch(/^Passo 2/);
    const done = photoProgress([photo("splash"), photo("bride"), photo("groom"), photo()]);
    expect(done.progressPct).toBe(100);
    expect(done.nextStepIcon).toBe("🎉");
  });
});
