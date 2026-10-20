import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/rsvp-reply-queue", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rsvp-reply-queue")>()),
  replyToRsvp: vi.fn(),
}));

import { withSession, makeParams } from "@/test/apiTestUtils";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { replyToRsvp } from "@/lib/rsvp-reply-queue";
import { POST } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };
const replyMock = vi.mocked(replyToRsvp);
const call = (session: typeof sessionUser | null = sessionUser) =>
  withSession(session ? { user: session } : null, () => POST(new Request("http://localhost/x", { method: "POST" }), makeParams({ id: "g1" })));
const guestOf = (overrides = {}, owner = sessionUser.id) =>
  ({ ...makeGuest({ id: "g1", phone: "841234567", status: "CONFIRMED", ...overrides }), invitation: makeInvitation({ userId: owner }) }) as never;

beforeEach(() => {
  resetPrismaMock();
  replyMock.mockReset().mockResolvedValue("sent");
});

describe("POST /api/guests/[id]/rsvp-reply", () => {
  it("returns 401 to anyone but the owner", async () => {
    expect((await call(null)).status).toBe(401);
    prismaMock.guest.findUnique.mockResolvedValue(guestOf({}, "someone-else"));
    expect((await call()).status).toBe(401);
    expect(replyMock).not.toHaveBeenCalled();
  });

  it("resends the reply to the guest's answer and says how it went", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestOf({ status: "DECLINED" }));
    replyMock.mockResolvedValue("queued");
    const res = await call();
    expect(await res.json()).toEqual({ outcome: "queued" });
    expect(replyMock).toHaveBeenCalledWith(expect.objectContaining({ id: "g1", phone: "841234567" }), "DECLINED");
  });

  it("resends even with the automatic reply turned off", async () => {
    prismaMock.guest.findUnique.mockResolvedValue({ ...makeGuest({ id: "g1", phone: "841234567", status: "CONFIRMED" }), invitation: makeInvitation({ userId: sessionUser.id, notifyGuestOnRsvp: false }) } as never);
    expect((await call()).status).toBe(200);
    expect(replyMock).toHaveBeenCalledTimes(1);
  });

  it("refuses a guest who hasn't answered, or has no phone", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestOf({ status: "PENDING" }));
    expect((await call()).status).toBe(400);
    prismaMock.guest.findUnique.mockResolvedValue(guestOf({ phone: null }));
    expect((await call()).status).toBe(400);
    expect(replyMock).not.toHaveBeenCalled();
  });
});
