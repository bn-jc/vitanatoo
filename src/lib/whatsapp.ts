import { createHmac, timingSafeEqual } from "node:crypto";
import { logError, logInfo } from "@/lib/logger";
import { formatPhoneNumber } from "@/lib/phone";
import { captureServerEvent } from "@/lib/posthog-server";
import type { IntegrationStatus } from "@/lib/integrations";

/**
 * WhatsApp through Meta's official Cloud API
 * (https://developers.facebook.com/docs/whatsapp/cloud-api), from the
 * couple's own WhatsApp Business number.
 *
 * Meta only delivers free text to someone who wrote to the number in the
 * last 24 hours; everything else goes as one of the couple's approved
 * templates (src/lib/whatsapp-templates.ts), filled in per guest.
 *
 * Falls back to mock logging when META_WHATSAPP_PHONE_NUMBER_ID /
 * META_WHATSAPP_ACCESS_TOKEN aren't set (local dev / CI, or an owner who
 * chooses not to set up WhatsApp at all) — same bypass pattern sendEmail()
 * uses.
 */

const DEFAULT_GRAPH_API_VERSION = "v22.0";
const DEFAULT_TEMPLATE_LANGUAGE = "pt_PT";

export interface WhatsAppConfig {
  phoneNumberId: string;
  accessToken: string;
  apiVersion: string;
  templateLanguage: string;
}

/** The Cloud API settings, or null when WhatsApp isn't set up. */
export function getWhatsAppConfig(): WhatsAppConfig | null {
  const phoneNumberId = process.env.META_WHATSAPP_PHONE_NUMBER_ID?.trim();
  const accessToken = process.env.META_WHATSAPP_ACCESS_TOKEN?.trim();
  if (!phoneNumberId || !accessToken) return null;
  return {
    phoneNumberId,
    accessToken,
    apiVersion: process.env.META_GRAPH_API_VERSION?.trim() || DEFAULT_GRAPH_API_VERSION,
    templateLanguage: process.env.META_WHATSAPP_TEMPLATE_LANGUAGE?.trim() || DEFAULT_TEMPLATE_LANGUAGE,
  };
}

/** Structured result of a send. */
export interface WhatsAppResult {
  success: boolean;
  /** Meta's message id (wamid), present when Meta accepted the request. */
  messageId?: string;
}

/** A template message as sent: which approved template, and what fills it. */
export interface WhatsAppTemplate {
  name: string;
  /** Named body variables ({{nome}} → params.nome). */
  params: Record<string, string>;
  /** Whether the template's header is an image (it then can't be sent without one). */
  imageHeader: boolean;
  /** Payloads for the template's quick-reply buttons, in their order. */
  quickReplies?: string[];
  /** The end of the template's dynamic "Ver convite" URL, e.g. "sabado/ana-silva-yeuejhjs". */
  urlSuffix?: string;
  /** The body as the guest reads it, for the Messages tab's log. */
  preview: string;
}

/** The request body for a template message (exported for tests). */
export function buildTemplatePayload(to: string, template: WhatsAppTemplate, language: string, headerImageId?: string) {
  const components: Record<string, unknown>[] = [];
  if (headerImageId) {
    components.push({ type: "header", parameters: [{ type: "image", image: { id: headerImageId } }] });
  }
  const bodyParams = Object.entries(template.params);
  if (bodyParams.length > 0) {
    components.push({
      type: "body",
      parameters: bodyParams.map(([name, text]) => ({ type: "text", parameter_name: name, text })),
    });
  }
  const quickReplies = template.quickReplies ?? [];
  quickReplies.forEach((payload, index) => {
    components.push({ type: "button", sub_type: "quick_reply", index: String(index), parameters: [{ type: "payload", payload }] });
  });
  if (template.urlSuffix) {
    components.push({ type: "button", sub_type: "url", index: String(quickReplies.length), parameters: [{ type: "text", text: template.urlSuffix }] });
  }
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "template",
    template: { name: template.name, language: { code: language }, components },
  };
}

interface GraphError {
  error?: { code?: number; message?: string };
}

interface GraphSendResponse extends GraphError {
  messages?: { id?: string }[];
}

function graphUrl(config: WhatsAppConfig, path: string): string {
  return `https://graph.facebook.com/${config.apiVersion}/${path}`;
}

/** Uploads an image to Meta for one send, returning its media id. */
async function uploadMedia(config: WhatsAppConfig, image: Buffer, fileName: string): Promise<string> {
  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("type", "image/png");
  form.append("file", new Blob([new Uint8Array(image)], { type: "image/png" }), fileName);
  const response = await fetch(graphUrl(config, `${config.phoneNumberId}/media`), {
    method: "POST",
    headers: { Authorization: `Bearer ${config.accessToken}` },
    body: form,
  });
  const body: { id?: string } & GraphError = await response.json().catch(() => ({}));
  if (!response.ok || !body.id) {
    throw new Error(`Media upload failed: HTTP ${response.status} ${JSON.stringify(body.error ?? body)}`);
  }
  return body.id;
}

async function postMessage(config: WhatsAppConfig, recipient: string, payload: Record<string, unknown>, kind: string): Promise<WhatsAppResult> {
  try {
    const response = await fetch(graphUrl(config, `${config.phoneNumberId}/messages`), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.accessToken}` },
      body: JSON.stringify(payload),
    });
    const body: GraphSendResponse = await response.json().catch(() => ({}));
    const messageId = body.messages?.[0]?.id;
    if (!response.ok || !messageId) {
      logError("WhatsApp", `Failed to send ${kind} to ${recipient}. HTTP ${response.status} | body: ${JSON.stringify(body)}`);
      captureServerEvent("whatsapp_message_sent", { success: false, reason: "http_error", httpStatus: response.status, kind });
      return { success: false };
    }
    logInfo("WhatsApp", `${kind} dispatched to ${recipient} | messageId: ${messageId}`);
    captureServerEvent("whatsapp_message_sent", { success: true, kind });
    return { success: true, messageId };
  } catch (error) {
    logError("WhatsApp", `Exception while sending ${kind} to ${recipient}: ${error}`);
    captureServerEvent("whatsapp_message_sent", { success: false, reason: "exception", kind });
    return { success: false };
  }
}

interface SendTemplateParams {
  recipient: string;
  template: WhatsAppTemplate;
  /** Required by a template with an image header; without it the send fails (Meta would refuse it). */
  headerImage?: { data: Buffer; fileName: string } | null;
}

/** Sends one of the couple's approved templates. */
export async function sendWhatsAppTemplate({ recipient, template, headerImage }: SendTemplateParams): Promise<WhatsAppResult> {
  const to = formatPhoneNumber(recipient);
  if (template.imageHeader && !headerImage) {
    logError("WhatsApp", `Template ${template.name} needs a header image and none was drawn; not sending to ${to}.`);
    return { success: false };
  }
  const config = getWhatsAppConfig();
  if (!config) {
    logInfo("WhatsApp Bypass", `No META_WHATSAPP_PHONE_NUMBER_ID/META_WHATSAPP_ACCESS_TOKEN configured. Mock sending template ${template.name} | To: ${to} | ${template.preview}`);
    return { success: true };
  }
  let headerImageId: string | undefined;
  if (headerImage && template.imageHeader) {
    try {
      headerImageId = await uploadMedia(config, headerImage.data, headerImage.fileName);
    } catch (error) {
      logError("WhatsApp", error);
      return { success: false };
    }
  }
  return postMessage(config, to, buildTemplatePayload(to, template, config.templateLanguage, headerImageId), `template ${template.name}`);
}

/** The approved authentication template that carries a login code (category "Autenticação"). */
export const LOGIN_CODE_TEMPLATE = "vitana_codigo";

/**
 * The request body for a login code (exported for tests): Meta's
 * authentication template, whose text Meta writes ("{{1}} é o seu código de
 * verificação."), takes the code as its one positional body variable and
 * again for its "Copiar código" button.
 */
export function buildLoginCodePayload(to: string, code: string, language: string) {
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "template",
    template: {
      name: LOGIN_CODE_TEMPLATE,
      language: { code: language },
      components: [
        { type: "body", parameters: [{ type: "text", text: code }] },
        { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
      ],
    },
  };
}

/** Sends a login code to the person's own WhatsApp. */
export async function sendWhatsAppLoginCode(recipient: string, code: string): Promise<WhatsAppResult> {
  const to = formatPhoneNumber(recipient);
  const config = getWhatsAppConfig();
  if (!config) {
    // A live server never writes a code to its logs: without WhatsApp, nobody
    // can sign up or log in, and the page says the code couldn't be sent.
    if (process.env.NODE_ENV === "production") {
      logError("WhatsApp", "Login code not sent: META_WHATSAPP_PHONE_NUMBER_ID/META_WHATSAPP_ACCESS_TOKEN aren't set.");
      return { success: false };
    }
    // Development and tests: the code shows in the server log instead.
    logInfo("WhatsApp Bypass", `No META_WHATSAPP_PHONE_NUMBER_ID/META_WHATSAPP_ACCESS_TOKEN configured. Login code for ${to}: ${code}`);
    return { success: true };
  }
  return postMessage(config, to, buildLoginCodePayload(to, code, config.templateLanguage), "login code");
}

/** Free text: Meta only delivers it within 24 hours of the person's last message to the number. */
export async function sendWhatsAppText({ recipient, message }: { recipient: string; message: string }): Promise<WhatsAppResult> {
  const to = formatPhoneNumber(recipient);
  const config = getWhatsAppConfig();
  if (!config) {
    logInfo("WhatsApp Bypass", `No META_WHATSAPP_PHONE_NUMBER_ID/META_WHATSAPP_ACCESS_TOKEN configured. Mock sending WhatsApp | To: ${to} | Message: ${message}`);
    return { success: true };
  }
  return postMessage(config, to, {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "text",
    text: { body: message, preview_url: true },
  }, "text");
}

/** Whether Meta accepts the token and phone number id. */
export async function checkWhatsAppConnection(config: WhatsAppConfig): Promise<IntegrationStatus> {
  try {
    const response = await fetch(graphUrl(config, `${config.phoneNumberId}?fields=display_phone_number,verified_name`), {
      headers: { Authorization: `Bearer ${config.accessToken}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      const body: GraphError = await response.json().catch(() => ({}));
      return { state: "error", detail: body.error?.message || `HTTP ${response.status}` };
    }
    return { state: "connected" };
  } catch (error) {
    return { state: "error", detail: error instanceof Error ? error.message : "Falha na ligação" };
  }
}

/**
 * Whether a webhook body really came from Meta: its X-Hub-Signature-256
 * header is the HMAC-SHA256 of the raw body under the app secret.
 */
export function isValidWebhookSignature(rawBody: string, signatureHeader: string | null, appSecret: string): boolean {
  if (!signatureHeader?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody, "utf8").digest();
  const given = Buffer.from(signatureHeader.slice("sha256=".length), "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
