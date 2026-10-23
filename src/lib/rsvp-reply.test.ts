import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));
vi.mock("@/lib/whatsapp", () => ({ sendWhatsAppTemplate: vi.fn() }));
vi.mock("@/lib/whatsapp-header-image", () => ({ renderConfirmationHeader: vi.fn() }));

import { makeGuest, makeInvitation } from "@/test/fixtures";
import { sendWhatsAppTemplate } from "@/lib/whatsapp";
import { renderConfirmationHeader } from "@/lib/whatsapp-header-image";
import { sendRsvpReply, type RsvpReplyGuest } from "./rsvp-reply";

const sendMock = vi.mocked(sendWhatsAppTemplate);
const headerMock = vi.mocked(renderConfirmationHeader);

function replyGuest(overrides = {}): RsvpReplyGuest {
  return {
    ...makeGuest({ id: "g1", name: "Felix Machango", slug: "felix", count: 2, attendingCount: null, ...overrides }),
    phone: "841234567",
    invitation: makeInvitation({ slug: "sabado", brideName: "Luísa", groomName: "Benjamim", eventDate: new Date("2026-11-28T00:00:00Z") }),
  } as never;
}

describe("sendRsvpReply", () => {
  beforeEach(() => {
    sendMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.1" });
    headerMock.mockReset().mockResolvedValue(Buffer.from("banner"));
  });

  it("confirms with the approved template and the wide card", async () => {
    const attempt = await sendRsvpReply(replyGuest(), "CONFIRMED");

    expect(sendMock).toHaveBeenCalledWith({
      recipient: "841234567",
      template: expect.objectContaining({ name: "vitana_confirmacao_presenca", params: expect.objectContaining({ pessoas: "2 pessoas" }) }),
      headerImage: { data: Buffer.from("banner"), fileName: "confirmacao-felix.png" },
    });
    expect(attempt.message).toContain("Confirmamos a sua presença");
    expect(attempt.result.success).toBe(true);
  });

  it("counts only the people coming when the guest said fewer", async () => {
    await sendRsvpReply(replyGuest({ count: 4, attendingCount: 1 }), "CONFIRMED");
    expect(sendMock.mock.calls[0][0].template.params.pessoas).toBe("1 pessoa");
  });

  it("answers a refusal with its template, no image", async () => {
    const attempt = await sendRsvpReply(replyGuest(), "DECLINED");

    expect(sendMock).toHaveBeenCalledWith({ recipient: "841234567", template: expect.objectContaining({ name: "vitana_recusa_presenca" }), headerImage: null });
    expect(headerMock).not.toHaveBeenCalled();
    expect(attempt.message).toContain("Lamentamos que não possa estar presente");
  });

  it("doesn't send the confirmation when its image can't be drawn", async () => {
    headerMock.mockRejectedValue(new Error("boom"));

    const attempt = await sendRsvpReply(replyGuest(), "CONFIRMED");

    expect(attempt.result.success).toBe(false);
    expect(sendMock).not.toHaveBeenCalled();
  });
});
