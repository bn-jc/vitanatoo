import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/whatsapp", () => ({ sendWhatsApp: vi.fn() }));

import { withSession, makeRequest, makeParams } from "@/test/apiTestUtils";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { sendWhatsApp } from "@/lib/whatsapp";
import { POST } from "./route";

const sendWhatsAppMock = vi.mocked(sendWhatsApp);
const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

beforeEach(() => {
  resetPrismaMock();
  sendWhatsAppMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.1", apiStatus: "PENDING" });
});

function guestWithInvitation(guestOverrides = {}, invitationOverrides = {}) {
  return {
    ...makeGuest(guestOverrides),
    invitation: makeInvitation({ userId: sessionUser.id, ...invitationOverrides }),
  } as never;
}

describe("POST /api/guests/[id]/notify", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} }), makeParams({ id: "g1" })));
    expect(res.status).toBe(401);
  });

  it("returns 404 when the guest doesn't exist", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} }), makeParams({ id: "g1" })));
    expect(res.status).toBe(404);
  });

  it("returns 401 when the session user doesn't own the invitation", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({}, { userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} }), makeParams({ id: "g1" })));
    expect(res.status).toBe(401);
  });

  it("defaults the channel to WHATSAPP, dispatches via sendWhatsApp, and logs its status/messageId", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "841234567" }));
    prismaMock.sentMessage.create.mockResolvedValue({} as never);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { message: "hi" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    expect(sendWhatsAppMock).toHaveBeenCalledWith({ recipient: "841234567", message: "hi" });
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ channel: "WHATSAPP", message: "hi", status: "PENDING", messageId: "wamid.1" }) })
    );
  });

  it("returns 502 and logs a FAILED message when sendWhatsApp fails", async () => {
    sendWhatsAppMock.mockResolvedValue({ success: false });
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "841234567" }));
    prismaMock.sentMessage.create.mockResolvedValue({} as never);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { message: "hi" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(502);
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ channel: "WHATSAPP", status: "FAILED" }) })
    );
  });

  it("logs an SMS channel share when explicitly requested, without calling sendWhatsApp", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "841234567" }));
    prismaMock.sentMessage.create.mockResolvedValue({} as never);
    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { channel: "SMS", message: "hi" } }), makeParams({ id: "g1" })));
    expect(sendWhatsAppMock).not.toHaveBeenCalled();
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ channel: "SMS", status: "SENT" }) })
    );
  });

  it("logs a MANUAL channel entry (mark as contacted) without dispatching anything", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "841234567" }));
    prismaMock.sentMessage.create.mockResolvedValue({} as never);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { channel: "MANUAL", message: "hi" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    expect(sendWhatsAppMock).not.toHaveBeenCalled();
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ channel: "MANUAL", status: "SENT" }) })
    );
  });

  it("falls back to 'n/a' for the recipient when the guest has no phone", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: null }));
    prismaMock.sentMessage.create.mockResolvedValue({} as never);
    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} }), makeParams({ id: "g1" })));
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ recipient: "n/a" }) })
    );
  });

  it("returns 500 on a database error", async () => {
    prismaMock.guest.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} }), makeParams({ id: "g1" })));
    expect(res.status).toBe(500);
  });
});
