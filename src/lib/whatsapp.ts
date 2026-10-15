import { logError, logInfo } from "@/lib/logger";
import { formatPhoneNumber } from "@/lib/phone";
import { captureServerEvent } from "@/lib/posthog-server";

interface SendWhatsAppParams {
  recipient: string;
  message: string;
}

/** Structured result returned by sendWhatsApp. */
export interface WhatsAppResult {
  success: boolean;
  /** Evolution API WhatsApp message id, present when the API accepted the request. */
  messageId?: string;
  /** Raw status string from Evolution API (e.g. "PENDING"). */
  apiStatus?: string;
  /** Set on a failure Evolution API pinned on the number having no WhatsApp account. */
  notOnWhatsApp?: boolean;
}

/** Response shape shared by sendText and sendMedia. */
interface EvolutionSendTextResponse {
  key?: { id?: string };
  status?: string;
  /** On a 400 for a number with no WhatsApp account: `{ message: [{ jid, exists: false, number }] }`. */
  response?: { message?: unknown };
}

/** Whether a failed send's body says the number has no WhatsApp account. */
export function isNotOnWhatsApp(body: EvolutionSendTextResponse): boolean {
  const entries = body.response?.message;
  return Array.isArray(entries) && entries.some((e) => typeof e === "object" && e !== null && (e as { exists?: unknown }).exists === false);
}

/**
 * Sends a WhatsApp message via a self-hosted Evolution API instance
 * (https://doc.evolution-api.com), using its sendText endpoint.
 *
 * Falls back to mock logging when EVOLUTION_API_URL / EVOLUTION_API_KEY /
 * EVOLUTION_INSTANCE_NAME aren't configured (local dev / CI, or an owner
 * who chooses not to set up WhatsApp at all) — same bypass pattern
 * sendEmail() uses.
 */
export async function sendWhatsApp({ recipient, message }: SendWhatsAppParams): Promise<WhatsAppResult> {
  const formattedRecipient = formatPhoneNumber(recipient);
  return postToEvolution({
    endpoint: "sendText",
    recipient: formattedRecipient,
    body: { number: formattedRecipient, text: message },
    mockDescription: `Message: ${message}`,
  });
}

interface SendWhatsAppImageParams {
  recipient: string;
  /** PNG bytes. Sent inline (base64), so Evolution never has to fetch a URL
   * from this instance and no guest-specific image is ever publicly hosted. */
  image: Buffer;
  /** Text shown under the image in WhatsApp. */
  caption: string;
  fileName: string;
}

/**
 * Sends a PNG with a caption via Evolution API's sendMedia endpoint (v2
 * payload, the same API version sendText's `{number, text}` body targets).
 * Same mock bypass as sendWhatsApp() when Evolution isn't configured.
 */
export async function sendWhatsAppImage({ recipient, image, caption, fileName }: SendWhatsAppImageParams): Promise<WhatsAppResult> {
  const formattedRecipient = formatPhoneNumber(recipient);
  return postToEvolution({
    endpoint: "sendMedia",
    recipient: formattedRecipient,
    body: {
      number: formattedRecipient,
      mediatype: "image",
      mimetype: "image/png",
      media: image.toString("base64"),
      caption,
      fileName,
    },
    mockDescription: `Image: ${fileName} (${image.length} bytes) | Caption: ${caption}`,
  });
}

async function postToEvolution({ endpoint, recipient, body, mockDescription }: {
  endpoint: "sendText" | "sendMedia";
  recipient: string;
  body: Record<string, unknown>;
  mockDescription: string;
}): Promise<WhatsAppResult> {
  const apiUrl = process.env.EVOLUTION_API_URL;
  const apiKey = process.env.EVOLUTION_API_KEY;
  const instance = process.env.EVOLUTION_INSTANCE_NAME;

  if (!apiUrl || !apiKey || !instance) {
    logInfo(
      "WhatsApp Bypass",
      `No EVOLUTION_API_URL/EVOLUTION_API_KEY/EVOLUTION_INSTANCE_NAME configured. Mock sending WhatsApp | To: ${recipient} | ${mockDescription}`
    );
    return { success: true };
  }

  const baseUrl = apiUrl.endsWith("/") ? apiUrl.slice(0, -1) : apiUrl;
  const media = endpoint === "sendMedia";

  try {
    const response = await fetch(`${baseUrl}/message/${endpoint}/${instance}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": apiKey,
      },
      body: JSON.stringify(body),
    });

    const responseBody: EvolutionSendTextResponse = await response.json().catch(() => ({}));

    if (!response.ok || !responseBody.key?.id) {
      logError(
        "Evolution API WhatsApp",
        `Failed to send WhatsApp${media ? " image" : ""} to ${recipient}. HTTP ${response.status} | body: ${JSON.stringify(responseBody)}`
      );
      captureServerEvent("whatsapp_message_sent", { success: false, reason: "http_error", httpStatus: response.status, media });
      return { success: false, apiStatus: responseBody.status, ...(isNotOnWhatsApp(responseBody) && { notOnWhatsApp: true }) };
    }

    logInfo(
      "Evolution API WhatsApp",
      `WhatsApp${media ? " image" : ""} dispatched to ${recipient} | messageId: ${responseBody.key.id} | status: ${responseBody.status ?? "n/a"}`
    );

    captureServerEvent("whatsapp_message_sent", { success: true, apiStatus: responseBody.status, media });
    return { success: true, messageId: responseBody.key.id, apiStatus: responseBody.status };
  } catch (error) {
    logError("Evolution API WhatsApp", `Exception while sending WhatsApp${media ? " image" : ""} to ${recipient}: ${error}`);
    captureServerEvent("whatsapp_message_sent", { success: false, reason: "exception", media });
    return { success: false };
  }
}
