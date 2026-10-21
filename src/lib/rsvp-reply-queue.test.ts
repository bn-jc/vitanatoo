import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/whatsapp", () => ({ sendWhatsApp: vi.fn(), sendWhatsAppImage: vi.fn() }));
vi.mock("@/lib/rsvp-card-render", () => ({ renderRsvpCard: vi.fn() }));
vi.mock("@/lib/integrations", () => ({ checkWhatsAppStatus: vi.fn() }));
vi.mock("@/lib/whatsapp-couple-fallback", () => ({ forwardFailedToCouple: vi.fn() }));
vi.mock("@/lib/whatsapp-lane", () => ({ sendPaced: vi.fn((send: () => Promise<unknown>) => send()) }));

import { makeInvitation, makeGuest } from "@/test/fixtures";
import { sendWhatsApp, sendWhatsAppImage } from "@/lib/whatsapp";
import { renderRsvpCard } from "@/lib/rsvp-card-render";
import { checkWhatsAppStatus, type IntegrationState } from "@/lib/integrations";
import { forwardFailedToCouple } from "@/lib/whatsapp-couple-fallback";
import { sendPaced } from "@/lib/whatsapp-lane";
import { replyToRsvp, drainRsvpReplyQueue } from "./rsvp-reply-queue";

const sendWhatsAppMock = vi.mocked(sendWhatsApp);
const sendWhatsAppImageMock = vi.mocked(sendWhatsAppImage);
const statusMock = vi.mocked(checkWhatsAppStatus);
const forwardMock = vi.mocked(forwardFailedToCouple);

const whatsApp = (...states: IntegrationState[]) => {
  statusMock.mockReset();
  for (const state of states) statusMock.mockResolvedValueOnce({ state });
  statusMock.mockResolvedValue({ state: states[states.length - 1] });
};

function replyGuest(overrides = {}) {
  const guest = makeGuest({ id: "g1", name: "Rui", phone: "841234567", status: "CONFIRMED", ...overrides });
  return { ...guest, phone: guest.phone!, invitation: makeInvitation({ id: guest.invitationId, rsvpCardStyle: "none" }) };
}

beforeEach(() => {
  resetPrismaMock();
  sendWhatsAppMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.1" });
  sendWhatsAppImageMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.card" });
  vi.mocked(renderRsvpCard).mockReset().mockResolvedValue(Buffer.from("card"));
  forwardMock.mockReset().mockResolvedValue(0);
  vi.mocked(sendPaced).mockClear();
  prismaMock.queuedRsvpReply.count.mockResolvedValue(0);
});

describe("replyToRsvp", () => {
  it("sends in its turn in the paced lane while WhatsApp is connected", async () => {
    whatsApp("connected");
    expect(await replyToRsvp(replyGuest(), "CONFIRMED")).toBe("sent");
    // Several guests confirming at once get their replies a gap apart (whatsapp-lane.test.ts).
    expect(sendPaced).toHaveBeenCalledTimes(1);
    expect(sendWhatsAppMock).toHaveBeenCalledTimes(1);
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "SENT" }) }));
    expect(prismaMock.queuedRsvpReply.upsert).not.toHaveBeenCalled();
    // Any older answer still waiting is dropped: the guest just heard back.
    expect(prismaMock.queuedRsvpReply.deleteMany).toHaveBeenCalledWith({ where: { guestId: "g1" } });
  });

  it("sends (a mock) as before when WhatsApp isn't set up at all, never queuing", async () => {
    whatsApp("not_configured");
    expect(await replyToRsvp(replyGuest(), "CONFIRMED")).toBe("sent");
    expect(sendWhatsAppMock).toHaveBeenCalledTimes(1);
    expect(prismaMock.queuedRsvpReply.upsert).not.toHaveBeenCalled();
  });

  it("queues the reply, text and all, when WhatsApp is set up but not connected", async () => {
    whatsApp("error");
    expect(await replyToRsvp(replyGuest(), "CONFIRMED")).toBe("queued");
    expect(sendWhatsAppMock).not.toHaveBeenCalled();
    expect(prismaMock.sentMessage.create).not.toHaveBeenCalled();
    expect(forwardMock).not.toHaveBeenCalled();
    const { create, update } = prismaMock.queuedRsvpReply.upsert.mock.calls[0][0];
    expect(create).toMatchObject({ guestId: "g1", status: "CONFIRMED" });
    expect(create.message).toContain("Rui");
    expect(update).toEqual({ status: "CONFIRMED", message: create.message });
  });

  it("queues instead of failing when WhatsApp drops just as it sends", async () => {
    whatsApp("connected", "error");
    sendWhatsAppMock.mockResolvedValue({ success: false });
    expect(await replyToRsvp(replyGuest(), "DECLINED")).toBe("queued");
    expect(prismaMock.queuedRsvpReply.upsert).toHaveBeenCalled();
    expect(forwardMock).not.toHaveBeenCalled();
  });

  it("fails and forwards to the couple, as before, when WhatsApp is up but refuses the number", async () => {
    whatsApp("connected");
    sendWhatsAppMock.mockResolvedValue({ success: false, notOnWhatsApp: true });
    expect(await replyToRsvp(replyGuest(), "DECLINED")).toBe("failed");
    expect(prismaMock.queuedRsvpReply.upsert).not.toHaveBeenCalled();
    expect(forwardMock).toHaveBeenCalledTimes(1);
  });
});

function queued(id: string, guestOverrides = {}, status = "CONFIRMED", message = `reply ${id}`) {
  const guest = replyGuest({ id: `guest-${id}`, ...guestOverrides });
  return { id, guestId: guest.id, invitationId: guest.invitationId, status, message, createdAt: new Date(), guest };
}

function queue(...items: ReturnType<typeof queued>[]) {
  prismaMock.queuedRsvpReply.findMany.mockResolvedValue(items.map(({ id }) => ({ id })) as never);
  prismaMock.queuedRsvpReply.findUnique.mockImplementation((({ where }: { where: { id: string } }) =>
    Promise.resolve(items.find((i) => i.id === where.id) ?? null)) as never);
}

describe("drainRsvpReplyQueue", () => {
  it("does nothing while WhatsApp is still down", async () => {
    whatsApp("error");
    queue(queued("a"));
    expect(await drainRsvpReplyQueue()).toEqual({ sent: 0, failed: 0, skipped: 0, remaining: 1 });
    expect(sendWhatsAppMock).not.toHaveBeenCalled();
  });

  it("sends each waiting reply with the text it was queued with, each in its turn in the paced lane", async () => {
    whatsApp("connected");
    queue(queued("a"), queued("b"), queued("c"));
    const result = await drainRsvpReplyQueue();

    expect(result).toEqual({ sent: 3, failed: 0, skipped: 0, remaining: 0 });
    expect(sendWhatsAppMock.mock.calls.map(([p]) => p.message)).toEqual(["reply a", "reply b", "reply c"]);
    expect(sendPaced).toHaveBeenCalledTimes(3);
    expect(prismaMock.queuedRsvpReply.delete).toHaveBeenCalledTimes(3);
    expect(prismaMock.sentMessage.create).toHaveBeenCalledTimes(3);
  });

  it("drops a reply whose guest has since changed their answer, without pausing for it", async () => {
    whatsApp("connected");
    queue(queued("a", { status: "DECLINED" }), queued("b"));
    const result = await drainRsvpReplyQueue();

    expect(result).toEqual({ sent: 1, failed: 0, skipped: 1, remaining: 0 });
    expect(sendWhatsAppMock.mock.calls.map(([p]) => p.message)).toEqual(["reply b"]);
    expect(sendPaced).toHaveBeenCalledTimes(1);
  });

  it("stops and keeps the rest if WhatsApp goes down again", async () => {
    whatsApp("connected", "error");
    sendWhatsAppMock.mockResolvedValue({ success: false });
    queue(queued("a"), queued("b"));
    const result = await drainRsvpReplyQueue();

    expect(result).toEqual({ sent: 0, failed: 0, skipped: 0, remaining: 2 });
    expect(sendWhatsAppMock).toHaveBeenCalledTimes(1);
    expect(prismaMock.queuedRsvpReply.delete).not.toHaveBeenCalled();
    expect(prismaMock.sentMessage.create).not.toHaveBeenCalled();
  });

  it("runs once at a time", async () => {
    whatsApp("connected");
    queue(queued("a"));
    const [first, second] = [drainRsvpReplyQueue(), drainRsvpReplyQueue()];
    expect(await first).toBe(await second);
    expect(sendWhatsAppMock).toHaveBeenCalledTimes(1);
  });
});
