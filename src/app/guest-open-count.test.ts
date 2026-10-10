import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
const getSession = vi.fn();
vi.mock("@/lib/session", () => ({ getSession: () => getSession() }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NEXT_NOT_FOUND"); } }));
let userAgent: string | null = null;
vi.mock("next/headers", () => ({ headers: async () => new Headers(userAgent ? { "user-agent": userAgent } : {}) }));

import { makeInvitation, makeGuest } from "@/test/fixtures";
import InvitePage from "./[eventSlug]/[guestSlug]/page";

const PHONE = "Mozilla/5.0 (Linux; Android 14; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Mobile Safari/537.36";

beforeEach(() => {
  resetPrismaMock();
  getSession.mockResolvedValue(null);
  userAgent = PHONE;
  prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ slug: "sabado", userId: "owner", status: "PUBLISHED" }));
  prismaMock.guest.findUnique.mockResolvedValue(makeGuest({ id: "g1", slug: "ana-silva-qwertyui" }));
});

const open = () => InvitePage({ params: Promise.resolve({ eventSlug: "sabado", guestSlug: "ana-silva-qwertyui" }) });

describe("counting a guest's views", () => {
  it("counts the guest opening their link", async () => {
    await open();
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { openedCount: { increment: 1 } } });
  });

  it("doesn't count WhatsApp fetching the link to draw its preview", async () => {
    userAgent = "WhatsApp/2.23.20.0 A";
    await open();
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
  });

  it("doesn't count a request without a user agent", async () => {
    userAgent = null;
    await open();
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
  });

  it("doesn't count the owner checking a guest's link", async () => {
    getSession.mockResolvedValue({ user: { id: "owner" } });
    await open();
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
  });
});
