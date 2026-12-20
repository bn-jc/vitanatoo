import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/whatsapp", () => ({ sendWhatsAppTemplate: vi.fn() }));
vi.mock("@/lib/logger", () => ({ logError: vi.fn() }));

import { sendWhatsAppTemplate } from "@/lib/whatsapp";
import { logError } from "@/lib/logger";
import { sendAutoGuestMessage, type AutoGuestMessage } from "./guest-auto-message";

const sendWhatsAppMock = vi.mocked(sendWhatsAppTemplate);
const now = new Date("2026-06-15T09:00:00Z");
const input: AutoGuestMessage = {
  guestId: "g1",
  invitationId: "inv1",
  phone: "849876543",
  template: { name: "vitana_agradecimento", params: { nome: "Ana" }, imageHeader: false, preview: "Estimado(a) Ana, obrigado." },
  markField: "thankYouNotifiedAt",
  now,
  logLabel: "Test Auto-Notify",
};

beforeEach(() => {
  resetPrismaMock();
  sendWhatsAppMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.1" });
  vi.mocked(logError).mockReset();
});

describe("sendAutoGuestMessage", () => {
  it("sends the template, logs its text as SENT and marks the guest", async () => {
    expect(await sendAutoGuestMessage(input)).toBe(true);
    expect(sendWhatsAppMock).toHaveBeenCalledWith({ recipient: "849876543", template: input.template });
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith({
      data: { guestId: "g1", invitationId: "inv1", channel: "WHATSAPP", recipient: "849876543", message: "Estimado(a) Ana, obrigado.", status: "SENT", messageId: "wamid.1" },
    });
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { thankYouNotifiedAt: now } });
  });

  it("logs a failed send as FAILED, still marks the guest, and returns false", async () => {
    sendWhatsAppMock.mockResolvedValue({ success: false });
    expect(await sendAutoGuestMessage({ ...input, markField: "rsvpReminderNotifiedAt" })).toBe(false);
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "FAILED" }) }));
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { rsvpReminderNotifiedAt: now } });
  });

  it("returns false and logs instead of throwing when something breaks", async () => {
    sendWhatsAppMock.mockRejectedValue(new Error("network down"));
    expect(await sendAutoGuestMessage(input)).toBe(false);
    expect(logError).toHaveBeenCalledWith("Test Auto-Notify", expect.any(Error));
  });
});

describe("sendAutoGuestMessage on the shared app (WhatsApp approval)", () => {
  beforeEach(() => vi.stubEnv("INSTANCE_MODE", "platform"));
  afterEach(() => vi.unstubAllEnvs());
  const guest = (limit: number | null, countedAt: Date | null = null) =>
    prismaMock.guest.findUnique.mockResolvedValue({ whatsappCountedAt: countedAt, invitation: { id: "inv1", whatsappGuestLimit: limit } } as never);

  it("skips an invitation not approved yet, leaving the guest unmarked for later", async () => {
    guest(null);
    expect(await sendAutoGuestMessage(input)).toBe(false);
    expect(sendWhatsAppMock).not.toHaveBeenCalled();
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
  });

  it("sends once approved and counts the guest", async () => {
    guest(50);
    prismaMock.guest.count.mockResolvedValue(10);
    expect(await sendAutoGuestMessage(input)).toBe(true);
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { thankYouNotifiedAt: now, whatsappCountedAt: now } });
  });

  it("skips a new guest past the limit, but not one already counted", async () => {
    prismaMock.guest.count.mockResolvedValue(50);
    guest(50);
    expect(await sendAutoGuestMessage(input)).toBe(false);
    guest(50, new Date("2026-06-01"));
    expect(await sendAutoGuestMessage(input)).toBe(true);
  });
});
