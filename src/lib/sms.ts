import bcrypt from "bcryptjs";
import { logError, logInfo } from "@/lib/logger";

// ---------------------------------------------------------------------------
// Phone validation  (#7 — single source of truth, no more duplication)
// ---------------------------------------------------------------------------

const VALID_MZ_PREFIXES = ["82", "83", "84", "85", "86", "87"];

export type PhoneValidationResult =
  | { valid: true; cleanPhone: string }
  | { valid: false; error: string };

/**
 * Validates and normalises a Mozambican phone number.
 * Strips non-digits, removes country code (258) prefix if present,
 * and checks that the resulting 9-digit number starts with a known network prefix.
 *
 * Use this everywhere phone input must be validated — do NOT duplicate the logic
 * in individual routes.
 */
export function validateMozambicanPhone(phone: string): PhoneValidationResult {
  let clean = phone.replace(/\D/g, "");

  if (clean.startsWith("258") && clean.length === 12) {
    clean = clean.slice(3);
  }

  const hasValidPrefix = VALID_MZ_PREFIXES.some(p => clean.startsWith(p));

  if (clean.length !== 9 || !hasValidPrefix) {
    return {
      valid: false,
      error:
        "Telemóvel inválido. Apenas são permitidos números moçambicanos válidos das redes Vodacom (84/85), TMCel (82/83) ou Movitel (86/87).",
    };
  }

  return { valid: true, cleanPhone: clean };
}

/**
 * Converts a validated 9-digit Mozambican number to E.164 international format.
 * e.g. "842217064" → "258842217064"
 */
export function formatPhoneNumber(phone: string): string {
  const result = validateMozambicanPhone(phone);
  if (result.valid) return `258${result.cleanPhone}`;

  // Fallback: strip non-digits and return as-is (already international or unrecognised)
  return phone.replace(/\D/g, "");
}

// ---------------------------------------------------------------------------
// OTP helpers — security-critical
// ---------------------------------------------------------------------------

const BCRYPT_ROUNDS = 10;

/**
 * Hashes a plain-text OTP code with bcrypt so the database never holds the raw value.
 */
export async function hashOtpCode(code: string): Promise<string> {
  return bcrypt.hash(code, BCRYPT_ROUNDS);
}

/**
 * Verifies a user-supplied OTP against its stored bcrypt hash.
 * bcrypt.compare is inherently timing-safe (prevents side-channel attacks).
 */
export async function verifyOtpCode(plainCode: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plainCode, hash);
}

// ---------------------------------------------------------------------------
// SMS dispatch
// ---------------------------------------------------------------------------

interface SendSMSParams {
  recipient: string;
  message: string;
}

/** Structured result returned by sendSMS, including Bitlab delivery metadata. */
export interface SMSResult {
  success: boolean;
  /** Bitlab message ID, present when the API accepted the request. (#6) */
  messageId?: string;
  /** Raw status string from the Bitlab response body. (#6) */
  apiStatus?: string;
}

/**
 * Sends an SMS using the Bitlab API (sms.bitlab.co.mz).
 *
 * Reliability improvements:
 *   • Returns a structured SMSResult instead of a bare boolean (#6).
 *   • Parses and logs Bitlab's response body on both success and failure (#6).
 *   • All errors are forwarded to logError so they appear in app.log (#8).
 *   • Falls back to mock logging when BITLAB_API_TOKEN is absent (#local dev).
 */
export async function sendSMS({ recipient, message }: SendSMSParams): Promise<SMSResult> {
  const apiToken = process.env.BITLAB_API_TOKEN;
  const senderId = process.env.BITLAB_SENDER_ID || "Vitana";
  const apiUrl = process.env.BITLAB_API_URL || "https://sms.bitlab.co.mz/api/http/sms/send";
  const formattedRecipient = formatPhoneNumber(recipient);

  // Bypass mode — no token configured (local dev / CI)
  if (!apiToken) {
    logInfo(
      "Bitlab SMS Bypass",
      `No BITLAB_API_TOKEN configured. Mock sending SMS | To: ${formattedRecipient} | Sender: ${senderId} | Message: ${message}`
    );
    return { success: true };
  }

  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({
        api_token: apiToken,
        recipient: formattedRecipient,
        sender_id: senderId,
        type: "plain",
        message,
      }),
    });

    // Parse body regardless of status — Bitlab returns JSON in both cases (#6)
    let responseBody: any = {};
    try {
      responseBody = await response.json();
    } catch {
      // Non-JSON body (unexpected); swallow parse error
    }

    if (!response.ok) {
      logError(
        "Bitlab SMS",
        `Failed to send SMS to ${formattedRecipient}. ` +
        `HTTP ${response.status} | api_status: ${responseBody?.status ?? "?"} | ` +
        `message: ${responseBody?.message ?? JSON.stringify(responseBody)}`
      );
      return { success: false, apiStatus: responseBody?.status };
    }

    // #6 — Log delivery metadata from success response
    const messageId: string | undefined =
      responseBody?.data?.id ?? responseBody?.message_id ?? responseBody?.id ?? undefined;

    logInfo(
      "Bitlab SMS",
      `SMS dispatched to ${formattedRecipient} | messageId: ${messageId ?? "n/a"} | api_status: ${responseBody?.status ?? "ok"}`
    );

    return { success: true, messageId, apiStatus: responseBody?.status };
  } catch (error) {
    logError("Bitlab SMS", `Exception while sending SMS to ${formattedRecipient}: ${error}`);
    return { success: false };
  }
}
