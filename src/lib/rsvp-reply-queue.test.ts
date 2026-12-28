import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/whatsapp", () => ({ sendWhatsAppTemplate: vi.fn() }));
vi.mock("@/lib/whatsapp-header-image", () => ({ renderConfirmationHeader: vi.fn() }));
vi.mock("@/lib/integrations", () => ({ checkWhatsAppStatus: vi.fn() }));

import { makeInvitation, makeGuest } from "@/test/fixtures";
import { sendWhatsAppTemplate } from "@/lib/whatsapp";
import { renderConfirmationHeader } from "@/lib/whatsapp-header-image";
import { checkWhatsAppStatus, type IntegrationState } from "@/lib/integrations";
import { replyToRsvp, drainRsvpReplyQueue } from "./rsvp-reply-queue";

const sendWhatsAppMock = vi.mocked(sendWhatsAppTemplate);
const statusMock = vi.mocked(checkWhatsAppStatus);

const whatsApp = (...states: IntegrationState[]) => {
  statusMock.mockReset();
  for (const state of states) statusMock.mockResolvedValueOnce({ state });
  statusMock.mockResolvedValue({ state: states[states.length - 1] });
};

function replyGuest(overrides = {}) {
  const guest = makeGuest({ id: "g1", name: "Rui", phone: "841234567", status: "CONFIRMED", ...overrides });
  return { ...guest, phone: guest.phone!, invitation: makeInvitation({ id: guest.invitationId }) };
}

/** Who each send went to, by the name the template greets. */
const sentTo = () => sendWhatsAppMock.mock.calls.map(([p]) => p.template.params.nome);

beforeEach(() => {
  resetPrismaMock();
  sendWhatsAppMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.1" });
  vi.mocked(renderConfirmationHeader).mockReset().mockResolvedValue(Buffer.from("card"));
  prismaMock.queuedRsvpReply.count.mockResolvedValue(0);
});

describe("replyToRsvp", () => {
  it("sends nothing on the shared app's free plan", async () => {
    vi.stubEnv("INSTANCE_MODE", "platform");
    expect(await replyToRsvp(replyGuest(), "CONFIRMED")).toBe("failed");
    expect(sendWhatsAppMock).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
  });

  it("sends straight away, without first asking Meta whether WhatsApp is up", async () => {
    whatsApp("connected");
    expect(await replyToRsvp(replyGuest(), "CONFIRMED")).toBe("sent");
    expect(sendWhatsAppMock).toHaveBeenCalledTimes(1);
    expect(statusMock).not.toHaveBeenCalled();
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

  it("queues the reply, with its text for the log, when the send fails because WhatsApp is down", async () => {
    whatsApp("error");
    sendWhatsAppMock.mockResolvedValue({ success: false });
    expect(await replyToRsvp(replyGuest(), "CONFIRMED")).toBe("queued");
    expect(sendWhatsAppMock).toHaveBeenCalledTimes(1);
    expect(prismaMock.sentMessage.create).not.toHaveBeenCalled();
    const { create, update } = prismaMock.queuedRsvpReply.upsert.mock.calls[0][0];
    expect(create).toMatchObject({ guestId: "g1", status: "CONFIRMED" });
    expect(create.message).toContain("Rui");
    expect(update).toEqual({ status: "CONFIRMED", message: create.message });
  });

  it("logs a failure, to resend from the Messages tab, when WhatsApp is up but refuses the send", async () => {
    whatsApp("connected");
    sendWhatsAppMock.mockResolvedValue({ success: false });
    expect(await replyToRsvp(replyGuest(), "DECLINED")).toBe("failed");
    expect(prismaMock.queuedRsvpReply.upsert).not.toHaveBeenCalled();
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "FAILED" }) }));
  });
});

function queued(id: string, guestOverrides = {}, status = "CONFIRMED", message = `reply ${id}`) {
  const guest = replyGuest({ id: `guest-${id}`, name: `Guest ${id}`, ...guestOverrides });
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

  it("sends each waiting reply, oldest first", async () => {
    whatsApp("connected");
    queue(queued("a"), queued("b"), queued("c"));
    const result = await drainRsvpReplyQueue();

    expect(result).toEqual({ sent: 3, failed: 0, skipped: 0, remaining: 0 });
    expect(sentTo()).toEqual(["Guest a", "Guest b", "Guest c"]);
    expect(prismaMock.queuedRsvpReply.delete).toHaveBeenCalledTimes(3);
    expect(prismaMock.sentMessage.create).toHaveBeenCalledTimes(3);
  });

  it("drops a reply whose guest has since changed their answer", async () => {
    whatsApp("connected");
    queue(queued("a", { status: "DECLINED" }), queued("b"));
    const result = await drainRsvpReplyQueue();

    expect(result).toEqual({ sent: 1, failed: 0, skipped: 1, remaining: 0 });
    expect(sentTo()).toEqual(["Guest b"]);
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
