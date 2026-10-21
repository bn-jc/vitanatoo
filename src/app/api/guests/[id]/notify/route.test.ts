import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/whatsapp", () => ({ sendWhatsApp: vi.fn(), sendWhatsAppImage: vi.fn() }));
vi.mock("@/lib/invite-image-render", () => ({ renderInviteImage: vi.fn() }));
// Pacing is whatsapp-lane.test.ts's job; here each send goes at once.
const sendPacedMock = vi.hoisted(() => vi.fn((...[send]: [() => Promise<unknown>, unknown?]) => send()));
vi.mock("@/lib/whatsapp-lane", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/whatsapp-lane")>()),
  sendPaced: sendPacedMock,
}));

import { withSession, makeRequest, makeParams } from "@/test/apiTestUtils";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { sendWhatsApp, sendWhatsAppImage } from "@/lib/whatsapp";
import { renderInviteImage } from "@/lib/invite-image-render";
import { WhatsAppBusyError } from "@/lib/whatsapp-lane";
import { POST } from "./route";

const sendWhatsAppMock = vi.mocked(sendWhatsApp);
const sendWhatsAppImageMock = vi.mocked(sendWhatsAppImage);
const renderInviteImageMock = vi.mocked(renderInviteImage);
const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

beforeEach(() => {
  resetPrismaMock();
  sendWhatsAppMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.1", apiStatus: "PENDING" });
  sendWhatsAppImageMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.img", apiStatus: "PENDING" });
  renderInviteImageMock.mockReset().mockResolvedValue(Buffer.from("png"));
  sendPacedMock.mockClear();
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

  it("returns 401 when the guest doesn't exist, same as another owner's guest", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} }), makeParams({ id: "g1" })));
    expect(res.status).toBe(401);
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
      expect.objectContaining({ data: expect.objectContaining({ channel: "WHATSAPP", message: "hi", status: "SENT", messageId: "wamid.1" }) })
    );
  });

  it("sends in its turn in the shared WhatsApp line, waiting at most a minute for it", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "841234567" }));
    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { message: "hi" } }), makeParams({ id: "g1" })));
    expect(sendPacedMock).toHaveBeenCalledWith(expect.any(Function), { maxWaitMs: 60_000 });
  });

  it("answers 429 with when to try again, sending and logging nothing, while the line is busy", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "841234567" }));
    sendPacedMock.mockRejectedValueOnce(new WhatsAppBusyError(95_000));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { message: "hi" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("95");
    expect(await res.json()).toMatchObject({ retryAfterMs: 95_000 });
    expect(sendWhatsAppMock).not.toHaveBeenCalled();
    expect(prismaMock.sentMessage.create).not.toHaveBeenCalled();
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

  it("sends the couple the invite to forward when the guest's number fails", async () => {
    sendWhatsAppMock.mockImplementation(async ({ recipient }) => recipient === "849876543" ? { success: false, notOnWhatsApp: true } : { success: true, messageId: "wamid.fwd" });
    sendWhatsAppImageMock.mockImplementation(async ({ recipient }) => recipient === "849876543" ? { success: false } : { success: true, messageId: "wamid.fwd" });
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation(
      { phone: "849876543", name: "Rui", slug: "rui" },
      { countdownRecipientPhones: JSON.stringify(["841111111"]) },
    ));
    prismaMock.sentMessage.create.mockResolvedValue({} as never);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { message: "hi", withImage: true } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(502);
    expect(sendWhatsAppMock).toHaveBeenCalledWith({ recipient: "841111111", message: expect.stringContaining("o convite de *Rui* não lhe chegou: o número 849876543 não tem WhatsApp") });
    expect(sendWhatsAppImageMock).toHaveBeenCalledWith({ recipient: "841111111", image: Buffer.from("png"), caption: "hi", fileName: "convite-rui.png" });
  });

  it("forwards nothing when the couple have no numbers set", async () => {
    sendWhatsAppMock.mockResolvedValue({ success: false });
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "849876543" }));
    prismaMock.sentMessage.create.mockResolvedValue({} as never);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { message: "hi" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(502);
    expect(sendWhatsAppMock).toHaveBeenCalledTimes(1);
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

  describe("with the image invite", () => {
    const send = (body: object) => withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body }), makeParams({ id: "g1" })));

    it("sends the image with the text as its caption", async () => {
      prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "841234567", table: null }));
      const res = await send({ channel: "WHATSAPP", message: "Olá!", withImage: true });
      expect(res.status).toBe(200);
      expect(renderInviteImageMock).toHaveBeenCalledOnce();
      expect(sendWhatsAppImageMock).toHaveBeenCalledWith(expect.objectContaining({ recipient: "841234567", caption: "Olá!" }));
      expect(sendWhatsAppMock).not.toHaveBeenCalled();
    });

    it("falls back to the plain text when the image can't be drawn", async () => {
      prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "841234567", table: null }));
      renderInviteImageMock.mockRejectedValue(new Error("satori"));
      const res = await send({ channel: "WHATSAPP", message: "Olá!", withImage: true });
      expect(res.status).toBe(200);
      expect(sendWhatsAppMock).toHaveBeenCalledWith({ recipient: "841234567", message: "Olá!" });
    });

    it("falls back to the plain text when the image can't be sent", async () => {
      prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "841234567", table: null }));
      sendWhatsAppImageMock.mockResolvedValue({ success: false, error: "media rejected" } as never);
      await send({ channel: "WHATSAPP", message: "Olá!", withImage: true });
      expect(sendWhatsAppMock).toHaveBeenCalledOnce();
    });

    it("sends only text without withImage", async () => {
      prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "841234567", table: null }));
      await send({ channel: "WHATSAPP", message: "Olá!" });
      expect(renderInviteImageMock).not.toHaveBeenCalled();
      expect(sendWhatsAppImageMock).not.toHaveBeenCalled();
    });
  });
});
