import { describe, expect, it } from "vitest";
import { getTemplate } from "@/lib/templates";
import { regalFrameGradient } from "./RegalPortrait";

describe("regalFrameGradient", () => {
  const princesa = getTemplate("princesa-de-deus").colors;

  it("turns through the second colour by default, as every regal invitation has drawn it", () => {
    expect(regalFrameGradient(princesa)).toBe("linear-gradient(145deg, #FFF0BF, #F2CF7A 38%, #DDA8FFaa 62%, #F2CF7A)");
  });

  it("stays gold all round when the owner asks for it: a deeper gold in place of the second colour", () => {
    const all = regalFrameGradient(princesa, true);
    expect(all).not.toContain(princesa.secondary);
    expect(all).toBe("linear-gradient(145deg, #FFF0BF, #F2CF7A 38%, #96804c 62%, #F2CF7A)");
  });

  it("uses the palette's own gold on a light page", () => {
    const light = { ...princesa, ...getTemplate("princesa-de-deus").lightColors };
    expect(regalFrameGradient(light, true)).toMatch(/^linear-gradient\(145deg, #845A08, #845A08 38%, #[0-9a-f]{6} 62%, #845A08\)$/);
  });
});
