import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { generateUniqueGuestSlug } from "./generateGuestSlug";

const INV_ID = "inv-1";

beforeEach(() => resetPrismaMock());

describe("generateUniqueGuestSlug", () => {
  it("returns the plain slugified name when it's free", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    expect(await generateUniqueGuestSlug(INV_ID, "Ana Silva")).toBe("ana-silva");
  });

  it("appends a numeric suffix on a DB collision", async () => {
    prismaMock.guest.findUnique
      .mockResolvedValueOnce({ id: "existing" } as never)
      .mockResolvedValueOnce(null);
    expect(await generateUniqueGuestSlug(INV_ID, "Ana Silva")).toBe("ana-silva-2");
  });

  it("keeps incrementing the suffix past multiple collisions", async () => {
    prismaMock.guest.findUnique
      .mockResolvedValueOnce({ id: "existing" } as never)
      .mockResolvedValueOnce({ id: "existing" } as never)
      .mockResolvedValueOnce(null);
    expect(await generateUniqueGuestSlug(INV_ID, "Ana Silva")).toBe("ana-silva-3");
  });

  it("scopes the collision check to the given invitation", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    await generateUniqueGuestSlug(INV_ID, "Ana Silva");
    expect(prismaMock.guest.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { invitationId_slug: { invitationId: INV_ID, slug: "ana-silva" } } })
    );
  });

  it("treats \"preview\" as taken, without checking the DB for the reserved candidate itself", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    const slug = await generateUniqueGuestSlug(INV_ID, "preview");
    expect(slug).toBe("preview-2");
    expect(prismaMock.guest.findUnique).not.toHaveBeenCalledWith(
      expect.objectContaining({ where: { invitationId_slug: { invitationId: INV_ID, slug: "preview" } } })
    );
  });

  it("treats names already reserved earlier in the same batch as taken", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    const extraTaken = new Set(["ana-silva"]);
    expect(await generateUniqueGuestSlug(INV_ID, "Ana Silva", extraTaken)).toBe("ana-silva-2");
  });
});
