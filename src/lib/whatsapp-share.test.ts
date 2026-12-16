import { describe, it, expect } from "vitest";
import { whatsAppShareUrl } from "./whatsapp-share";

describe("whatsAppShareUrl", () => {
  it("opens a chat with the guest's number, Mozambican or not, with the text ready", () => {
    expect(whatsAppShareUrl("841234567", "Olá Rui,\nconvite")).toBe("https://wa.me/258841234567?text=Ol%C3%A1%20Rui%2C%0Aconvite");
    expect(whatsAppShareUrl("+351912345678", "x")).toBe("https://wa.me/351912345678?text=x");
  });
  it("lets the owner pick the contact when the guest has no number", () => {
    expect(whatsAppShareUrl(null, "x")).toBe("https://wa.me/?text=x");
  });
});
