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
}

interface EvolutionSendTextResponse {
  key?: { id?: string };
  status?: string;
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
  const apiUrl = process.env.EVOLUTION_API_URL;
  const apiKey = process.env.EVOLUTION_API_KEY;
  const instance = process.env.EVOLUTION_INSTANCE_NAME;
  const formattedRecipient = formatPhoneNumber(recipient);

  if (!apiUrl || !apiKey || !instance) {
    logInfo(
      "WhatsApp Bypass",
      `No EVOLUTION_API_URL/EVOLUTION_API_KEY/EVOLUTION_INSTANCE_NAME configured. Mock sending WhatsApp | To: ${formattedRecipient} | Message: ${message}`
    );
    return { success: true };
  }

  const baseUrl = apiUrl.endsWith("/") ? apiUrl.slice(0, -1) : apiUrl;

  try {
    const response = await fetch(`${baseUrl}/message/sendText/${instance}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": apiKey,
      },
      body: JSON.stringify({ number: formattedRecipient, text: message }),
    });

    const responseBody: EvolutionSendTextResponse = await response.json().catch(() => ({}));

    if (!response.ok || !responseBody.key?.id) {
      logError(
        "Evolution API WhatsApp",
        `Failed to send WhatsApp to ${formattedRecipient}. HTTP ${response.status} | body: ${JSON.stringify(responseBody)}`
      );
      captureServerEvent("whatsapp_message_sent", { success: false, reason: "http_error", httpStatus: response.status });
      return { success: false, apiStatus: responseBody.status };
    }

    logInfo(
      "Evolution API WhatsApp",
      `WhatsApp dispatched to ${formattedRecipient} | messageId: ${responseBody.key.id} | status: ${responseBody.status ?? "n/a"}`
    );

    captureServerEvent("whatsapp_message_sent", { success: true, apiStatus: responseBody.status });
    return { success: true, messageId: responseBody.key.id, apiStatus: responseBody.status };
  } catch (error) {
    logError("Evolution API WhatsApp", `Exception while sending WhatsApp to ${formattedRecipient}: ${error}`);
    captureServerEvent("whatsapp_message_sent", { success: false, reason: "exception" });
    return { success: false };
  }
}
