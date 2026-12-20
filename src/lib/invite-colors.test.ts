import { describe, it, expect } from "vitest";
import { getTemplate } from "@/lib/templates";
import { resolveInviteColors } from "./invite-colors";

const onyx = getTemplate("onyx"); // category "Dark"
const vitana = getTemplate("vitana"); // a light template

describe("resolveInviteColors", () => {
  it("uses the template's own palette in its own theme", () => {
    expect(resolveInviteColors({}, onyx, "dark")).toMatchObject({ bg: onyx.colors.bg, text: onyx.colors.text });
    expect(resolveInviteColors({}, vitana, "light")).toMatchObject({ bg: vitana.colors.bg, text: vitana.colors.text });
  });

  it("swaps a Dark template to the light palette in light mode, keeping its accent colour", () => {
    expect(resolveInviteColors({}, onyx, "light")).toMatchObject({ bg: "#FFFFFF", card: "#F5F5F5", text: "#000000", muted: "#666666", primary: onyx.colors.primary });
  });

  it("swaps a light template to the dark palette in dark mode", () => {
    expect(resolveInviteColors({}, vitana, "dark")).toMatchObject({ bg: "#0A0A0A", card: "#141414", text: "#FFFFFF", muted: "#A0A0A0", primary: vitana.colors.primary });
  });

  it("applies the couple's custom colours, and keeps their own background in either theme", () => {
    expect(resolveInviteColors({ customColors: { primary: "#C5A24A" } }, onyx, "light")).toMatchObject({ primary: "#C5A24A", bg: "#FFFFFF" });
    expect(resolveInviteColors({ customColors: { bg: "#FDF8EE" } }, onyx, "light")).toMatchObject({ bg: "#FDF8EE", text: onyx.colors.text });
    expect(resolveInviteColors({ customColors: { bg: "#FDF8EE" } }, vitana, "dark")).toMatchObject({ bg: "#FDF8EE" });
  });
});

describe("a Dark template with its own light palette", () => {
  it("uses it for a guest in light mode, under the couple's own colours, and leaves dark mode alone", async () => {
    const { getTemplate } = await import("./templates");
    const night = getTemplate("noite-de-festa");
    expect(resolveInviteColors({}, night, "dark")).toMatchObject({ bg: "#101426", primary: "#FFD166" });
    expect(resolveInviteColors({}, night, "light")).toMatchObject({ bg: "#FFFDF5", primary: "#B7791F", text: "#1C2743" });
    expect(resolveInviteColors({ customColors: { primary: "#123456" } } as never, night, "light").primary).toBe("#123456");
  });

  it("changes nothing for the Dark templates without one", async () => {
    const { getTemplate } = await import("./templates");
    expect(resolveInviteColors({}, getTemplate("onyx"), "light")).toMatchObject({ bg: "#FFFFFF", text: "#000000" });
  });
});
