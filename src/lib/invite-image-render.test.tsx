import { describe, it, expect } from "vitest";
import { renderInviteImage, INVITE_IMAGE_SIZE } from "./invite-image-render";
import { renderRsvpCard } from "./rsvp-card-render";
import { buildInviteImageData } from "./invite-image";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";

describe("renderInviteImage", () => {
  it("draws the card's portrait PNG, but not the confirmation card itself", async () => {
    const inv = { ...DEMO_INVITATIONS.demo, slug: "sabado", splashImage: undefined, storyImage: undefined, galleryImages: [], showSeating: true };
    const data = buildInviteImageData(
      inv,
      { name: "Maria Fernanda Albuquerque dos Santos Machava", count: 4, slug: "maria-abcdefgh" },
      { siteUrl: "https://casamento.vitana.rsvp", table: { name: "Mesa dos Padrinhos e Madrinhas", capacity: 10, seated: 9 } },
    );
    if (data.style !== "card") throw new Error("expected the card style");
    const png = await renderInviteImage(data);
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    expect(png.readUInt32BE(16)).toBe(INVITE_IMAGE_SIZE.width);
    expect(png.readUInt32BE(20)).toBe(INVITE_IMAGE_SIZE.height);
    expect(png.equals(await renderRsvpCard(data.card))).toBe(false);
  }, 30_000);
});
