import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { guestbookInvitationIds } from "./guestbook-sharing";

beforeEach(() => resetPrismaMock());

describe("guestbookInvitationIds", () => {
  it("is just the invitation itself when its mural isn't shared", async () => {
    expect(await guestbookInvitationIds({ id: "a", userId: "u", shareGuestbook: false }, { publishedOnly: true })).toEqual(["a"]);
    expect(prismaMock.invitation.findMany).not.toHaveBeenCalled();
  });

  it("is every invitation of the owner sharing it, published ones only for guests", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([{ id: "a" }, { id: "b" }] as never);
    expect(await guestbookInvitationIds({ id: "a", userId: "u", shareGuestbook: true }, { publishedOnly: true })).toEqual(["a", "b"]);
    expect(prismaMock.invitation.findMany).toHaveBeenCalledWith({
      where: { userId: "u", shareGuestbook: true, status: "PUBLISHED" }, select: { id: true },
    });
  });

  it("always keeps the invitation's own messages, e.g. while it's a draft", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([{ id: "b" }] as never);
    expect(await guestbookInvitationIds({ id: "a", userId: "u", shareGuestbook: true }, { publishedOnly: true })).toEqual(["a", "b"]);
  });
});
