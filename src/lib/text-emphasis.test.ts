import { describe, expect, it } from "vitest";
import { emphasisParts } from "./text-emphasis";

describe("emphasisParts", () => {
  it("leaves text without markers as one plain part", () => {
    expect(emphasisParts("Obrigado por tudo.")).toEqual([{ text: "Obrigado por tudo.", strong: false }]);
  });

  it("emphasises what is between double asterisks", () => {
    expect(emphasisParts("**Anniyah Ndzalama**, o nosso presente precioso")).toEqual([
      { text: "Anniyah Ndzalama", strong: true },
      { text: ", o nosso presente precioso", strong: false },
    ]);
    expect(emphasisParts("Com **fé** e **amor**.")).toEqual([
      { text: "Com ", strong: false },
      { text: "fé", strong: true },
      { text: " e ", strong: false },
      { text: "amor", strong: true },
      { text: ".", strong: false },
    ]);
  });

  it("keeps unclosed or empty markers as typed", () => {
    expect(emphasisParts("5 ** 2")).toEqual([{ text: "5 ** 2", strong: false }]);
    expect(emphasisParts("a **** b")).toEqual([{ text: "a **** b", strong: false }]);
  });
});
