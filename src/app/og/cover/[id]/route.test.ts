import { describe, it, expect, beforeEach, vi } from "vitest";
import sharp from "sharp";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
const loadCardPhoto = vi.fn();
vi.mock("@/lib/rsvp-card-render", () => ({ loadCardPhoto: (url: string) => loadCardPhoto(url) }));

import { GET } from "./route";

const params = (id: string) => ({ params: Promise.resolve({ id }) });

/** A portrait photo, white on top and black underneath, as a data URI. */
async function topWhiteBottomBlack(): Promise<string> {
  const half = (color: string) => sharp({ create: { width: 400, height: 400, channels: 3, background: color } }).png().toBuffer();
  const jpeg = await sharp({ create: { width: 400, height: 800, channels: 3, background: "#000" } })
    .composite([{ input: await half("#fff"), top: 0, left: 0 }, { input: await half("#000"), top: 400, left: 0 }])
    .jpeg()
    .toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
}

beforeEach(() => {
  resetPrismaMock();
  loadCardPhoto.mockReset();
});

describe("GET /og/cover/[id]", () => {
  it("404s for an invitation without a cover photo", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue({ splashImage: null, splashFocus: null } as never);
    expect((await GET(new Request("http://x"), params("inv1"))).status).toBe(404);
  });

  it("serves a 1200×630 JPEG cut at the focus point", async () => {
    loadCardPhoto.mockResolvedValue(await topWhiteBottomBlack());
    const brightness = async (focus: string) => {
      prismaMock.invitation.findUnique.mockResolvedValue({ splashImage: "https://cdn/cover.jpg", splashFocus: focus } as never);
      const res = await GET(new Request("http://x"), params("inv1"));
      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toBe("image/jpeg");
      const image = sharp(Buffer.from(await res.arrayBuffer()));
      expect(await image.metadata()).toMatchObject({ width: 1200, height: 630, format: "jpeg" });
      return (await image.stats()).channels[0].mean;
    };
    // Focus at the top keeps the white half; at the bottom, the black one.
    expect(await brightness("50% 0%")).toBeGreaterThan(200);
    expect(await brightness("50% 100%")).toBeLessThan(50);
  });

  it("falls back to the photo itself when it can't be cut", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue({ splashImage: "https://cdn/cover.webp", splashFocus: null } as never);
    loadCardPhoto.mockResolvedValue(null);
    const res = await GET(new Request("http://x"), params("inv1"));
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe("https://cdn/cover.webp");
  });
});
