import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { generateUniqueGuestSlug } from "./generateGuestSlug";

const INV_ID = "inv-1";
const SLUG = (base: string) => new RegExp(`^${base}-[a-z]{8}$`);

beforeEach(() => resetPrismaMock());

describe("generateUniqueGuestSlug", () => {
  it("returns the slugified name plus a random suffix", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    expect(await generateUniqueGuestSlug(INV_ID, "Guto Condela")).toMatch(SLUG("guto-condela"));
  });

  it("gives two same-named guests different slugs", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    const a = await generateUniqueGuestSlug(INV_ID, "Ana Silva");
    const b = await generateUniqueGuestSlug(INV_ID, "Ana Silva");
    expect(a).not.toBe(b);
  });

  it("draws a new suffix on a DB collision", async () => {
    prismaMock.guest.findUnique
      .mockResolvedValueOnce({ id: "existing" } as never)
      .mockResolvedValueOnce(null);
    const slug = await generateUniqueGuestSlug(INV_ID, "Ana Silva");
    expect(slug).toMatch(SLUG("ana-silva"));
    expect(prismaMock.guest.findUnique).toHaveBeenCalledTimes(2);
    const tried = prismaMock.guest.findUnique.mock.calls.map((c) => (c[0] as { where: { invitationId_slug: { slug: string } } }).where.invitationId_slug.slug);
    expect(tried[1]).toBe(slug);
  });

  it("scopes the collision check to the given invitation", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    const slug = await generateUniqueGuestSlug(INV_ID, "Ana Silva");
    expect(prismaMock.guest.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { invitationId_slug: { invitationId: INV_ID, slug } } })
    );
  });

  it("never returns the reserved \"preview\" segment", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    expect(await generateUniqueGuestSlug(INV_ID, "preview")).toMatch(SLUG("preview"));
  });

  it("falls back to \"convidado\" for a name with no letters or digits", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    expect(await generateUniqueGuestSlug(INV_ID, "!!!")).toMatch(SLUG("convidado"));
  });

  it("adds the code to a custom link too, slugified", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    expect(await generateUniqueGuestSlug(INV_ID, "Mauro Cumbe")).toMatch(SLUG("mauro-cumbe"));
  });

  it("treats slugs already reserved earlier in the same batch as taken", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    const first = await generateUniqueGuestSlug(INV_ID, "Ana Silva");
    const second = await generateUniqueGuestSlug(INV_ID, "Ana Silva", new Set([first]));
    expect(second).not.toBe(first);
  });
});

describe("generateUniqueGuestSlug when every link is taken", () => {
  it("gives up instead of looping forever", async () => {
    prismaMock.guest.findUnique.mockResolvedValue({ id: "existing" } as never);
    await expect(generateUniqueGuestSlug(INV_ID, "Ana Silva")).rejects.toThrow("Could not find a free guest link");
  });
});
