import { createHmac } from "node:crypto";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  buildTemplatePayload,
  checkWhatsAppConnection,
  getWhatsAppConfig,
  isValidWebhookSignature,
  sendWhatsAppTemplate,
  sendWhatsAppText,
  type WhatsAppTemplate,
} from "./whatsapp";

const TEMPLATE: WhatsAppTemplate = {
  name: "vitana_convite_casamento",
  params: { nome: "Felix Machango", prazo: "14 de novembro" },
  imageHeader: true,
  quickReplies: ["rsvp:g1:CONFIRMED", "rsvp:g1:DECLINED"],
  urlSuffix: "sabado/felix-machango-ltshpjfj",
  preview: "Estimado(a) Felix Machango, …",
};

function jsonResponse(body: unknown, ok = true, status = ok ? 200 : 400) {
  return { ok, status, json: async () => body } as Response;
}

function useMeta() {
  vi.stubEnv("META_WHATSAPP_PHONE_NUMBER_ID", "123456");
  vi.stubEnv("META_WHATSAPP_ACCESS_TOKEN", "token");
}

beforeEach(() => {
  vi.unstubAllEnvs();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("buildTemplatePayload", () => {
  it("names each body variable, then the quick replies, then the URL button after them", () => {
    expect(buildTemplatePayload("258841234567", TEMPLATE, "pt_PT", "media-1")).toEqual({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: "258841234567",
      type: "template",
      template: {
        name: "vitana_convite_casamento",
        language: { code: "pt_PT" },
        components: [
          { type: "header", parameters: [{ type: "image", image: { id: "media-1" } }] },
          { type: "body", parameters: [
            { type: "text", parameter_name: "nome", text: "Felix Machango" },
            { type: "text", parameter_name: "prazo", text: "14 de novembro" },
          ] },
          { type: "button", sub_type: "quick_reply", index: "0", parameters: [{ type: "payload", payload: "rsvp:g1:CONFIRMED" }] },
          { type: "button", sub_type: "quick_reply", index: "1", parameters: [{ type: "payload", payload: "rsvp:g1:DECLINED" }] },
          { type: "button", sub_type: "url", index: "2", parameters: [{ type: "text", text: "sabado/felix-machango-ltshpjfj" }] },
        ],
      },
    });
  });

  it("puts a lone URL button at index 0", () => {
    const payload = buildTemplatePayload("1", { ...TEMPLATE, imageHeader: false, quickReplies: undefined }, "pt_PT");
    expect(payload.template.components).toContainEqual({ type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: "sabado/felix-machango-ltshpjfj" }] });
    expect(payload.template.components.some((c) => c.type === "header")).toBe(false);
  });
});

describe("getWhatsAppConfig", () => {
  it("is off without both the phone number id and the token", () => {
    vi.stubEnv("META_WHATSAPP_PHONE_NUMBER_ID", "123");
    expect(getWhatsAppConfig()).toBeNull();
  });

  it("defaults the API version and template language", () => {
    useMeta();
    expect(getWhatsAppConfig()).toEqual({ phoneNumberId: "123456", accessToken: "token", apiVersion: "v22.0", templateLanguage: "pt_PT" });
  });
});

describe("sending", () => {
  it("mock-bypasses (no fetch call) when WhatsApp isn't set up", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    expect(await sendWhatsAppTemplate({ recipient: "841234567", template: { ...TEMPLATE, imageHeader: false } })).toEqual({ success: true });
    expect(await sendWhatsAppText({ recipient: "841234567", message: "hi" })).toEqual({ success: true });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends the template and returns Meta's message id", async () => {
    useMeta();
    const fetchSpy = vi.fn().mockResolvedValue(jsonResponse({ messages: [{ id: "wamid.1" }] }));
    vi.stubGlobal("fetch", fetchSpy);

    const result = await sendWhatsAppTemplate({ recipient: "841234567", template: { ...TEMPLATE, imageHeader: false } });

    expect(result).toEqual({ success: true, messageId: "wamid.1" });
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("https://graph.facebook.com/v22.0/123456/messages");
    expect(init.headers.Authorization).toBe("Bearer token");
    const body = JSON.parse(init.body);
    expect(body.to).toBe("258841234567");
    expect(body.template.name).toBe("vitana_convite_casamento");
  });

  it("sends free text (within the 24-hour window)", async () => {
    useMeta();
    const fetchSpy = vi.fn().mockResolvedValue(jsonResponse({ messages: [{ id: "wamid.2" }] }));
    vi.stubGlobal("fetch", fetchSpy);

    await sendWhatsAppText({ recipient: "841234567", message: "Olá" });

    expect(JSON.parse(fetchSpy.mock.calls[0][1].body)).toMatchObject({ type: "text", text: { body: "Olá" } });
  });

  it("doesn't send a template that needs an image without one", async () => {
    useMeta();
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const result = await sendWhatsAppTemplate({ recipient: "841234567", template: TEMPLATE });

    expect(result.success).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("uploads the image, then sends it as the template's header", async () => {
    useMeta();
    const fetchSpy = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ id: "media-9" }))
      .mockResolvedValueOnce(jsonResponse({ messages: [{ id: "wamid.3" }] }));
    vi.stubGlobal("fetch", fetchSpy);

    const result = await sendWhatsAppTemplate({ recipient: "841234567", template: TEMPLATE, headerImage: { data: Buffer.from("png"), fileName: "convite.png" } });

    expect(result.success).toBe(true);
    expect(fetchSpy.mock.calls[0][0]).toBe("https://graph.facebook.com/v22.0/123456/media");
    expect(fetchSpy.mock.calls[0][1].body).toBeInstanceOf(FormData);
    const body = JSON.parse(fetchSpy.mock.calls[1][1].body);
    expect(body.template.components[0]).toEqual({ type: "header", parameters: [{ type: "image", image: { id: "media-9" } }] });
  });

  it("fails when Meta refuses the message", async () => {
    useMeta();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: { code: 132001, message: "Template name does not exist" } }, false)));

    const result = await sendWhatsAppTemplate({ recipient: "841234567", template: { ...TEMPLATE, imageHeader: false } });

    expect(result).toEqual({ success: false });
  });

  it("fails without throwing when the request itself fails", async () => {
    useMeta();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));

    expect(await sendWhatsAppText({ recipient: "841234567", message: "x" })).toEqual({ success: false });
  });
});

describe("checkWhatsAppConnection", () => {
  it("is connected when Meta accepts the token and number", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ id: "123456" })));
    expect(await checkWhatsAppConnection({ phoneNumberId: "123456", accessToken: "t", apiVersion: "v22.0", templateLanguage: "pt_PT" })).toEqual({ state: "connected" });
  });

  it("passes on Meta's error message", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: { message: "Invalid OAuth access token" } }, false, 401)));
    expect(await checkWhatsAppConnection({ phoneNumberId: "1", accessToken: "t", apiVersion: "v22.0", templateLanguage: "pt_PT" }))
      .toEqual({ state: "error", detail: "Invalid OAuth access token" });
  });
});

describe("isValidWebhookSignature", () => {
  const body = JSON.stringify({ entry: [] });
  const sign = (secret: string) => `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;

  it("accepts Meta's HMAC of the raw body", () => {
    expect(isValidWebhookSignature(body, sign("app-secret"), "app-secret")).toBe(true);
  });

  it("rejects another secret, a missing header and garbage", () => {
    expect(isValidWebhookSignature(body, sign("other"), "app-secret")).toBe(false);
    expect(isValidWebhookSignature(body, null, "app-secret")).toBe(false);
    expect(isValidWebhookSignature(body, "sha256=abc", "app-secret")).toBe(false);
  });
});

describe("sendWhatsAppLoginCode", () => {
  it("builds Meta's authentication template: the code in the body and the copy button", async () => {
    const { buildLoginCodePayload } = await import("./whatsapp");
    expect(buildLoginCodePayload("258841234567", "123456", "pt_PT").template).toEqual({
      name: "vitana_codigo",
      language: { code: "pt_PT" },
      components: [
        { type: "body", parameters: [{ type: "text", text: "123456" }] },
        { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: "123456" }] },
      ],
    });
  });

  it("never logs a code on a live server without WhatsApp: it fails instead", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("META_WHATSAPP_PHONE_NUMBER_ID", "");
    vi.stubEnv("META_WHATSAPP_ACCESS_TOKEN", "");
    const info = vi.spyOn(console, "log").mockImplementation(() => {});
    const { sendWhatsAppLoginCode } = await import("./whatsapp");
    expect(await sendWhatsAppLoginCode("841234567", "123456")).toEqual({ success: false });
    expect(JSON.stringify(info.mock.calls)).not.toContain("123456");
    info.mockRestore();
    vi.unstubAllEnvs();
  });
});
