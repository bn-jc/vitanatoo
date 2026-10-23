import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));
vi.mock("@/lib/whatsapp", () => ({ sendWhatsApp: vi.fn(), sendWhatsAppImage: vi.fn() }));
vi.mock("@/lib/whatsapp-header-image", () => ({ renderConfirmationHeader: vi.fn() }));
vi.mock("@/lib/rsvp-card-render", () => ({ renderRsvpCard: vi.fn() }));

import { makeGuest, makeInvitation } from "@/test/fixtures";
import { sendWhatsApp, sendWhatsAppImage } from "@/lib/whatsapp";
import { renderConfirmationHeader } from "@/lib/whatsapp-header-image";
import { sendRsvpReply, type RsvpReplyGuest } from "./rsvp-reply";

const sendMock = vi.mocked(sendWhatsApp);
const sendImageMock = vi.mocked(sendWhatsAppImage);
const headerMock = vi.mocked(renderConfirmationHeader);

function replyGuest(overrides = {}): RsvpReplyGuest {
  return {
    ...makeGuest({ id: "g1", name: "Felix Machango", slug: "felix", count: 2, attendingCount: null, ...overrides }),
    phone: "841234567",
    invitation: makeInvitation({ slug: "sabado", brideName: "Luísa", groomName: "Benjamim", eventDate: new Date("2026-11-28T00:00:00Z") }),
  } as never;
}

describe("sendRsvpReply with Meta's Cloud API", () => {
  beforeEach(() => {
    vi.stubEnv("META_WHATSAPP_PHONE_NUMBER_ID", "123");
    vi.stubEnv("META_WHATSAPP_ACCESS_TOKEN", "token");
    sendMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.t" });
    sendImageMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.i" });
    headerMock.mockReset().mockResolvedValue(Buffer.from("banner"));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("confirms with the approved template and the wide card, whatever the couple's own text", async () => {
    const attempt = await sendRsvpReply(replyGuest(), "CONFIRMED", "texto das Definições");

    expect(sendImageMock).toHaveBeenCalledWith(expect.objectContaining({
      recipient: "841234567",
      image: Buffer.from("banner"),
      template: expect.objectContaining({ name: "vitana_confirmacao_presenca", params: expect.objectContaining({ pessoas: "2 pessoas" }) }),
    }));
    expect(attempt.message).toContain("Confirmamos a sua presença");
    expect(attempt.result.success).toBe(true);
  });

  it("answers a refusal with its template, no image", async () => {
    const attempt = await sendRsvpReply(replyGuest(), "DECLINED", "texto das Definições");

    expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({ template: expect.objectContaining({ name: "vitana_recusa_presenca" }) }));
    expect(headerMock).not.toHaveBeenCalled();
    expect(attempt.image).toBeNull();
  });

  it("doesn't send the confirmation when its image can't be drawn", async () => {
    headerMock.mockRejectedValue(new Error("boom"));

    const attempt = await sendRsvpReply(replyGuest(), "CONFIRMED", "x");

    expect(attempt.result.success).toBe(false);
    expect(sendImageMock).not.toHaveBeenCalled();
    expect(sendMock).not.toHaveBeenCalled();
  });
});
