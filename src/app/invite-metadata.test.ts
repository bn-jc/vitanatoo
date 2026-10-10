import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/session", () => ({ getSession: vi.fn().mockResolvedValue(null) }));

import { makeInvitation } from "@/test/fixtures";
import { generateMetadata } from "./[eventSlug]/[guestSlug]/page";

beforeEach(() => resetPrismaMock());

async function titlesFor(nameOrder: string | null, shareTitle: string | null = null) {
  prismaMock.invitation.findUnique.mockResolvedValue(
    makeInvitation({ slug: "casamento", groomName: "Ben Chambule", brideName: "Luy Matos", nameOrder, shareTitle })
  );
  const meta = await generateMetadata({ params: Promise.resolve({ eventSlug: "casamento", guestSlug: "preview-abcdefgh" }) });
  return [meta.title, meta.openGraph?.title, meta.twitter?.title];
}

describe("guest invite metadata (browser tab + WhatsApp link preview)", () => {
  it("names the groom first by default", async () => {
    expect(await titlesFor(null)).toEqual(Array(3).fill("Casamento de Ben & Luy"));
  });

  it("names the bride first when the couple chose that", async () => {
    expect(await titlesFor("bride-first")).toEqual(Array(3).fill("Casamento de Luy & Ben"));
  });

  it("uses the couple's own share title when set", async () => {
    expect(await titlesFor("bride-first", "Casamento de Luy & Ben 💍")).toEqual(Array(3).fill("Casamento de Luy & Ben 💍"));
  });

  it("shares the cover cut at its focus point, as a versioned link", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(
      makeInvitation({ id: "inv1", slug: "casamento", splashImage: "https://cdn/cover.jpg", splashFocus: "40% 10%" })
    );
    const meta = await generateMetadata({ params: Promise.resolve({ eventSlug: "casamento", guestSlug: "preview-abcdefgh" }) });
    const images = meta.openGraph?.images as { url: string }[];
    expect(images[0].url).toMatch(/^\/og\/cover\/inv1\?v=/);
    expect(meta.twitter?.images).toEqual([images[0].url]);
  });
});
