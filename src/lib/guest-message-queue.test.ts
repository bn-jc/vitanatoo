import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/integrations", () => ({ checkWhatsAppStatus: vi.fn() }));
vi.mock("@/lib/guest-auto-message", () => ({ sendAutoGuestMessage: vi.fn() }));

import { checkWhatsAppStatus, type IntegrationState } from "@/lib/integrations";
import { sendAutoGuestMessage } from "@/lib/guest-auto-message";
import { queueGuestMessage, drainGuestMessageQueue } from "./guest-message-queue";

const statusMock = vi.mocked(checkWhatsAppStatus);
const sendMock = vi.mocked(sendAutoGuestMessage);

const whatsApp = (...states: IntegrationState[]) => {
  statusMock.mockReset();
  for (const state of states) statusMock.mockResolvedValueOnce({ state });
  statusMock.mockResolvedValue({ state: states[states.length - 1] });
};

function queued(id: string, overrides: { kind?: string; guest?: Record<string, unknown> } = {}) {
  return {
    id,
    guestId: `guest-${id}`,
    invitationId: "inv1",
    kind: overrides.kind ?? "tableRevealNotifiedAt",
    message: `Olá ${id}!`,
    createdAt: new Date(),
    guest: { phone: "849876543", status: "CONFIRMED", rsvpReminderNotifiedAt: null, tableRevealNotifiedAt: null, thankYouNotifiedAt: null, ...overrides.guest },
  };
}

function queue(...items: ReturnType<typeof queued>[]) {
  prismaMock.queuedGuestMessage.findMany.mockResolvedValue(items.map(({ id }) => ({ id })) as never);
  prismaMock.queuedGuestMessage.findUnique.mockImplementation((({ where }: { where: { id: string } }) =>
    Promise.resolve(items.find((item) => item.id === where.id) ?? null)) as never);
}

beforeEach(() => {
  resetPrismaMock();
  whatsApp("connected");
  sendMock.mockReset().mockResolvedValue(true);
});

describe("queueGuestMessage", () => {
  it("keeps one message per guest and kind", async () => {
    await queueGuestMessage({ guestId: "g1", invitationId: "inv1", kind: "thankYouNotifiedAt", message: "Obrigado!" });
    expect(prismaMock.queuedGuestMessage.upsert).toHaveBeenCalledWith({
      where: { guestId_kind: { guestId: "g1", kind: "thankYouNotifiedAt" } },
      create: { guestId: "g1", invitationId: "inv1", kind: "thankYouNotifiedAt", message: "Obrigado!" },
      update: {},
    });
  });
});

describe("drainGuestMessageQueue", () => {
  it("sends each one with the text it was queued with, pausing before every send", async () => {
    queue(queued("a"), queued("b", { kind: "thankYouNotifiedAt" }));
    const wait = vi.fn().mockResolvedValue(undefined);

    const result = await drainGuestMessageQueue({ gaps: () => [10_000, 20_000, 30_000], wait });

    expect(result).toEqual({ sent: 2, failed: 0, skipped: 0, remaining: 0 });
    expect(wait.mock.calls).toEqual([[10_000], [20_000]]);
    expect(sendMock).toHaveBeenNthCalledWith(1, expect.objectContaining({ guestId: "guest-a", phone: "849876543", message: "Olá a!", markField: "tableRevealNotifiedAt" }));
    expect(sendMock).toHaveBeenNthCalledWith(2, expect.objectContaining({ guestId: "guest-b", message: "Olá b!", markField: "thankYouNotifiedAt" }));
    expect(prismaMock.queuedGuestMessage.delete).toHaveBeenCalledTimes(2);
  });

  it("counts a failed send and drops it: the guest is marked and it shows in the Messages tab", async () => {
    queue(queued("a"));
    sendMock.mockResolvedValue(false);
    const result = await drainGuestMessageQueue({ gaps: () => [0, 0], wait: async () => {} });
    expect(result).toEqual({ sent: 0, failed: 1, skipped: 0, remaining: 0 });
    expect(prismaMock.queuedGuestMessage.delete).toHaveBeenCalledWith({ where: { id: "a" } });
  });

  it("drops a reminder for a guest who has answered since, and anything already sent or with no phone, without a pause", async () => {
    queue(
      queued("answered", { kind: "rsvpReminderNotifiedAt", guest: { status: "CONFIRMED" } }),
      queued("sent", { guest: { tableRevealNotifiedAt: new Date() } }),
      queued("no-phone", { guest: { phone: null } }),
      queued("ok", { kind: "rsvpReminderNotifiedAt", guest: { status: "PENDING" } }),
    );
    const wait = vi.fn().mockResolvedValue(undefined);

    const result = await drainGuestMessageQueue({ gaps: () => [5_000, 0, 0, 0, 0], wait });

    expect(result).toEqual({ sent: 1, failed: 0, skipped: 3, remaining: 0 });
    expect(wait.mock.calls).toEqual([[5_000]]);
    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({ guestId: "guest-ok" }));
  });

  it("keeps everything while WhatsApp is down", async () => {
    whatsApp("error");
    queue(queued("a"));
    const result = await drainGuestMessageQueue({ gaps: () => [0, 0], wait: async () => {} });
    expect(result).toEqual({ sent: 0, failed: 0, skipped: 0, remaining: 1 });
    expect(sendMock).not.toHaveBeenCalled();
    expect(prismaMock.queuedGuestMessage.delete).not.toHaveBeenCalled();
  });

  it("stops, keeping the rest, if WhatsApp goes down partway", async () => {
    whatsApp("connected", "connected", "error");
    queue(queued("a"), queued("b"));
    const result = await drainGuestMessageQueue({ gaps: () => [0, 0, 0], wait: async () => {} });
    expect(result).toEqual({ sent: 1, failed: 0, skipped: 0, remaining: 1 });
    expect(sendMock).toHaveBeenCalledTimes(1);
  });

  it("sends with WhatsApp not set up at all (mocked sends), unlike the RSVP reply queue", async () => {
    whatsApp("not_configured");
    queue(queued("a"));
    const result = await drainGuestMessageQueue({ gaps: () => [0, 0], wait: async () => {} });
    expect(result.sent).toBe(1);
  });

  it("runs once at a time: a second call gets the running one's result", async () => {
    queue(queued("a"));
    const [first, second] = [
      drainGuestMessageQueue({ gaps: () => [0, 0], wait: async () => {} }),
      drainGuestMessageQueue({ gaps: () => [0, 0], wait: async () => {} }),
    ];
    expect(await first).toBe(await second);
    expect(sendMock).toHaveBeenCalledTimes(1);
  });
});
