import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/whatsapp", () => ({ sendWhatsApp: vi.fn() }));
vi.mock("@/lib/logger", () => ({ logError: vi.fn() }));

import { sendWhatsApp } from "@/lib/whatsapp";
import { logError } from "@/lib/logger";
import { sendAutoGuestMessage, type AutoGuestMessage } from "./guest-auto-message";

const sendWhatsAppMock = vi.mocked(sendWhatsApp);
const now = new Date("2026-06-15T09:00:00Z");
const input: AutoGuestMessage = {
  guestId: "g1",
  invitationId: "inv1",
  phone: "849876543",
  message: "Olá Ana!",
  markField: "thankYouNotifiedAt",
  now,
  logLabel: "Test Auto-Notify",
};

beforeEach(() => {
  resetPrismaMock();
  sendWhatsAppMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.1", apiStatus: "PENDING" });
  vi.mocked(logError).mockReset();
});

describe("sendAutoGuestMessage", () => {
  it("sends, logs the message as SENT and marks the guest", async () => {
    expect(await sendAutoGuestMessage(input)).toBe(true);
    expect(sendWhatsAppMock).toHaveBeenCalledWith({ recipient: "849876543", message: "Olá Ana!" });
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith({
      data: { guestId: "g1", invitationId: "inv1", channel: "WHATSAPP", recipient: "849876543", message: "Olá Ana!", status: "SENT", messageId: "wamid.1" },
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
