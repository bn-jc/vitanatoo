import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/whatsapp", () => ({ sendWhatsAppText: vi.fn() }));
vi.mock("@/lib/rsvp-reply-queue", () => ({ replyToRsvp: vi.fn() }));

import { makeGuest, makeInvitation } from "@/test/fixtures";
import { resetRateLimits } from "@/lib/rate-limit";
import { sendWhatsAppText } from "@/lib/whatsapp";
import { replyToRsvp } from "@/lib/rsvp-reply-queue";
import { extractButtonTaps, handleRsvpButtonTap } from "./whatsapp-rsvp-buttons";

const replyMock = vi.mocked(replyToRsvp);
const sendMock = vi.mocked(sendWhatsAppText);

let tapId = 0;
function tap(payload: string, from = "258849876543") {
  return { from, payload, messageId: `wamid.${++tapId}` };
}

function guestWithInvitation(guest = {}, invitation = {}) {
  return {
    ...makeGuest({ id: "g1", phone: "849876543", status: "PENDING", ...guest }),
    invitation: makeInvitation({ eventDate: new Date("2099-06-01T00:00:00Z"), rsvpDeadlineDate: null, notifyGuestOnRsvp: true, ...invitation }),
  };
}

beforeEach(() => {
  resetPrismaMock();
  resetRateLimits();
  replyMock.mockReset().mockResolvedValue("sent");
  sendMock.mockReset().mockResolvedValue({ success: true });
});

describe("extractButtonTaps", () => {
  it("finds the template button taps and skips everything else", () => {
    const body = {
      object: "whatsapp_business_account",
      entry: [{ changes: [{ value: {
        messages: [
          { from: "258849876543", id: "wamid.a", type: "button", button: { payload: "rsvp:g1:CONFIRMED", text: "Confirmo a minha presença" } },
          { from: "258849876543", id: "wamid.b", type: "text", text: { body: "Olá" } },
        ],
        statuses: [{ id: "wamid.x", status: "delivered" }],
      } }] }],
    };
    expect(extractButtonTaps(body)).toEqual([{ from: "258849876543", payload: "rsvp:g1:CONFIRMED", messageId: "wamid.a" }]);
  });

  it("copes with bodies that aren't messages at all", () => {
    expect(extractButtonTaps(null)).toEqual([]);
    expect(extractButtonTaps({ entry: [{ changes: [{ value: {} }] }] })).toEqual([]);
  });
});

describe("handleRsvpButtonTap", () => {
  it("records a confirmation and sends the reply", async () => {
    const guest = guestWithInvitation();
    prismaMock.guest.findUnique.mockResolvedValue(guest);
    prismaMock.guest.update.mockResolvedValue({ ...guest, status: "CONFIRMED" });

    expect(await handleRsvpButtonTap(tap("rsvp:g1:CONFIRMED"))).toBe("recorded");

    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { status: "CONFIRMED", respondedAt: expect.any(Date) } });
    expect(replyMock).toHaveBeenCalledWith(expect.objectContaining({ id: "g1", phone: "849876543" }), "CONFIRMED");
  });

  it("takes an answer from the guest's second number, and tells both", async () => {
    const guest = guestWithInvitation({ secondPhone: "861234567" });
    prismaMock.guest.findUnique.mockResolvedValue(guest);
    prismaMock.guest.update.mockResolvedValue({ ...guest, status: "CONFIRMED" });

    expect(await handleRsvpButtonTap(tap("rsvp:g1:CONFIRMED", "258861234567"))).toBe("recorded");
    expect(replyMock).toHaveBeenCalledWith(expect.objectContaining({ phone: "849876543", secondPhone: "861234567" }), "CONFIRMED");
  });

  it("answers only whoever tapped when the other had already given that answer", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ secondPhone: "861234567", status: "CONFIRMED" }));

    expect(await handleRsvpButtonTap(tap("rsvp:g1:CONFIRMED", "258861234567"))).toBe("unchanged");
    expect(replyMock).toHaveBeenCalledWith(expect.objectContaining({ phone: "861234567", secondPhone: null }), "CONFIRMED");
  });

  it("only answers for the guest the invitation went to", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());

    expect(await handleRsvpButtonTap(tap("rsvp:g1:DECLINED", "258841111111"))).toBe("ignored");

    expect(prismaMock.guest.update).not.toHaveBeenCalled();
    expect(replyMock).not.toHaveBeenCalled();
  });

  it("handles a webhook Meta delivers twice once", async () => {
    const guest = guestWithInvitation();
    prismaMock.guest.findUnique.mockResolvedValue(guest);
    prismaMock.guest.update.mockResolvedValue({ ...guest, status: "DECLINED" });
    const once = tap("rsvp:g1:DECLINED");

    await handleRsvpButtonTap(once);
    expect(await handleRsvpButtonTap(once)).toBe("ignored");

    expect(prismaMock.guest.update).toHaveBeenCalledTimes(1);
  });

  it("doesn't rewrite an unchanged answer, but still replies", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ status: "CONFIRMED" }));

    expect(await handleRsvpButtonTap(tap("rsvp:g1:CONFIRMED"))).toBe("unchanged");

    expect(prismaMock.guest.update).not.toHaveBeenCalled();
    expect(replyMock).toHaveBeenCalledTimes(1);
  });

  it("records without replying when the couple turned replies off", async () => {
    const guest = guestWithInvitation({}, { notifyGuestOnRsvp: false });
    prismaMock.guest.findUnique.mockResolvedValue(guest);
    prismaMock.guest.update.mockResolvedValue({ ...guest, status: "CONFIRMED" });

    expect(await handleRsvpButtonTap(tap("rsvp:g1:CONFIRMED"))).toBe("recorded");
    expect(replyMock).not.toHaveBeenCalled();
  });

  it("tells the guest when the deadline has passed instead of recording", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({}, { rsvpDeadlineDate: new Date("2000-01-01T00:00:00Z") }));

    expect(await handleRsvpButtonTap(tap("rsvp:g1:CONFIRMED"))).toBe("deadline_passed");

    expect(prismaMock.guest.update).not.toHaveBeenCalled();
    expect(sendMock).toHaveBeenCalledWith({ recipient: "849876543", message: expect.stringContaining("O prazo para confirmar presença já terminou") });
  });

  it("ignores payloads that aren't ours", async () => {
    expect(await handleRsvpButtonTap(tap("something-else"))).toBe("ignored");
    expect(prismaMock.guest.findUnique).not.toHaveBeenCalled();
  });
});
