import { describe, it, expect } from "vitest";
import { layoutFor, resolveLayout } from "./layouts";

describe("resolveLayout", () => {
  it("uses the template's layout when the invitation has none, or the legacy 'centered' default", () => {
    expect(resolveLayout(undefined, "card")).toBe("card");
    expect(resolveLayout(null, "editorial")).toBe("editorial");
    expect(resolveLayout("centered", "card")).toBe("card");
  });

  it("lets an explicit choice override the template", () => {
    expect(resolveLayout("classic", "card")).toBe("classic");
    expect(resolveLayout("editorial", "classic")).toBe("editorial");
  });

  it("ignores unknown values", () => {
    expect(resolveLayout("newspaper", "classic")).toBe("classic");
  });
});

describe("layoutFor", () => {
  it("draws a layout made for one kind of event only on that kind", () => {
    expect(layoutFor("thread", false)).toBe("thread");
    expect(layoutFor("thread", true)).toBe("classic");
    expect(layoutFor("candles", true)).toBe("candles");
    expect(layoutFor("candles", false)).toBe("classic");
    expect(layoutFor("pitch", true)).toBe("pitch");
    expect(layoutFor("pitch", false)).toBe("classic");
    expect(layoutFor("panels", true)).toBe("panels");
    expect(layoutFor("panels", false)).toBe("classic");
    expect(layoutFor("magazine", true)).toBe("editorial");
    expect(layoutFor("card", true)).toBe("card");
  });
});
