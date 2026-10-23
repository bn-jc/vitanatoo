import { createHmac, timingSafeEqual } from "node:crypto";
import { logError, logInfo } from "@/lib/logger";
import { captureServerEvent } from "@/lib/posthog-server";
import type { WhatsAppResult } from "@/lib/whatsapp";
import type { IntegrationStatus } from "@/lib/integrations";

/**
 * WhatsApp through Meta's official Cloud API (https://developers.facebook.com/docs/whatsapp/cloud-api),
 * used instead of Evolution API whenever META_WHATSAPP_PHONE_NUMBER_ID and
 * META_WHATSAPP_ACCESS_TOKEN are set (see sendWhatsApp() in whatsapp.ts).
 *
 * Meta only delivers free text to someone who wrote to the number in the
 * last 24 hours; everything else must be one of the couple's approved
 * templates (src/lib/whatsapp-meta-templates.ts), filled in per guest.
 */

const DEFAULT_GRAPH_API_VERSION = "v22.0";
const DEFAULT_TEMPLATE_LANGUAGE = "pt_PT";

export interface MetaConfig {
  phoneNumberId: string;
  accessToken: string;
  apiVersion: string;
  templateLanguage: string;
}

/** The Cloud API settings, or null when this instance doesn't use Meta. */
export function getMetaConfig(): MetaConfig | null {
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

export function isMetaWhatsAppConfigured(): boolean {
  return getMetaConfig() !== null;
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
  error?: { code?: number; message?: string; error_data?: { details?: string } };
}

interface GraphSendResponse extends GraphError {
  messages?: { id?: string; message_status?: string }[];
}

/** Cloud API error codes that mean the number can't get WhatsApp messages. */
const NOT_ON_WHATSAPP_CODES = new Set([131026]);

function graphUrl(config: MetaConfig, path: string): string {
  return `https://graph.facebook.com/${config.apiVersion}/${path}`;
}

/** Uploads an image to Meta for one send, returning its media id. */
async function uploadMedia(config: MetaConfig, image: Buffer, fileName: string): Promise<string> {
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

async function postMessage(config: MetaConfig, recipient: string, payload: Record<string, unknown>, kind: string): Promise<WhatsAppResult> {
  try {
    const response = await fetch(graphUrl(config, `${config.phoneNumberId}/messages`), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.accessToken}` },
      body: JSON.stringify(payload),
    });
    const body: GraphSendResponse = await response.json().catch(() => ({}));
    const messageId = body.messages?.[0]?.id;
    if (!response.ok || !messageId) {
      logError("Meta WhatsApp", `Failed to send ${kind} to ${recipient}. HTTP ${response.status} | body: ${JSON.stringify(body)}`);
      captureServerEvent("whatsapp_message_sent", { success: false, reason: "http_error", httpStatus: response.status, provider: "meta", kind });
      const code = body.error?.code;
      return { success: false, apiStatus: code ? String(code) : undefined, ...(code && NOT_ON_WHATSAPP_CODES.has(code) && { notOnWhatsApp: true }) };
    }
    logInfo("Meta WhatsApp", `${kind} dispatched to ${recipient} | messageId: ${messageId}`);
    captureServerEvent("whatsapp_message_sent", { success: true, provider: "meta", kind });
    return { success: true, messageId, apiStatus: body.messages?.[0]?.message_status };
  } catch (error) {
    logError("Meta WhatsApp", `Exception while sending ${kind} to ${recipient}: ${error}`);
    captureServerEvent("whatsapp_message_sent", { success: false, reason: "exception", provider: "meta", kind });
    return { success: false };
  }
}

/**
 * Sends an approved template. A template with an image header needs
 * `headerImage`; without one it isn't sent (Meta would refuse it).
 */
export async function sendMetaTemplate(config: MetaConfig, recipient: string, template: WhatsAppTemplate, headerImage?: { data: Buffer; fileName: string } | null): Promise<WhatsAppResult> {
  let headerImageId: string | undefined;
  if (template.imageHeader) {
    if (!headerImage) {
      logError("Meta WhatsApp", `Template ${template.name} needs a header image and none was drawn; not sending to ${recipient}.`);
      return { success: false };
    }
    try {
      headerImageId = await uploadMedia(config, headerImage.data, headerImage.fileName);
    } catch (error) {
      logError("Meta WhatsApp", error);
      return { success: false };
    }
  }
  return postMessage(config, recipient, buildTemplatePayload(recipient, template, config.templateLanguage, headerImageId), `template ${template.name}`);
}

/** Free text: only delivered within 24 hours of the person's last message to the number. */
export function sendMetaText(config: MetaConfig, recipient: string, text: string): Promise<WhatsAppResult> {
  return postMessage(config, recipient, {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: recipient,
    type: "text",
    text: { body: text, preview_url: true },
  }, "text");
}

/** A free image with a caption: same 24-hour rule as sendMetaText(). */
export async function sendMetaImage(config: MetaConfig, recipient: string, image: Buffer, caption: string, fileName: string): Promise<WhatsAppResult> {
  let id: string;
  try {
    id = await uploadMedia(config, image, fileName);
  } catch (error) {
    logError("Meta WhatsApp", error);
    return { success: false };
  }
  return postMessage(config, recipient, {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: recipient,
    type: "image",
    image: { id, caption },
  }, "image");
}

/** Whether Meta accepts the token and phone number id. */
export async function checkMetaStatus(config: MetaConfig): Promise<IntegrationStatus> {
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
