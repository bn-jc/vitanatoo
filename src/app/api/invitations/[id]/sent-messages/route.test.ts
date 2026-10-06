import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeParams } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { GET } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

beforeEach(() => resetPrismaMock());

describe("GET /api/invitations/[id]/sent-messages", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => GET(new Request("http://localhost/x") as never, makeParams({ id: "inv1" })));
    expect(res.status).toBe(401);
  });

  it("returns 401 when the invitation doesn't exist, same as another owner's", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(null);
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/x") as never, makeParams({ id: "inv1" })));
    expect(res.status).toBe(401);
  });

  it("returns 401 when the session user doesn't own the invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/x") as never, makeParams({ id: "inv1" })));
    expect(res.status).toBe(401);
  });

  it("returns the sent-message log, newest first, with guest name/phone included", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.sentMessage.findMany.mockResolvedValue([{ id: "m1", channel: "WHATSAPP" }] as never);
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/x") as never, makeParams({ id: "inv1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.sentMessage.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { invitationId: "inv1" },
        orderBy: { createdAt: "desc" },
        include: { guest: { select: { name: true, phone: true } } },
      })
    );
  });

  it("reports provider statuses (e.g. Evolution's PENDING) as SENT and keeps FAILED", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.sentMessage.findMany.mockResolvedValue([
      { id: "m1", channel: "WHATSAPP", status: "PENDING" },
      { id: "m2", channel: "WHATSAPP", status: "FAILED" },
      { id: "m3", channel: "MANUAL", status: "SENT" },
    ] as never);
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/x") as never, makeParams({ id: "inv1" })));
    const body = await res.json();
    expect(body.map((m: { status: string }) => m.status)).toEqual(["SENT", "FAILED", "SENT"]);
  });

  it("returns 500 on a database error", async () => {
    prismaMock.invitation.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/x") as never, makeParams({ id: "inv1" })));
    expect(res.status).toBe(500);
  });
});
