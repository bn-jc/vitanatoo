import { describe, it, expect } from "vitest";
import { isDarkColor, renderInviteImage, INVITE_IMAGE_SIZE } from "./invite-image-render";
import { buildInviteImageData } from "./invite-image";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";

describe("isDarkColor", () => {
  it("tells dark page colours from light ones", () => {
    expect(isDarkColor("#0A0A0A")).toBe(true);
    expect(isDarkColor("#3F3A26")).toBe(true);
    expect(isDarkColor("#FDFBF5")).toBe(false);
    expect(isDarkColor("#fff")).toBe(false);
    expect(isDarkColor("rgb(0,0,0)")).toBe(false);
  });
});

describe("renderInviteImage", () => {
  it("draws a portrait PNG for a guest, with every extra on", async () => {
    const inv = { ...DEMO_INVITATIONS["demo-marfim"], slug: "sabado", showSeating: true, showSeatMap: true };
    const png = await renderInviteImage(buildInviteImageData(
      inv,
      { name: "Maria Fernanda Albuquerque dos Santos Machava", count: 4, slug: "maria-abcdefgh" },
      { siteUrl: "https://casamento.vitana.rsvp", table: { name: "Mesa dos Padrinhos e Madrinhas", capacity: 10, seated: 9 } },
    ));
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    expect(png.readUInt32BE(16)).toBe(INVITE_IMAGE_SIZE.width);
    expect(png.readUInt32BE(20)).toBe(INVITE_IMAGE_SIZE.height);
  }, 30_000);
});
