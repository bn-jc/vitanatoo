import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("@/lib/whatsapp", () => ({ sendWhatsApp: vi.fn(), sendWhatsAppImage: vi.fn() }));

import { sendWhatsApp, sendWhatsAppImage } from "@/lib/whatsapp";
import { buildCoupleFallbackNote, forwardFailedToCouple, parseCouplePhones } from "./whatsapp-couple-fallback";

const sendWhatsAppMock = vi.mocked(sendWhatsApp);
const sendWhatsAppImageMock = vi.mocked(sendWhatsAppImage);

beforeEach(() => {
  sendWhatsAppMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.1" });
  sendWhatsAppImageMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.img" });
});

describe("parseCouplePhones", () => {
  it("keeps the non-blank numbers", () => {
    expect(parseCouplePhones(JSON.stringify(["841111111", " ", "842222222"]))).toEqual(["841111111", "842222222"]);
  });

  it("is empty for nothing or bad JSON", () => {
    expect(parseCouplePhones(null)).toEqual([]);
    expect(parseCouplePhones("not json")).toEqual([]);
    expect(parseCouplePhones(JSON.stringify({ a: 1 }))).toEqual([]);
  });
});

describe("buildCoupleFallbackNote", () => {
  it("says what failed, for whom and on which number", () => {
    expect(buildCoupleFallbackNote("INVITE", "Rui", "849876543")).toContain("o convite a *Rui* pelo WhatsApp (849876543)");
    expect(buildCoupleFallbackNote("CONFIRMED", "Rui", "849876543")).toContain("que confirmou presença");
    expect(buildCoupleFallbackNote("DECLINED", "Rui", "849876543")).toContain("que disse que não pode ir");
    expect(buildCoupleFallbackNote("INVITE", "Rui", "")).toContain("(sem número)");
  });
});

describe("forwardFailedToCouple", () => {
  const base = { guestName: "Rui", guestPhone: "849876543", kind: "INVITE" as const, message: "Olá Rui" };

  it("sends each couple number the note, then the message", async () => {
    const reached = await forwardFailedToCouple({ ...base, couplePhonesJson: JSON.stringify(["841111111", "842222222"]) });
    expect(reached).toBe(2);
    expect(sendWhatsAppMock.mock.calls.map(([p]) => [p.recipient, p.message.startsWith("⚠️")])).toEqual([
      ["841111111", true], ["841111111", false], ["842222222", true], ["842222222", false],
    ]);
    expect(sendWhatsAppMock).toHaveBeenCalledWith({ recipient: "841111111", message: "Olá Rui" });
  });

  it("sends the image with the message as its caption, or the text if the image fails", async () => {
    const image = { data: Buffer.from("png"), fileName: "convite-rui.png" };
    await forwardFailedToCouple({ ...base, couplePhonesJson: JSON.stringify(["841111111"]), image });
    expect(sendWhatsAppImageMock).toHaveBeenCalledWith({ recipient: "841111111", image: image.data, caption: "Olá Rui", fileName: "convite-rui.png" });
    expect(sendWhatsAppMock).toHaveBeenCalledTimes(1);

    sendWhatsAppMock.mockClear();
    sendWhatsAppImageMock.mockResolvedValue({ success: false });
    expect(await forwardFailedToCouple({ ...base, couplePhonesJson: JSON.stringify(["841111111"]), image })).toBe(1);
    expect(sendWhatsAppMock).toHaveBeenLastCalledWith({ recipient: "841111111", message: "Olá Rui" });
  });

  it("skips a couple number that is the guest's own", async () => {
    const reached = await forwardFailedToCouple({ ...base, couplePhonesJson: JSON.stringify(["+258 84 987 6543"]) });
    expect(reached).toBe(0);
    expect(sendWhatsAppMock).not.toHaveBeenCalled();
  });

  it("doesn't send the message to a number the note couldn't reach, and never throws", async () => {
    sendWhatsAppMock.mockResolvedValueOnce({ success: false }).mockRejectedValueOnce(new Error("down"));
    const reached = await forwardFailedToCouple({ ...base, couplePhonesJson: JSON.stringify(["841111111", "842222222"]) });
    expect(reached).toBe(0);
    expect(sendWhatsAppMock).toHaveBeenCalledTimes(2);
  });
});
