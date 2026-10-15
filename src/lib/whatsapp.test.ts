import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { sendWhatsApp, sendWhatsAppImage } from "./whatsapp";

function mockEvolutionResponse(body: unknown, ok = true, status = ok ? 201 : 500) {
  return { ok, status, json: async () => body } as Response;
}

describe("sendWhatsApp", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("mock-bypasses (no fetch call) when credentials are not configured", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const result = await sendWhatsApp({ recipient: "841234567", message: "hi" });

    expect(result).toEqual({ success: true });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("posts to {baseUrl}/message/sendText/{instance} with the apikey header and {number, text} body", async () => {
    vi.stubEnv("EVOLUTION_API_URL", "https://evo.example.com");
    vi.stubEnv("EVOLUTION_API_KEY", "secret");
    vi.stubEnv("EVOLUTION_INSTANCE_NAME", "Vitana");
    const fetchSpy = vi.fn().mockResolvedValue(mockEvolutionResponse({ key: { id: "wamid.1" }, status: "PENDING" }));
    vi.stubGlobal("fetch", fetchSpy);

    await sendWhatsApp({ recipient: "841234567", message: "hi" });

    expect(fetchSpy).toHaveBeenCalledWith(
      "https://evo.example.com/message/sendText/Vitana",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ apikey: "secret" }),
        body: JSON.stringify({ number: "258841234567", text: "hi" }),
      })
    );
  });

  it("strips a trailing slash from EVOLUTION_API_URL before building the endpoint", async () => {
    vi.stubEnv("EVOLUTION_API_URL", "https://evo.example.com/");
    vi.stubEnv("EVOLUTION_API_KEY", "secret");
    vi.stubEnv("EVOLUTION_INSTANCE_NAME", "Vitana");
    const fetchSpy = vi.fn().mockResolvedValue(mockEvolutionResponse({ key: { id: "wamid.1" }, status: "PENDING" }));
    vi.stubGlobal("fetch", fetchSpy);

    await sendWhatsApp({ recipient: "841234567", message: "hi" });

    expect(fetchSpy).toHaveBeenCalledWith("https://evo.example.com/message/sendText/Vitana", expect.anything());
  });

  it("succeeds and returns the message id + status when the API accepts the message", async () => {
    vi.stubEnv("EVOLUTION_API_URL", "https://evo.example.com");
    vi.stubEnv("EVOLUTION_API_KEY", "secret");
    vi.stubEnv("EVOLUTION_INSTANCE_NAME", "Vitana");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockEvolutionResponse({ key: { id: "wamid.1" }, status: "PENDING" })));

    const result = await sendWhatsApp({ recipient: "841234567", message: "hi" });
    expect(result).toEqual({ success: true, messageId: "wamid.1", apiStatus: "PENDING" });
  });

  it("fails when the HTTP response is ok but the body has no key.id", async () => {
    vi.stubEnv("EVOLUTION_API_URL", "https://evo.example.com");
    vi.stubEnv("EVOLUTION_API_KEY", "secret");
    vi.stubEnv("EVOLUTION_INSTANCE_NAME", "Vitana");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockEvolutionResponse({ status: "ERROR" })));

    const result = await sendWhatsApp({ recipient: "841234567", message: "hi" });
    expect(result).toEqual({ success: false, apiStatus: "ERROR" });
  });

  it("fails when the HTTP response itself is not ok", async () => {
    vi.stubEnv("EVOLUTION_API_URL", "https://evo.example.com");
    vi.stubEnv("EVOLUTION_API_KEY", "secret");
    vi.stubEnv("EVOLUTION_INSTANCE_NAME", "Vitana");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockEvolutionResponse({}, false, 401)));

    const result = await sendWhatsApp({ recipient: "841234567", message: "hi" });
    expect(result.success).toBe(false);
    expect(result.notOnWhatsApp).toBeUndefined();
  });

  it("flags a number with no WhatsApp account", async () => {
    vi.stubEnv("EVOLUTION_API_URL", "https://evo.example.com");
    vi.stubEnv("EVOLUTION_API_KEY", "secret");
    vi.stubEnv("EVOLUTION_INSTANCE_NAME", "Vitana");
    const body = { status: 400, error: "Bad Request", response: { message: [{ jid: "258841234567@s.whatsapp.net", exists: false, number: "258841234567" }] } };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockEvolutionResponse(body, false, 400)));

    const result = await sendWhatsApp({ recipient: "841234567", message: "hi" });
    expect(result).toMatchObject({ success: false, notOnWhatsApp: true });
  });

  it("fails gracefully (no throw) when fetch itself rejects", async () => {
    vi.stubEnv("EVOLUTION_API_URL", "https://evo.example.com");
    vi.stubEnv("EVOLUTION_API_KEY", "secret");
    vi.stubEnv("EVOLUTION_INSTANCE_NAME", "Vitana");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));

    await expect(sendWhatsApp({ recipient: "841234567", message: "hi" })).resolves.toEqual({ success: false });
  });
});

describe("sendWhatsAppImage", () => {
  const image = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("mock-bypasses (no fetch call) when credentials are not configured", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const result = await sendWhatsAppImage({ recipient: "841234567", image, caption: "Olá", fileName: "convite.png" });

    expect(result).toEqual({ success: true });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("posts the PNG inline (base64) with its caption to {baseUrl}/message/sendMedia/{instance}", async () => {
    vi.stubEnv("EVOLUTION_API_URL", "https://evo.example.com/");
    vi.stubEnv("EVOLUTION_API_KEY", "secret");
    vi.stubEnv("EVOLUTION_INSTANCE_NAME", "Vitana");
    const fetchSpy = vi.fn().mockResolvedValue(mockEvolutionResponse({ key: { id: "wamid.2" }, status: "PENDING" }));
    vi.stubGlobal("fetch", fetchSpy);

    const result = await sendWhatsAppImage({ recipient: "841234567", image, caption: "Olá", fileName: "convite.png" });

    expect(result).toEqual({ success: true, messageId: "wamid.2", apiStatus: "PENDING" });
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://evo.example.com/message/sendMedia/Vitana",
      expect.objectContaining({ method: "POST", headers: expect.objectContaining({ apikey: "secret" }) })
    );
    expect(JSON.parse(fetchSpy.mock.calls[0][1].body)).toEqual({
      number: "258841234567",
      mediatype: "image",
      mimetype: "image/png",
      media: image.toString("base64"),
      caption: "Olá",
      fileName: "convite.png",
    });
  });

  it("fails (no throw) when the API rejects the media", async () => {
    vi.stubEnv("EVOLUTION_API_URL", "https://evo.example.com");
    vi.stubEnv("EVOLUTION_API_KEY", "secret");
    vi.stubEnv("EVOLUTION_INSTANCE_NAME", "Vitana");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockEvolutionResponse({}, false, 413)));

    const result = await sendWhatsAppImage({ recipient: "841234567", image, caption: "Olá", fileName: "convite.png" });
    expect(result.success).toBe(false);
  });
});
