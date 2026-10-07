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
});
